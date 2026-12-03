const REASON_LIMIT = 500;

export function rejectionReasonError(value: string): string | null {
  const reason = value.trim();
  if (!reason) return "Enter the reason for refusing this claim.";
  if (reason.length > REASON_LIMIT) return `Use ${REASON_LIMIT} characters or fewer.`;
  return null;
}

export function rejectionReason(value: string): string {
  return value.trim();
}
