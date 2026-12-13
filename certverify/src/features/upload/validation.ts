export const ACCEPTED_TYPES = ["image/jpeg", "image/png", "application/pdf"];
export const MAX_FILE_BYTES = 10 * 1024 * 1024;

// Returns an error message, or null when the file can be uploaded.
export function validateCertificate(file: File): string | null {
  if (!ACCEPTED_TYPES.includes(file.type)) {
    return "Only JPG, PNG and PDF files are supported.";
  }
  if (file.size === 0) {
    return "This file is empty.";
  }
  if (file.size > MAX_FILE_BYTES) {
    return "The file must be 10 MB or smaller.";
  }
  return null;
}