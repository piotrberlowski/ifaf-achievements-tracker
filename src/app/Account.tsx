"use client";

import { authClient } from "@/lib/auth-client";
import { accountLinks } from "./nav-links";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function Account({
  name,
  isAdmin,
  canReview,
  canReviewResults,
}: {
  name?: string | null;
  isAdmin: boolean;
  canReview: boolean;
  canReviewResults: boolean;
}) {
  const router = useRouter();

  return (
    <div className="dropdown dropdown-end">
      <div
        aria-haspopup="menu"
        aria-label={name ? `${name}, account menu` : "Account menu"}
        className="btn btn-ghost ifaf-bar-control btn-sm"
        role="button"
        tabIndex={0}
      >
        {name || "Unauthenticated"}
      </div>
      <ul
        tabIndex={0}
        className="menu menu-sm dropdown-content ifaf-account-menu z-1 mt-3 w-52 rounded-box bg-base-100 p-2 text-base-content shadow"
      >
        {accountLinks({ canReview, canReviewResults, isAdmin }).map((link) => (
          <li key={link.href}>
            <Link href={link.href}>{link.label}</Link>
          </li>
        ))}
        <li>
          <button
            onClick={() => {
              authClient
                .signOut({
                  callbackURL: `${window.location.origin}/`,
                })
                .then(() => router.refresh())
                .catch((error: unknown) => {
                  console.error("Failed to sign out:", error);
                });
            }}
            type="button"
          >
            Sign Out
          </button>
        </li>
      </ul>
    </div>
  );
}
