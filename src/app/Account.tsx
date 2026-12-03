"use client";

import { authClient } from "@/lib/auth-client";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function Account({
  name,
  isAdmin,
  canReview,
}: {
  name?: string | null;
  isAdmin: boolean;
  canReview: boolean;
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
        <li>
          <Link href="/me">Account</Link>
        </li>
        <li>
          <Link href="/">About</Link>
        </li>
        {canReview && (
          <li>
            <Link href="/claims">Claims</Link>
          </li>
        )}
        {isAdmin && (
          <li>
            <Link href="/admin">Permissions</Link>
          </li>
        )}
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
