"use client";

import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useRef, useState, type SubmitEvent } from "react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { AuthApiError, requestPasswordReset } from "./services";

// Lets users request a reset password before signing in.
export default function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [emailRequired, setEmailRequired] = useState(false);
  const submitting = useRef(false);
  const { mutate, isPending, data, error, reset } = useMutation({
    mutationFn: requestPasswordReset,
    networkMode: "always",
    retry: false,
  });

  const serverEmailError =
    error instanceof AuthApiError
      ? error.validationIssues.find(
          ({ loc }) => loc[0] === "body" && loc[1] === "email",
        )?.msg
      : undefined;
  const emailError = emailRequired ? "Enter your email address." : serverEmailError;

  // Stops duplicate requests while the reset email request is pending.
  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;

    const submittedEmail = email.trim();
    if (!submittedEmail) {
      setEmailRequired(true);
      return;
    }

    submitting.current = true;
    mutate(
      { email: submittedEmail },
      {
        onError: () => {
          submitting.current = false;
        },
      },
    );
  }

  return (
    <div className="space-y-5">
      <h1 className="font-display text-2xl font-bold text-primary">
        Forgot password?
      </h1>
      {data ? (
        <p role="status" className="text-sm text-on-surface-variant">
          {data.message}
        </p>
      ) : (
        <form onSubmit={handleSubmit}>
          <fieldset disabled={isPending} className="space-y-5">
            <Input
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setEmailRequired(false);
                if (error) reset();
              }}
              placeholder="you@example.com"
              label="EMAIL ADDRESS"
              error={emailError}
            />
            <Button
              type="submit"
              label="SEND RESET LINK"
              isDisabled={isPending}
              error={serverEmailError ? undefined : error?.message}
            />
          </fieldset>
        </form>
      )}
      <Link
        href="/login"
        className="inline-block text-sm font-bold text-primary hover:text-secondary"
      >
        Back to login
      </Link>
    </div>
  );
}
