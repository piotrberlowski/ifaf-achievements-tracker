# ADR-0010: Pending progress

## Status

Accepted

## Context

Signing in, searching for an archer, and opening the records and archers routes wait on work the person cannot see. The app has no `loading.tsx`. DaisyUI already styles an indeterminate `progress` element. Award stations already use `radial-progress` for a known percentage. Next.js 16 wraps a segment's `page` and the children below it in Suspense when that segment has a `loading.tsx` file. A form reports its in-flight action through `useFormStatus` from `react-dom`, read in a component rendered inside the form. `Form` from `next/form` with a string `action` submits as a GET and navigates on the client, so the destination segment can show its loading file.

## Decision

Pending server work for a route is an indeterminate DaisyUI `progress` bar rendered by that segment's `loading.tsx`. The archers segment has this file, so `/archers` and an archer profile beneath it show it. The records segment has this file. The GAINS segment has none. The root segment has none.

Pending form work is the same bar, rendered by a child of the form that reads `useFormStatus`. The sign-in form keeps its client action: `authClient.signIn.social` from `src/lib/auth-client.ts`, with the selected provider and `callbackURL` taken from `callbackUrl` or `/`. The archer search form is `Form` from `next/form` with `action="/archers"`.

The bar is a `progress` element with no value. Its accessible name is the visible label: `Loading archers`, `Loading records`, `Searching`, or `Signing in with {provider name}`. `radial-progress` remains the award-station meter.

The bar used by more than one route lives in `src/components`. A submit control used by one route lives beside that route.

The root layout keeps reading the session in `Navigation`. These loading files cover the segment beneath that layout.

## Consequences

The claim page under the archers segment shows the archers bar while that segment loads. Claim forms and actions stay as they are. GAINS, admin, and the account page gain no loading file. `package.json` gains no dependency. Browser sign-in stays behind `src/lib/auth-client.ts`. The later version bump for this user-facing behaviour is minor.
