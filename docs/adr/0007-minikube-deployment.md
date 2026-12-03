# ADR-0007: Minikube deployment

## Status

Accepted

## Context

The tracker is served from a container on a local Kubernetes cluster. Minikube runs CloudNativePG in the `storage` namespace. Terraform publishes the gains connection as the Secret `postgres-gains` in the `service-gains` namespace. Neon remains available from `.env.production.local`. The image must not contain either env file.

## Decision

`Dockerfile` builds two images from one file. The `runner` target is the Next.js standalone server and listens on `0.0.0.0:3000`. The `migrate` target is that build with `prisma migrate deploy` as its entrypoint. Environment files stay out of both images.

`deploy/k8s/base` is a Deployment of two pods and a NodePort Service.

`deploy/k8s/overlays/service-gains` deploys into the `service-gains` namespace. It sets `IFAF_AT_POSTGRES_PRISMA_URL` and `IFAF_AT_POSTGRES_URL_NON_POOLING` from the `uri` key of the existing Secret `postgres-gains`. The overlay does not create that Secret. It mounts `.env.minikube.local` at `/app/.env.local`. That file is `.env.local` without the Postgres variables. Next.js loads it with its dotenv loader. Variables already set from `postgres-gains` stay in place. The app also mounts the CloudNativePG CA from the Secret `postgres-ca` in `service-gains` and sets `NODE_EXTRA_CA_CERTS` to that file. The runtime driver verifies `sslmode=require`, and that CA is not in the public trust store.

`deploy/k8s/overlays/neon` puts `.env.production.local` into a Secret under the key `.env.local` and mounts that file at `/app/.env.local`. Next.js loads it with its dotenv loader. The build uses `--load-restrictor=LoadRestrictionsNone` because the file sits outside the overlay directory.

`deploy/k8s/overlays/service-gains/migrate.yaml` is a Job. It runs `achievements-tracker:migrate` once, with both Postgres URLs set from the `uri` key of `postgres-gains`. The app container does not migrate. The Neon overlay has no migrate Job.

## Consequences

Apply the overlay that matches the database. Delete `achievements-tracker-migrate` before applying `service-gains` again, because a Job pod template cannot be changed in place. The gains database is reached at the host recorded in `postgres-gains`, and that Job applies the migrations already in the image. Sign-in uses the variables in `.env.minikube.local`. Sign-in continues to use the callback host already configured for `http://localhost:3000`, reached with a port-forward to that port.
