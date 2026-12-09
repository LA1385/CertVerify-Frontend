"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { ApiError } from "@/lib/api";
import type { ExtractedInfo, ExtractedSubject, Verdict } from "@/types/verification";
import { getReport } from "./services";

const verdictStyles: Record<Verdict, { label: string; text: string; bar: string; border: string }> = {
  AUTHENTIC: { label: "Likely authentic", text: "text-secondary", bar: "bg-secondary", border: "border-secondary" },
  SUSPICIOUS: { label: "Suspicious", text: "text-amber-700", bar: "bg-amber-600", border: "border-amber-600" },
  HIGH_RISK: { label: "High risk", text: "text-error", bar: "bg-error", border: "border-error" },
};

const detailFields: [keyof ExtractedInfo, string][] = [
  ["candidate_name", "Candidate"],
  ["registration_number", "Registration number"],
  ["exam_year", "Exam year"],
  ["school_name", "School"],
  ["date_of_birth", "Date of birth"],
  ["gender", "Gender"],
];

// The backend can return subjects as plain strings or as objects.
function toSubject(subject: ExtractedSubject | string): ExtractedSubject {
  return typeof subject === "string" ? { subject } : subject;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 border border-outline-variant bg-surface-container-lowest p-6">
      <h2 className="text-xs font-bold tracking-[0.08em] text-on-surface-variant">{title}</h2>
      {children}
    </section>
  );
}

export default function ReportView({ transactionRef }: { transactionRef: string }) {
  const { data: report, error, isPending } = useQuery({
    queryKey: ["report", transactionRef],
    queryFn: () => getReport(transactionRef),
    // A saved report never changes.
    staleTime: Infinity,
    retry: (failureCount, requestError) => {
      const isFinal =
        requestError instanceof ApiError && [401, 403, 404].includes(requestError.status);
      return !isFinal && failureCount < 2;
    },
  });

  if (isPending) {
    return (
      <div className="flex justify-center p-12" role="status">
        <Loader2 className="size-8 animate-spin text-secondary" aria-label="Loading report" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4 border border-error bg-surface-container-lowest p-8 text-center" role="alert">
        <p className="text-sm text-on-surface-variant">
          {error instanceof ApiError && error.status === 404
            ? "This report was not found on your account."
            : error.message}
        </p>
        <Link href="/upload" className="text-sm font-bold text-secondary hover:underline">
          Verify a certificate
        </Link>
      </div>
    );
  }

  const style = report.final_verdict ? verdictStyles[report.final_verdict] : null;
  const score = Math.round(report.final_trust_score ?? 0);
  const info = report.extracted_info ?? {};
  const details = detailFields.filter(([key]) => info[key] !== undefined && info[key] !== null && info[key] !== "");
  const subjects = (info.subjects ?? []).map(toSubject);
  const hasFindings =
    report.flagged_issues.length > 0 ||
    report.triggered_flags.length > 0 ||
    report.tampering_signs.length > 0;

  return (
    <div className="space-y-6">
      <div className={`space-y-4 border-l-4 bg-surface-container-lowest p-6 ${style?.border ?? "border-outline"}`}>
        <p className="text-xs font-bold tracking-[0.08em] text-on-surface-variant">
          {report.cert_type ? `${report.cert_type} CERTIFICATE` : "CERTIFICATE"} SCAN RESULT
        </p>
        <div className="flex items-end justify-between gap-4">
          <h1 className={`font-display text-3xl font-bold ${style?.text ?? "text-primary"}`}>
            {style?.label ?? "Result unavailable"}
          </h1>
          <p className="font-mono text-3xl font-bold text-primary">
            {score}
            <span className="text-base text-on-surface-variant">/100</span>
          </p>
        </div>
        <div
          className="h-2 w-full bg-surface-container-high"
          role="meter"
          aria-label="Trust score"
          aria-valuenow={score}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className={`h-full ${style?.bar ?? "bg-outline"}`} style={{ width: `${Math.min(100, Math.max(0, score))}%` }} />
        </div>
        <p className="text-xs text-on-surface-variant">{report.decision_limit}</p>
      </div>

      {!details.length && !subjects.length && !hasFindings && (
        <div className="space-y-2 border border-outline-variant bg-surface-container-lowest p-6" role="status">
          <p className="text-sm font-semibold text-primary">We could not read any details from this document.</p>
          <p className="text-sm text-on-surface-variant">
            Check that you chose the right exam body and that the image is clear, then scan it again.
          </p>
        </div>
      )}

      {hasFindings && (
        <Section title="WHAT WE FOUND">
          <ul className="space-y-2 text-sm text-on-surface">
            {report.triggered_flags.map((flag) => (
              <li key={flag.flag} className="flex justify-between gap-4">
                <span>{flag.description}</span>
                <span className="shrink-0 font-mono text-xs text-error">-{flag.severity}</span>
              </li>
            ))}
            {report.flagged_issues.map((issue, index) => (
              <li key={`issue-${index}`}>{issue}</li>
            ))}
            {report.tampering_signs.map((sign, index) => (
              <li key={`sign-${index}`} className="text-error">
                Possible tampering: {sign}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {details.length > 0 && (
        <Section title="DETAILS READ FROM THE CERTIFICATE">
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {details.map(([key, label]) => (
              <div key={key}>
                <dt className="text-xs text-on-surface-variant">{label}</dt>
                <dd className="text-sm font-semibold text-primary">{String(info[key])}</dd>
              </div>
            ))}
          </dl>
        </Section>
      )}

      {subjects.length > 0 && (
        <Section title="SUBJECTS AND GRADES">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-on-surface-variant">
              <tr>
                <th className="py-2 font-semibold">Subject</th>
                <th className="py-2 font-semibold">Grade</th>
                <th className="py-2 font-semibold">Remark</th>
              </tr>
            </thead>
            <tbody>
              {subjects.map((subject, index) => (
                <tr key={`${subject.subject}-${index}`} className="border-t border-outline-variant">
                  <td className="py-2">{subject.subject}</td>
                  <td className="py-2 font-mono">{subject.grade ?? "-"}</td>
                  <td className="py-2">{subject.remark ?? "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>
      )}

      <Link href="/upload" className="inline-block text-sm font-bold text-secondary hover:underline">
        Verify another certificate
      </Link>
    </div>
  );
}