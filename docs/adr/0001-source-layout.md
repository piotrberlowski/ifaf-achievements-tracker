# ADR-0001: Source layout

## Status

Accepted

## Decision

Application code lives in `src/app`, `src/components`, and `src/lib`. The database lives in `prisma`. The import command lives in `scripts`.

`src/app` holds the routes: the home page, GAINS, records, login, admin, and the handlers in `src/app/api`. A component used by one route lives beside that route.

`src/components` holds components used by more than one route.

`src/lib` holds the tracker's behaviour:

- `src/lib/reference` holds bow styles, age divisions, rounds, and class codes.
- `src/lib/search` holds category queries read from the URL.
- `src/lib/gains` holds GAINS cutoffs and thresholds.
- `src/lib/records` holds the standing-record query and the view filter.
- `src/lib/claims` holds the membership claim term: the Dublin last day, whether a claim is in force, and which claim action the current session may see.
- `src/lib/import` holds workbook reading and the import into the database.
- `src/lib/prisma.ts` holds the database client.
- `src/lib/auth.ts` holds server sign-in.
- `src/lib/auth-client.ts` holds browser sign-in.
- `src/lib/session.ts` holds the current session.
- `src/lib/permissions.ts` holds who may perform each action.
- `src/lib/membership-claims.ts` holds membership claim rows.
- `src/lib/claim-proof.ts` holds the private proof file.
- `src/lib/achievement-stats.ts` holds the counts on the home page.

`prisma` holds the schema, migrations, and seed.

`scripts` holds the IFAF import command.

## Consequences

A new module goes in the directory that already holds that kind of work. A component used by one route stays beside that route. A component used by more than one route goes in `src/components`.
