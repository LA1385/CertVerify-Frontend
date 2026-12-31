import { useEffect, useId, useRef, useState } from "react";
import Button from "@/components/ui/Button";

type ApiKeyDialogProps = {
  apiKey: string;
  title?: string;
  onDismiss: () => void;
};

// Reveals the new secret until the user closes the dialog.
export default function ApiKeyDialog({ apiKey, title = "API key created", onDismiss }: ApiKeyDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const [copyStatus, setCopyStatus] = useState("");

  // Opens a modal so focus stays with the copy controls.
  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  // Copies the secret and offers manual copying if needed.
  async function copyKey() {
    try {
      await navigator.clipboard.writeText(apiKey);
      setCopyStatus("API key copied.");
    } catch {
      setCopyStatus("Could not copy automatically. Select and copy the key above.");
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onClose={onDismiss}
      className="m-auto w-[calc(100%-2rem)] max-w-lg border border-outline-variant bg-surface-container-lowest p-6 text-on-surface backdrop:bg-primary/50"
    >
      <div className="space-y-4">
        <h3 id={titleId} className="font-display text-xl font-bold text-primary">{title}</h3>
        <p id={descriptionId} className="text-sm text-on-surface-variant">
          Save this key somewhere secure. This is the only time you can view the full key.
        </p>
        <code className="block select-all break-all bg-surface-container-low p-3 font-mono text-sm">
          {apiKey}
        </code>
        <Button type="button" label="Copy API key" isDisabled={false} onSelect={copyKey} />
        <p role="status" className="text-sm text-on-surface-variant">{copyStatus}</p>
        <form method="dialog">
          <button type="submit" className="text-sm font-semibold text-primary underline underline-offset-4">
            Done
          </button>
        </form>
      </div>
    </dialog>
  );
}
