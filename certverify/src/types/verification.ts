import type { CertType } from "@/features/upload/store";

export type Verdict = "AUTHENTIC" | "SUSPICIOUS" | "HIGH_RISK";

export type TaskStatus = "pending" | "started" | "retrying" | "success" | "failure";

export type StartScanRequest = {
  file: File;
  certType: CertType;
};

export type StartScanResponse = {
  task_id: string;
  status: TaskStatus;
  transaction_ref: string;
  credits_remaining: number;
  message: string;
};

// The short result the status endpoint returns once a scan succeeds.
export type ScanResult = {
  transaction_ref: string;
  final_verdict: Verdict;
  final_trust_score: number;
  document_score: number;
  decision_limit: string | null;
};

export type ScanStatusResponse = {
  task_id: string;
  status: TaskStatus;
  created_at: string;
  updated_at: string;
  completed_at?: string;
  result?: ScanResult;
  error?: string;
  error_code?: string;
};

export type ExtractedSubject = {
  subject: string;
  grade?: string;
  remark?: string;
};

export type ExtractedInfo = {
  candidate_name?: string | null;
  registration_number?: string | null;
  exam_year?: string | number | null;
  school_name?: string | null;
  date_of_birth?: string | null;
  gender?: string | null;
  subjects?: (ExtractedSubject | string)[];
  subject_count?: number | null;
  certificate_number?: string | null;
};

export type TriggeredFlag = {
  flag: string;
  severity: number;
  description: string;
};

export type VerificationReport = {
  transaction_ref: string;
  cert_type: CertType | null;
  created_at: string;
  document_score: number | null;
  final_trust_score: number | null;
  final_verdict: Verdict | null;
  extracted_info: ExtractedInfo;
  flagged_issues: string[];
  triggered_flags: TriggeredFlag[];
  tampering_signs: string[];
  decision_limit: string;
};