"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Loader2 } from "lucide-react";
import { ApiError } from "@/lib/api";
import { getScanStatus } from "./services";

const POLL_INTERVAL_MS = 2_000;
const GIVE_UP_AFTER_MS = 3 * 60_000;

const progressMessages = {
  pending: "Your certificate is in the queue.",
  started: "Analysing the document for signs of tampering.",
  retrying: "We hit a temporary problem and are retrying the scan.",
} as const;

// Polls the scan, then sends the user to the finished report.
export default function ScanProgress({ taskId }: { taskId: string }) {
  const router = useRouter();
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setTimedOut(true), GIVE_UP_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);

  const { data, error } = useQuery({
    queryKey: ["scan-status", taskId],
    queryFn: () => getScanStatus(taskId),
    // Stops on a final status, a request error, or after the time limit.
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (timedOut || query.state.status === "error") return false;
      if (status === "success" || status === "failure") return false;
      return POLL_INTERVAL_MS;
    },
    retry: (failureCount, requestError) => {
      const isFinal =
        requestError instanceof ApiError && [401, 403, 404].includes(requestError.status);
      return !isFinal && failureCount < 3;
    },
  });

  const transactionRef = data?.status === "success" ? data.result?.transaction_ref : undefined;

  useEffect(() => {
    if (transactionRef) {
      router.replace(`/report/${encodeURIComponent(transactionRef)}`);
    }
  }, [transactionRef, router]);

  const failureMessage =
    data?.status === "failure"
      ? (data.error ?? "The scan could not be completed.")
      : data?.status === "success" && !transactionRef
        ? "The scan finished, but its report could not be loaded."
        : error?.message;

  if (failureMessage) {
    return (
      <div className="space-y-5 border border-error bg-surface-container-lowest p-8 text-center" role="alert">
        <AlertTriangle className="mx-auto size-8 text-error" aria-hidden />
        <h1 className="font-display text-xl font-bold text-primary">Scan failed</h1>
        <p className="text-sm text-on-surface-variant">{failureMessage}</p>
        <Link href="/upload" className="inline-block text-sm font-bold text-secondary hover:underline">
          Try another upload
        </Link>
      </div>
    );
  }

  const status = data?.status;
  const message =
    status === "started" || status === "retrying"
      ? progressMessages[status]
      : progressMessages.pending;

  return (
    <div className="space-y-5 border border-outline-variant bg-surface-container-lowest p-8 text-center" role="status">
      <Loader2 className="mx-auto size-8 animate-spin text-secondary" aria-hidden />
      <h1 className="font-display text-xl font-bold text-primary">Scanning your certificate</h1>
      <p className="text-sm text-on-surface-variant">{message}</p>
      {timedOut ? (
        <p className="text-sm font-semibold text-primary">
          This is taking longer than expected. We will email you the report when it is ready.
        </p>
      ) : (
        <p className="text-xs text-on-surface-variant">This usually takes under a minute.</p>
      )}
    </div>
  );
}