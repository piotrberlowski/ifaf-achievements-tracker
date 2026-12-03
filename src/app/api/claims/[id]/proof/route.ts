import { readProof } from "@/lib/claim-proof";
import { claimAccess } from "@/lib/membership-claims";
import { getSession, holdsPermission } from "@/lib/session";

export const dynamic = "force-dynamic";

type ProofRouteProps = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, { params }: ProofRouteProps) {
  const session = await getSession();
  if (!session) return new Response("Sign in to view this proof.", { status: 401 });
  const claim = await claimAccess((await params).id);
  if (!claim?.proofPath) return new Response("This claim has no proof image.", { status: 404 });
  const allowed = claim.userId === session.user.id || (await holdsPermission("claims.approve"));
  if (!allowed) return new Response("You cannot view this proof.", { status: 403 });
  const proof = await readProof(claim.proofPath);
  if (!proof) return new Response("This claim has no proof image.", { status: 404 });
  return new Response(proof.stream, {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Type": proof.mediaType,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
