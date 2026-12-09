export type NavLink = { href: string; label: string };

export function primaryLinks(flags: {
  authenticated: boolean;
  showClaims: boolean;
  showResults: boolean;
  showPermissions: boolean;
}): NavLink[] {
  return [
    homeLink(flags.authenticated),
    { href: "/archers", label: "Archers" },
    { href: "/records", label: "Records" },
    { href: "/gains", label: "GAINS Thresholds" },
    ...shown(flags.showClaims, "/claims", "Claims"),
    ...shown(flags.showResults, "/review", "Results"),
    ...shown(flags.showPermissions, "/admin", "Permissions"),
  ];
}

export function accountLinks(flags: {
  canReview: boolean;
  canReviewResults: boolean;
  isAdmin: boolean;
}): NavLink[] {
  return [
    { href: "/me", label: "Account" },
    { href: "/", label: "About" },
    ...shown(flags.canReview, "/claims", "Claims"),
    ...shown(flags.canReviewResults, "/review", "Results"),
    ...shown(flags.isAdmin, "/admin", "Permissions"),
  ];
}

function homeLink(authenticated: boolean): NavLink {
  if (authenticated) return { href: "/me", label: "My Account" };
  return { href: "/", label: "Home" };
}

function shown(visible: boolean, href: string, label: string): NavLink[] {
  if (!visible) return [];
  return [{ href, label }];
}
