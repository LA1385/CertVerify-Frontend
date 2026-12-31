import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { useAuthStore } from "@/features/auth";
import ApiKeyActionDialog, { type ApiKeyAction } from "./ApiKeyActionDialog";
import ApiKeyDialog from "./ApiKeyDialog";
import { B2BApiError, listApiKeys } from "./services";

const pageSize = 20;

type ApiKeyListProps = {
  queryScope: readonly ["b2b-keys", string];
  page: number;
  onPageChange: (page: number) => void;
  onUpdated: () => void;
};

// Shows a page of masked keys and its navigation controls.
export default function ApiKeyList({ queryScope, page, onPageChange, onUpdated }: ApiKeyListProps) {
  const [action, setAction] = useState<ApiKeyAction | null>(null);
  const [replacementSecret, setReplacementSecret] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const { data, error, isFetching, isPending, refetch } = useQuery({
    queryKey: [...queryScope, page, pageSize],
    // Reads the latest token without putting credentials in the cache key.
    queryFn: () => {
      const session = useAuthStore.getState().session;
      if (!session || session.expiresAt <= Date.now()) {
        throw new B2BApiError("Sign in again to view your API keys.", 401);
      }
      return listApiKeys(session.accessToken, page, pageSize);
    },
    gcTime: 0,
    retry: false,
  });

  const requiresSignIn = error instanceof B2BApiError && error.status === 401;
  const totalPages = data ? Math.ceil(data.count / data.page_size) : 0;
  const pageButtonClass = "border border-outline-variant px-3 py-2 font-semibold text-primary disabled:opacity-50";

  // Opens confirmation for the selected key and action.
  function confirmAction(kind: ApiKeyAction["kind"], key: { id: string; name: string; masked_key: string }) {
    setNotice("");
    setAction({ kind, keyId: key.id, keyName: key.name, maskedKey: key.masked_key });
  }

  // Refreshes the masked list and shows the action outcome.
  function handleActionComplete(secret: string | null) {
    setAction(null);
    setReplacementSecret(secret);
    if (secret === null) setNotice("API key revoked.");
    onUpdated();
  }

  return (
    <div className="space-y-3 border-t border-outline-variant pt-4 text-sm">
      <h3 className="font-semibold text-primary">Your API keys</h3>
      {notice && <p role="status">{notice}</p>}
      {isPending && <p role="status">Loading API keys…</p>}
      {requiresSignIn && (
        <p role="alert">
          <Link href="/login" className="font-semibold text-primary underline">Sign in again</Link> to view your API keys.
        </p>
      )}
      {error && !requiresSignIn && (
        <div className="space-y-2">
          <p role="alert" className="text-error">{error.message}</p>
          <button type="button" className={pageButtonClass} disabled={isFetching} onClick={() => void refetch()}>
            Try again
          </button>
        </div>
      )}
      {data && !requiresSignIn && (
        data.api_keys.length === 0 ? (
          <p className="text-on-surface-variant">{page === 1 ? "You haven’t generated any API keys yet." : "No keys on this page."}</p>
        ) : (
          <ul className="divide-y divide-outline-variant">
            {data.api_keys.map((key) => (
              <li key={key.id} className="space-y-1 py-3">
                <p className="break-words font-semibold text-primary">{key.name}</p>
                <code className="break-all font-mono">{key.masked_key}</code>
                <p className="text-on-surface-variant">
                  {key.is_active ? "Active" : "Inactive"} · {key.credits} {key.credits === 1 ? "credit" : "credits"}
                </p>
                {key.is_active && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button type="button" className={pageButtonClass} onClick={() => confirmAction("rotate", key)}>
                      Rotate
                    </button>
                    <button type="button" className={pageButtonClass} onClick={() => confirmAction("revoke", key)}>
                      Revoke
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )
      )}
      {!requiresSignIn && (page > 1 || totalPages > 1) && (
        <nav aria-label="API key pages" className="flex items-center justify-between gap-2">
          <button type="button" className={pageButtonClass} disabled={page === 1} onClick={() => onPageChange(page - 1)}>
            Previous
          </button>
          <span role="status">Page {page}{totalPages > 0 ? ` of ${totalPages}` : ""}</span>
          <button type="button" className={pageButtonClass} disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
            Next
          </button>
        </nav>
      )}
      {action && (
        <ApiKeyActionDialog action={action} onDismiss={() => setAction(null)} onComplete={handleActionComplete} />
      )}
      {replacementSecret && (
        <ApiKeyDialog
          apiKey={replacementSecret}
          title="API key rotated"
          onDismiss={() => setReplacementSecret(null)}
        />
      )}
    </div>
  );
}
