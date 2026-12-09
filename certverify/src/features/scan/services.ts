import { apiFetch } from "@/lib/api";
import type { ScanStatusResponse, StartScanRequest, StartScanResponse } from "@/types/verification";

// Queues the certificate for scanning. The browser sets the multipart boundary.
export function startScan({ file, certType }: StartScanRequest) {
  const form = new FormData();
  form.append("file", file);
  form.append("cert_type", certType);

  return apiFetch<StartScanResponse>("/AI_pipeline/verify/analyse", {
    method: "POST",
    body: form,
  });
}

// Checks how far a queued scan has got.
export function getScanStatus(taskId: string) {
  return apiFetch<ScanStatusResponse>(
    `/AI_pipeline/verify/status/${encodeURIComponent(taskId)}`,
  );
}