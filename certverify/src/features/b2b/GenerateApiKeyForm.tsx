"use client";

import { useId, useRef, useState, type SubmitEvent } from "react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { useAuthStore } from "@/features/auth";
import ApiKeyDialog from "./ApiKeyDialog";
import { B2BApiError, generateApiKey } from "./services";

// Submits a key name and holds the secret for display.
export default function GenerateApiKeyForm({ onCreated }: { onCreated: () => void }) {
  const nameId = useId();
  const submitting = useRef(false);
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState("");
  const [requestError, setRequestError] = useState("");
  const [isPending, setIsPending] = useState(false);
  const [apiKey, setApiKey] = useState<string | null>(null);

  // Uses the current session and blocks duplicate submissions.
  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || apiKey) return;

    const keyName = name.trim();
    setRequestError("");
    if (!keyName) {
      setNameError("Enter a name for this API key.");
      return;
    }

    const session = useAuthStore.getState().session;
    if (!session || session.expiresAt <= Date.now()) {
      setRequestError("Sign in again to generate an API key.");
      return;
    }

    submitting.current = true;
    setIsPending(true);
    try {
      const response = await generateApiKey(keyName, session.accessToken);
      setApiKey(response.api_key);
      setName("");
      onCreated();
    } catch (error) {
      if (error instanceof B2BApiError && error.status === 401) {
        setRequestError("Your session expired. Sign in again to generate an API key.");
      } else {
        setRequestError(error instanceof Error ? error.message : "Could not generate the API key.");
      }
    } finally {
      submitting.current = false;
      setIsPending(false);
    }
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          id={nameId}
          label="Key name"
          type="text"
          value={name}
          placeholder="e.g. University Admissions"
          onChange={(event) => {
            setName(event.target.value);
            setNameError("");
          }}
          error={nameError}
        />
        <Button type="submit" label="Generate API key" isDisabled={isPending} error={requestError} />
      </form>
      {apiKey && <ApiKeyDialog apiKey={apiKey} onDismiss={() => setApiKey(null)} />}
    </>
  );
}
