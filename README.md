# IFAF achievements tracker

Records and GAINS awards for members of the Irish Field Archery Federation.

## Local development

```bash
pnpm install
```

Copy `.env.example` to `.env.local`. The database URLs in that file point at the local development database. See [Database development](#database-development).

Production is [https://gains.fieldarchery.app](https://gains.fieldarchery.app) and [https://records.fieldarchery.app](https://records.fieldarchery.app). Staging is [https://gains-staging.fieldarchery.app](https://gains-staging.fieldarchery.app). Set `BETTER_AUTH_URL` to the gains host in production, to `https://gains-staging.fieldarchery.app` on staging, and to `http://localhost:3000` locally.

Google and Auth0 need a callback for each host:

- `http://localhost:3000/api/auth/callback/google`
- `https://gains.fieldarchery.app/api/auth/callback/google`
- `https://records.fieldarchery.app/api/auth/callback/google`
- `https://gains-staging.fieldarchery.app/api/auth/callback/google`
- `http://localhost:3000/api/auth/callback/auth0`
- `https://gains.fieldarchery.app/api/auth/callback/auth0`
- `https://records.fieldarchery.app/api/auth/callback/auth0`
- `https://gains-staging.fieldarchery.app/api/auth/callback/auth0`

Auth0 also needs these Allowed Logout URLs, so sign-out can return to the host the user was on:

- `http://localhost:3000/`
- `https://gains.fieldarchery.app/`
- `https://records.fieldarchery.app/`
- `https://gains-staging.fieldarchery.app/`

Application Login URI is `https://gains.fieldarchery.app/login` in production and `http://localhost:3000/login` locally. Auth0 allows one. Staging sign-in starts at `https://gains-staging.fieldarchery.app/login`.

```bash
pnpm dev
```

`GET /api/health` checks the database.

## Database development

Creating, applying, and resetting the schema are Prisma commands. `psql`, `dropdb`, and `createdb` are outside this workflow.

Point `IFAF_AT_POSTGRES_PRISMA_URL` and `IFAF_AT_POSTGRES_URL_NON_POOLING` in `.env.local` at the local development database. On a local Postgres server the two URLs are the same string. Prisma Migrate uses the direct URL. The app uses the pooled URL. Hosted environments set the same names to the Neon pooled and direct URLs.

`prisma.config.ts` tells Prisma not to load `.env` itself, and Prisma does not read `.env.local`. Load the local file with dotenv. `--override` applies `.env.local` when the shell already has database URLs. Pass `.env.local` for this work. `.env.production.local` is the hosted database.

```bash
pnpm exec dotenv -e .env.local --override -- prisma migrate dev
pnpm exec dotenv -e .env.local --override -- prisma migrate reset
pnpm exec dotenv -e .env.local --override -- prisma migrate status
pnpm exec dotenv -e .env.local --override -- prisma migrate deploy
```

Those four commands are also:

```bash
pnpm db:migrate
pnpm db:reset
pnpm db:status
pnpm db:deploy
pnpm db:seed
```

`pnpm db:migrate` runs `prisma migrate dev`. It writes a migration from `prisma/schema.prisma`, replays the migration history on a shadow database, and applies it to the local database. Name the migration with `pnpm db:migrate -- --name domain`.

`pnpm db:reset` runs `prisma migrate reset`. It drops the local database, creates it again, applies every migration, and then runs the seed. Prisma asks for confirmation. In a non-interactive shell, run `pnpm db:reset -- --force`.

`pnpm db:deploy` runs `prisma migrate deploy` and applies migrations that are already written. A hosted deploy runs that command with `IFAF_AT_POSTGRES_URL_NON_POOLING` already in the environment.

`pnpm db:seed` loads the reference rows: 13 bow styles, 6 age divisions, 12 rounds, and the Indoor, Animal, SBG, and Field award tracks. Gender is stored on each score and award. `SBG_ARCHIVED` is display-only. `TR_ARCHIVED` is Irish Traditional Recurve, kept apart from Traditional Recurve. Running it again updates those rows and does not insert duplicates.

`pnpm import:ifaf` loads the current GAINS and records workbooks as already-approved history. Those approvals are recorded as the Membership Secretary (`membersec@ifaf.ie`). Pins already handed out in the tracker columns are stored as `issued`. Pass `--gains` and `--records`, or set `IFAF_GAINS_XLSX` and `IFAF_RECORDS_XLSX`. The membership number is the one in the workbook, without the `IRE_` prefix. Each run clears the imported people, scores, competitions, and pins first, then loads the workbooks again. Reference rows and the Membership Secretary user stay.

`migrate dev` needs a local Postgres server that can create a shadow database next to the development database.

## Minikube

`pnpm image:build` builds two images and does not copy `.env.local` or `.env.production.local` into either. `achievements-tracker:local` is the Next.js standalone server. `achievements-tracker:migrate` runs `prisma migrate deploy`.

```bash
pnpm image:build
minikube image load achievements-tracker:local
minikube image load achievements-tracker:migrate
```

`deploy/k8s/base` runs two pods behind a NodePort Service.

`service-gains` deploys into that namespace. Both Postgres URLs come from the existing Secret `postgres-gains`. `.env.minikube.local` is `.env.local` with those Postgres variables removed, mounted at `/app/.env.local`. Next.js loads that file, and the Secret values stay in place because they are already set. The app mounts `postgres-ca` at `/etc/cnpg/ca.crt` and sets `NODE_EXTRA_CA_CERTS` to that file. That Secret holds only the CloudNativePG `ca.crt`. A pod in `service-gains` cannot mount the Secret from the `storage` namespace.

```bash
kubectl -n storage get secret postgres-ca -o jsonpath='{.data.ca\.crt}' | base64 -d > /tmp/cnpg-ca.crt
kubectl -n service-gains create secret generic postgres-ca --from-file=ca.crt=/tmp/cnpg-ca.crt --dry-run=client -o yaml | kubectl apply -f -
rm /tmp/cnpg-ca.crt
```

The overlay includes the Job `achievements-tracker-migrate`. It uses `achievements-tracker:migrate` and the same `postgres-gains` `uri`. The app container does not migrate. Apply starts the Job and the Deployment together. Delete the previous Job first, because a Job pod template cannot be changed in place.

```bash
kubectl -n service-gains delete job achievements-tracker-migrate --ignore-not-found
kubectl kustomize deploy/k8s/overlays/service-gains --load-restrictor=LoadRestrictionsNone | kubectl apply -f -
kubectl -n service-gains wait --for=condition=complete job/achievements-tracker-migrate --timeout=180s
```

`neon` mounts `.env.production.local` at `/app/.env.local`. Next.js loads that file with its dotenv loader.

```bash
kubectl kustomize deploy/k8s/overlays/neon --load-restrictor=LoadRestrictionsNone | kubectl apply -f -
```

`--load-restrictor=LoadRestrictionsNone` is the supported opt-in for reading a file outside the overlay directory. `kubectl apply -k` cannot pass that flag, so a build that reads an env file is piped into apply.

The Neon overlay does not migrate. The gains Job applies migrations that are already in the image. It does not write new ones.

Open the app on `http://localhost:3000` so sign-in matches the existing callback host:

```bash
kubectl -n service-gains port-forward svc/achievements-tracker 3000:3000
```

`GET /api/health` is the readiness check.
