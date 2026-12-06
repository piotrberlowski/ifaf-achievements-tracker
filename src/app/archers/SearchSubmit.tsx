"use client";

import { PendingProgress } from "@/components/PendingProgress";
import { useFormStatus } from "react-dom";

export function SearchSubmit() {
  const { pending } = useFormStatus();

  return (
    <>
      <button className="btn btn-primary mt-6" disabled={pending} type="submit">
        Search
      </button>
      {pending ? <PendingProgress label="Searching" /> : null}
    </>
  );
}
