import { ArcherHero, ArcherPage } from "@/components/ArcherPage";
import Link from "next/link";

export function ReviewGate({ detail, href, link }: { detail: string; href?: string; link?: string }) {
  return (
    <ArcherPage>
      <ArcherHero detail={detail} eyebrow="Review" title="Tournament results">
        {href && link ? (
          <Link className="btn btn-primary" href={href}>
            {link}
          </Link>
        ) : null}
      </ArcherHero>
    </ArcherPage>
  );
}
