import { useEffect, useId, useRef, useState, type SubmitEvent } from "react";
import { useAuthStore } from "@/features/auth";
import { B2BApiError, revokeApiKey, rotateApiKey } from "./services";

export type ApiKeyAction = {
  kind: "rotate" | "revoke";
  keyId: string;
  keyName: string;
  maskedKey: string;
};

type ApiKeyActionDialogProps = {
  action: ApiKeyAction;
  onDismiss: () => void;
  onComplete: (replacementSecret: string | null) => void;
};

// Confirms an action before changing the selected key.
export default function ApiKeyActionDialog({ action, onDismiss, onComplete }: ApiKeyActionDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const submitting = useRef(false);
  const titleId = useId();
  const descriptionId = useId();
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState("");
  const isRotate = action.kind === "rotate";
  const label = isRotate ? "Rotate key" : "Revoke key";

  // Opens a modal with Cancel as its first control.
  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  // Sends the confirmed key ID using the current session.
  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;

    const session = useAuthStore.getState().session;
    if (!session || session.expiresAt <= Date.now()) {
      setError("Sign in again to manage your API keys.");
      return;
    }

    submitting.current = true;
    setIsPending(true);
    setError("");
    try {
      let replacementSecret: string | null = null;
      if (isRotate) {
        const response = await rotateApiKey(action.keyId, session.accessToken);
        replacementSecret = response.api_key;
      } else {
        await revokeApiKey(action.keyId, session.accessToken);
      }
      dialog.current?.close();
      onComplete(replacementSecret);
    } catch (failure) {
      if (failure instanceof B2BApiError && failure.status === 401) {
        setError("Your session expired. Sign in again to manage your API keys.");
      } else {
        setError(failure instanceof Error ? failure.message : "Could not update the API key.");
      }
    } finally {
      submitting.current = false;
      setIsPending(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onClose={onDismiss}
      onCancel={(event) => {
        if (submitting.current) event.preventDefault();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-lg border border-outline-variant bg-surface-container-lowest p-6 text-on-surface backdrop:bg-primary/50"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <h3 id={titleId} className="font-display text-xl font-bold text-primary">{label}?</h3>
        <div id={descriptionId} className="space-y-2 text-sm text-on-surface-variant">
          <p className="break-words font-semibold text-primary">{action.keyName} · {action.maskedKey}</p>
          <p>{isRotate
            ? "The current secret will stop working immediately. Update your integration with the new secret."
            : "This key will stop working immediately. Your integration will need a different active key."}</p>
        </div>
        {error && <p role="alert" className="text-sm text-error">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            disabled={isPending}
            onClick={() => dialog.current?.close()}
            className="border border-outline-variant px-4 py-2 text-sm font-semibold text-primary disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {isPending ? (isRotate ? "Rotating…" : "Revoking…") : label}
          </button>
        </div>
      </form>
    </dialog>
  );
}
