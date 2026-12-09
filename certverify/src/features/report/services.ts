import { apiFetch } from "@/lib/api";
import type { VerificationReport } from "@/types/verification";

// Loads the saved report for a finished scan.
export function getReport(transactionRef: string) {
  return apiFetch<VerificationReport>(
    `/AI_pipeline/verify/report/${encodeURIComponent(transactionRef)}`,
  );
}