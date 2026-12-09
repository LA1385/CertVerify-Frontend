"use client";

import { useCallback, useState, type ChangeEvent, type DragEvent } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { FileUp, X } from "lucide-react";
import Button from "@/components/ui/Button";
import { startScan } from "@/features/scan/services";
import { useUploadStore, type CertType } from "./store";
import { ACCEPTED_TYPES, validateCertificate } from "./validation";

const certTypes: CertType[] = ["WAEC", "NECO"];

// Shows the chosen file and frees its temporary URL when it changes.
function FilePreview({ file }: { file: File }) {
  const previewRef = useCallback(
    (element: HTMLImageElement | HTMLIFrameElement | null) => {
      if (!element) return;
      const url = URL.createObjectURL(file);
      element.src = url;
      return () => URL.revokeObjectURL(url);
    },
    [file],
  );

  if (file.type === "application/pdf") {
    return <iframe ref={previewRef} title="Certificate preview" className="h-96 w-full" />;
  }

  // next/image cannot optimise a local object URL.
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={previewRef} alt="Certificate preview" className="mx-auto max-h-96 object-contain" />;
}

export default function CertificateUpload() {
  const router = useRouter();
  const { certType, file, setCertType, setFile } = useUploadStore();
  const scan = useMutation({
    mutationFn: startScan,
    gcTime: 0,
    networkMode: "always",
    retry: false,
  });
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  function selectFiles(files: FileList | null) {
    if (!files?.length) return;

    const problem =
      files.length > 1 ? "Upload one certificate at a time." : validateCertificate(files[0]);

    setError(problem);
    setFile(problem ? null : files[0]);
  }

  // Queues the scan, then follows its progress on the scan page.
  function handleScan() {
    if (!file || !certType) return;

    scan.mutate(
      { file, certType },
      {
        onSuccess: (response) => {
          // Clears the file so going back cannot spend a second credit.
          setFile(null);
          router.push(`/scan/${encodeURIComponent(response.task_id)}`);
        },
      },
    );
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    selectFiles(event.target.files);
    // Lets the user pick the same file again after removing it.
    event.target.value = "";
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDragging(false);
    selectFiles(event.dataTransfer.files);
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="font-display text-2xl font-bold text-primary">Verify a certificate</h1>
        <p className="text-sm text-on-surface-variant">
          Choose the exam body, then upload a clear copy of the certificate.
        </p>
      </div>

      <fieldset className="grid grid-cols-2 gap-3">
        <legend className="mb-2 text-xs font-bold tracking-[0.08em] text-on-surface-variant">
          EXAM BODY
        </legend>
        {certTypes.map((type) => (
          <label
            key={type}
            className={`flex h-12 cursor-pointer items-center justify-center border text-sm font-bold has-focus-visible:outline-2 has-focus-visible:outline-primary ${
              certType === type
                ? "border-primary bg-primary text-white"
                : "border-outline-variant bg-surface-container-lowest text-primary"
            }`}
          >
            <input
              type="radio"
              name="certType"
              value={type}
              checked={certType === type}
              onChange={() => setCertType(type)}
              className="sr-only"
            />
            {type}
          </label>
        ))}
      </fieldset>

      {file ? (
        <div className="space-y-3 border border-outline-variant bg-surface-container-lowest p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="truncate text-sm font-semibold text-primary">
              {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
            </p>
            <button
              type="button"
              onClick={() => setFile(null)}
              aria-label="Remove file"
              className="cursor-pointer text-on-surface-variant hover:text-error"
            >
              <X className="size-5" />
            </button>
          </div>
          <FilePreview file={file} />
        </div>
      ) : (
        <label
          onDragOver={(event) => {
            event.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
              setIsDragging(false);
            }
          }}
          onDrop={handleDrop}
          className={`flex cursor-pointer flex-col items-center gap-3 border-2 border-dashed px-6 py-12 text-center has-focus-visible:outline-2 has-focus-visible:outline-primary ${
            isDragging
              ? "border-secondary bg-surface-container"
              : "border-outline-variant bg-surface-container-lowest"
          }`}
        >
          <FileUp className="size-8 text-secondary" aria-hidden />
          <span className="text-sm font-bold text-primary">
            Drag your certificate here, or click to browse
          </span>
          <span className="text-xs text-on-surface-variant">JPG, PNG or PDF, up to 10 MB</span>
          <input
            type="file"
            accept={ACCEPTED_TYPES.join(",")}
            onChange={handleChange}
            className="sr-only"
          />
        </label>
      )}

      {error && (
        <p className="text-xs text-error" role="alert">
          {error}
        </p>
      )}

      {file && !certType && (
        <p className="text-sm text-on-surface-variant" role="status">
          Choose WAEC or NECO to continue.
        </p>
      )}

      {file && certType && (
        <Button
          type="button"
          label="SCAN CERTIFICATE"
          onSelect={handleScan}
          isDisabled={scan.isPending || scan.isSuccess}
          error={scan.error?.message}
        />
      )}
    </div>
  );
}