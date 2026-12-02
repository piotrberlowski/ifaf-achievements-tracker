# ADR-0004: Signed-in navigation

## Status

Accepted

## Context

The primary bar lists Home, Archers, Records, and GAINS Thresholds, and adds Me when a session has a user name. Archers opens the name search. The account menu offers Permissions for an administrator and Sign Out. The home page remains the public introduction. The private archer page remains `/me`.

The account menu is drawn on a base surface inside the bar. The bar’s text colour is neutral-content, which is the foreground for the dark bar, not for that surface.

## Decision

A signed-in primary bar leads with My Account to `/me` and does not list Home or Me. A signed-out primary bar still leads with Home to `/`. Both bars list Archers, which opens `/archers`.

The account menu lists Account to `/me`, then About to `/`, then the existing Permissions and Sign Out actions. About is the home page.

The open account menu uses a base surface and base-content text in the light and dark themes. Its items do not use the bar control that sets neutral-content as the foreground.

## Consequences

Home stays at `/` and is reached from the account menu while signed in. The account page stays at `/me` and is linked from both the primary bar and the account menu. A later change that puts the bar foreground back onto the account menu fails the contrast requirement.
