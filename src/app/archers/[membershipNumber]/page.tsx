import { ArcherAchievements } from "@/components/ArcherAchievements";
import { ArcherHero, ArcherPage } from "@/components/ArcherPage";
import { loadPublicArcher } from "@/lib/archer";
import { ClaimControl } from "./claim-control";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import type { Metadata } from "next";
import Link from "next/link";

export const revalidate = 3600;

type ArcherRouteProps = {
  params: Promise<{ membershipNumber: string }>;
};

export async function generateMetadata({ params }: ArcherRouteProps): Promise<Metadata> {
  const { membershipNumber } = await params;
  const archer = await loadPublicArcher(membershipNumber);
  if (!archer) {
    return {
      title: "Archer not found",
      description: `No archer has membership number ${membershipNumber}.`,
    };
  }
  return {
    title: archer.name,
    description: `Records and GAINS progress for ${archer.name}, membership ${archer.membershipNumber}.`,
  };
}

export default async function ArcherProfilePage({ params }: ArcherRouteProps) {
  const { membershipNumber } = await params;
  const archer = await loadPublicArcher(membershipNumber);

  return (
    <ArcherPage>
      <Link className="link inline-flex items-center gap-2 self-start" href="/archers">
        <ArrowLeftIcon aria-hidden="true" className="size-4" />
        Back to Archers
      </Link>
      {archer ? (
        <>
          <ArcherHero
            detail={`Membership ${archer.membershipNumber}`}
            eyebrow="Archer"
            title={archer.name}
          />
          <ClaimControl membershipNumber={archer.membershipNumber} />
          <ArcherAchievements records={archer.records} tracks={archer.tracks} />
        </>
      ) : (
        <ArcherHero
          detail={`No archer has membership number ${membershipNumber.trim() || "—"}.`}
          eyebrow="Archer"
          title="Archer not found"
        />
      )}
    </ArcherPage>
  );
}
