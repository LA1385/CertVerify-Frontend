"use client";

import { useRef, useState, type SubmitEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { RegisterRequest } from "@/types/auth";
import { AuthApiError, register } from "./services";
import { useAuthStore } from "./store";

type RegisterField = keyof RegisterRequest;
type FieldErrors = Partial<Record<RegisterField, string>>;

// Connects account creation to the login screen.
export default function RegisterForm() {
  const router = useRouter();
  const [fields, setFields] = useState<RegisterRequest>({
    full_name: "",
    email: "",
    password: "",
  });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const submitting = useRef(false);
  const { mutate, isPending, isSuccess, error, reset } = useMutation({
    mutationFn: register,
    gcTime: 0,
    networkMode: "always",
    retry: false,
  });

  // Clears stale messages when the user corrects a field.
  function updateField(field: RegisterField, value: string) {
    setFields((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    if (error) reset();
  }

  // Puts FastAPI validation messages next to the matching input.
  function getFieldError(field: RegisterField) {
    const issue =
      error instanceof AuthApiError
        ? error.validationIssues.find(
            ({ loc }) => loc[0] === "body" && loc[1] === field,
          )
        : undefined;

    return fieldErrors[field] ?? issue?.msg;
  }

  // Validates required fields and submits one registration request at a time.
  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;

    const fullName = fields.full_name.trim();
    const email = fields.email.trim();
    const password = fields.password;
    const errors: FieldErrors = {};

    if (!fullName) errors.full_name = "Enter your organization name.";
    if (!email) errors.email = "Enter your email address.";
    if (!password) {
      errors.password = "Enter a password.";
    } else if ([...password].length < 6) {
      errors.password = "Password must be at least 6 characters long.";
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    submitting.current = true;
    mutate(
      { full_name: fullName, email, password },
      {
        onError: () => {
          submitting.current = false;
        },
        onSuccess: ({ email, message }) => {
          setFields((current) => ({ ...current, password: "" }));
          useAuthStore.setState({ registrationHandoff: { email, message } });
          router.replace("/login");
        },
      },
    );
  }

  return (
    <div className="space-y-7">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-bold text-primary">
            Create your account
          </h1>
          <p className="text-sm text-on-surface-variant">
            Join the secure network for credential verification.
          </p>
        </div>
        <fieldset disabled={isPending || isSuccess} className="space-y-5">
          <Input
            type="text"
            value={fields.full_name}
            onChange={(e) => updateField("full_name", e.target.value)}
            placeholder="University or Company Name"
            label="ORGANIZATION"
            error={getFieldError("full_name")}
          />
          <Input
            type="email"
            value={fields.email}
            onChange={(e) => updateField("email", e.target.value)}
            placeholder="akanni1850@gmail.com"
            label="Email ADDRESS"
            error={getFieldError("email")}
          />
          <Input
            type="password"
            value={fields.password}
            onChange={(e) => updateField("password", e.target.value)}
            placeholder="••••••••••••"
            label="PASSWORD"
            error={getFieldError("password")}
          />
          <Button
            type="submit"
            label="CREATE AN ACCOUNT"
            isDisabled={isPending || isSuccess}
            error={error?.message}
          />
        </fieldset>
      </form>
      <div className="flex items-center justify-center gap-2 border-t border-outline-variant pt-6 text-sm text-on-surface-variant">
        <p>Already have an account?</p>
        <Link
          href="/login"
          className="font-bold text-primary hover:text-secondary"
        >
          Log in
        </Link>
      </div>
    </div>
  );
}
