export const QUEUE_PAGE_SIZE = 20;

const STATUSES = new Set(["pending", "approved", "rejected"]);

export type ReviewQueueStatus = "pending" | "approved" | "rejected";

export type ReviewQueue = {
  status: ReviewQueueStatus;
  q: string;
  page: number;
};

export function reviewQueue(params: { status?: string; q?: string; page?: string }): ReviewQueue {
  const status = params.status && STATUSES.has(params.status) ? (params.status as ReviewQueueStatus) : "pending";
  const page = Number(params.page);
  return {
    status,
    q: (params.q ?? "").trim(),
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}
