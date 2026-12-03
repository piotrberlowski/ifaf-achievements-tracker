# ADR-0002: Directory responsibilities

## Status

Accepted

## Context

ADR-0001 names `src/app`, `src/components`, `src/lib` and its modules, `prisma`, and `scripts`. Each of those directories has one responsibility. A file placed in a directory takes that responsibility.

## Decision

`src/lib/reference`, `src/lib/search`, `src/lib/gains`, `src/lib/records`, and `src/lib/claims` hold rules: catalogues, category queries, GAINS cutoffs and thresholds, the standing-record view, and the membership claim term. No directory only composes those rules.

`src/lib/import` holds workbook reading and the import into the database. `prisma` holds the schema, migrations, and seed. `scripts` holds the IFAF import command. A module placed directly in `src/lib` is an adapter: the database client, server sign-in, browser sign-in, the current session, the permission list, the home-page counts, membership claim rows, and the private proof file. The child directories above keep their own responsibility.

`src/components` holds rendering used by more than one route.

`src/app` holds the routes, the handlers in `src/app/api`, the admin server action, and rendering that lives beside one route. Those modules construct adapters and pass data into rendering.

## Consequences

A new module goes in the directory that already holds that responsibility.

Shared rendering imports browser sign-in and the session. The standing-record query in `src/lib/records` imports the database client. The sign-in handler in `src/app/api/auth` imports Better Auth. A rule does not import an adapter or a database client. Rendering shared by more than one route does not import an adapter. A route does not import Better Auth.
