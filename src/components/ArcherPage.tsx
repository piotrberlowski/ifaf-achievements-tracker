import type { ReactNode } from "react";

export function ArcherPage({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-10 sm:px-6 sm:py-16">
      {children}
    </div>
  );
}

export function ArcherHero({
  children,
  detail,
  eyebrow,
  title,
}: {
  children?: ReactNode;
  detail: ReactNode;
  eyebrow: string;
  title: string;
}) {
  return (
    <section className="rounded-3xl bg-neutral px-6 py-10 text-neutral-content shadow-xl sm:px-10">
      <p className="mb-4 text-sm font-semibold tracking-[0.2em] text-accent uppercase">{eyebrow}</p>
      <h1 className="text-4xl font-bold sm:text-5xl">{title}</h1>
      <p className="mt-5 max-w-2xl text-lg leading-8 text-neutral-content/80">{detail}</p>
      {children ? <div className="mt-8">{children}</div> : null}
    </section>
  );
}
