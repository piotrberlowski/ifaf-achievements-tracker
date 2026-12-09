import { getSession, holdsPermission } from "@/lib/session";
import { ReviewGate } from "./gate";

export async function reviewAccess() {
  const session = await getSession();
  if (!session) {
    return (
      <ReviewGate
        detail="Sign in to review tournament results."
        href="/login?callbackUrl=/review"
        link="Sign in"
      />
    );
  }
  if (!(await holdsPermission("submissions.approve"))) {
    return <ReviewGate detail="Your account cannot review results." />;
  }
  return null;
}

export function firstNotice(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}
