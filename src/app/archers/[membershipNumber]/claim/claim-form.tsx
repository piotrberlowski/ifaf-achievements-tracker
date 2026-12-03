"use client";

import { PROOF_LIMIT } from "@/lib/claims/proof-image";
import { useActionState, useState, type FormEvent } from "react";
import { submitClaim } from "./actions";

export function ClaimForm({
  membershipNumber,
  today,
  latest,
  replacing,
}: {
  membershipNumber: string;
  today: string;
  latest: string;
  replacing: boolean;
}) {
  const [state, action, pending] = useActionState(submitClaim.bind(null, membershipNumber), { message: "" });
  const [oversized, setOversized] = useState("");
  const message = oversized || state.message;
  return (
    <form
      action={action}
      className="rounded-2xl border border-base-300 bg-base-100 p-6 shadow-sm sm:p-8"
      onSubmit={(event) => guardProofSize(event, setOversized)}
    >
      <p className="text-sm font-semibold">
        Membership number <span className="font-mono font-normal">{membershipNumber}</span>
      </p>
      <label className="mt-6 flex flex-col gap-2 text-sm font-semibold" htmlFor="claim-last-day">
        Membership renewal date
        <input
          aria-describedby="claim-last-day-help"
          className="input w-full font-normal"
          id="claim-last-day"
          max={latest}
          min={today}
          name="validUntil"
          required
          type="date"
        />
      </label>
      <p className="mt-2 text-sm" id="claim-last-day-help">
        The latest renewal date is {latest}. That day is included.
      </p>
      <label className="mt-6 flex flex-col gap-2 text-sm font-semibold" htmlFor="claim-proof">
        Membership card
        <input
          accept="image/jpeg,image/png,image/webp"
          aria-describedby="claim-proof-help"
          className="file-input w-full font-normal"
          id="claim-proof"
          name="proof"
          required
          type="file"
        />
      </label>
      <p className="mt-2 text-sm" id="claim-proof-help">
        JPEG, PNG, or WebP, at most 5 MiB.
      </p>
      {replacing ? <p className="mt-4 text-sm">Submitting again replaces your pending claim and its image.</p> : null}
      {message ? (
        <p className="mt-4 text-sm" role="status">
          {message}
        </p>
      ) : null}
      <button className="btn btn-primary mt-6" disabled={pending} type="submit">
        Submit claim
      </button>
    </form>
  );
}

function guardProofSize(event: FormEvent<HTMLFormElement>, setOversized: (message: string) => void) {
  const file = selectedProof(event.currentTarget);
  if (!file || file.size <= PROOF_LIMIT) {
    setOversized("");
    return;
  }
  event.preventDefault();
  setOversized("Use an image of at most 5 MiB.");
}

function selectedProof(form: HTMLFormElement): File | null {
  const field = form.elements.namedItem("proof");
  if (!(field instanceof HTMLInputElement)) return null;
  return field.files?.[0] ?? null;
}
