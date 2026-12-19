"use client";

import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { LoginRequest } from "@/types/auth";
import { AuthApiError, login } from "./services";
import { useAuthStore } from "./store";

// Signs users in and restores the email after registration.
export default function LoginForm() {
  const router = useRouter();
  const [registrationHandoff] = useState(
    () => useAuthStore.getState().registrationHandoff,
  );
  const [email, setEmail] = useState(registrationHandoff?.email ?? "");
  const [password, setPassword] = useState("");
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const isPasswordTooShort = [...password].length < 6;
  const submitting = useRef(false);
  const { mutate, isPending, isSuccess, error, reset } = useMutation({
    mutationFn: login,
    gcTime: 0,
    networkMode: "always",
    retry: false,
  });

  // Consumes the handoff after the login form has saved its initial values.
  useEffect(() => {
    if (
      registrationHandoff &&
      useAuthStore.getState().registrationHandoff === registrationHandoff
    ) {
      useAuthStore.setState({ registrationHandoff: null });
    }
  }, [registrationHandoff]);

  // Matches backend validation messages to the affected input.
  function getFieldError(field: keyof LoginRequest) {
    if (hasSubmitted && field === "email" && !email.trim()) {
      return "Enter your email address.";
    }
    if (hasSubmitted && field === "password" && isPasswordTooShort) {
      return password ? "Password must be at least 6 characters." : "Enter your password.";
    }

    if (error instanceof AuthApiError) {
      return error.validationIssues.find(
        ({ loc }) => loc[0] === "body" && loc[1] === field,
      )?.msg;
    }
  }

  // Saves the session and resumes a payment when requested.
  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;

    setHasSubmitted(true);
    const submittedEmail = email.trim();
    if (!submittedEmail || isPasswordTooShort) return;

    submitting.current = true;
    mutate(
      { email: submittedEmail, password },
      {
        onError: () => {
          submitting.current = false;
        },
        onSuccess: (response) => {
          useAuthStore.getState().startSession(response);
          setPassword("");
          const reference = new URLSearchParams(window.location.search).get("paymentReference");
          router.replace(reference
            ? `/payment-success?${new URLSearchParams({ reference })}`
            : "/dashboard");
        },
      },
    );
  }

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="font-display text-2xl font-bold text-primary">Login</h1>
        <p className="text-xs font-bold tracking-[0.08em] text-on-surface-variant">
          AUTHORIZED ACCESS ONLY
        </p>
        {registrationHandoff && (
          <p className="text-sm font-semibold text-secondary" role="status">
            {registrationHandoff.message}
          </p>
        )}
      </div>
      <div>
        <form onSubmit={handleSubmit} className="space-y-5">
          <Input
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) reset();
            }}
            placeholder="akanni1850@gmail.com"
            label="EMAIL ADDRESS"
            error={getFieldError("email")}
          />
          <Input
            type="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (error) reset();
            }}
            placeholder="••••••••••••"
            label="PASSWORD"
            error={getFieldError("password")}
          />
          <Link
            href="/forgot-password"
            className="block -mt-2 text-sm font-semibold text-secondary hover:underline"
          >
            Forgot password?
          </Link>
          <Button
            type="submit"
            label="LOG IN"
            isDisabled={isPending || isSuccess}
            error={error?.message}
          />
        </form>
      </div>
      <div className="flex items-center justify-center gap-2 border-t border-outline-variant pt-6 text-sm text-on-surface-variant">
        <p>Don&apos;t have an account?</p>
        <Link
          href="/register"
          className="font-bold text-primary hover:text-secondary"
        >
          Sign up
        </Link>
      </div>
    </div>
  );
}
