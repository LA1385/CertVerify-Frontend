"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useId, useState } from "react";
import { useAuthStore } from "@/features/auth";
import ApiKeyList from "./ApiKeyList";
import GenerateApiKeyForm from "./GenerateApiKeyForm";

// Shows key management only while the user is signed in.
export default function ApiKeysPanel() {
  const isSignedIn = useAuthStore((state) => state.session !== null);

  return (
    <section className="max-w-lg space-y-4 border border-outline-variant bg-surface-container-lowest p-5">
      <h2 className="font-display text-xl font-bold text-primary">API keys</h2>
      {isSignedIn ? (
        <KeyManagement />
      ) : (
        <p className="text-sm text-on-surface-variant">
          <Link href="/login" className="font-semibold text-primary underline">Sign in</Link> to manage API keys.
        </p>
      )}
    </section>
  );
}

// Shares the page and cache scope between the two controls.
function KeyManagement() {
  const queryClient = useQueryClient();
  const scope = useId();
  const queryScope = ["b2b-keys", scope] as const;
  const [page, setPage] = useState(1);

  // Reloads keys after an action changes the list.
  async function refreshKeys() {
    await queryClient.cancelQueries({ queryKey: queryScope });
    void queryClient.invalidateQueries({ queryKey: queryScope });
  }

  // Returns to the newest page after creating a key.
  function showNewKey() {
    void refreshKeys();
    setPage(1);
  }

  return (
    <>
      <GenerateApiKeyForm onCreated={showNewKey} />
      <ApiKeyList queryScope={queryScope} page={page} onPageChange={setPage} onUpdated={refreshKeys} />
    </>
  );
}
