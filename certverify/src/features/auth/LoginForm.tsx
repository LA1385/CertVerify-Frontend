"use client";

import { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Link from "next/dist/client/link";
import { useAuthStore } from "./store";

// Displays the registration confirmation when users arrive from sign-up.
export default function LoginForm() {
  const [registrationHandoff] = useState(
    () => useAuthStore.getState().registrationHandoff,
  );
  const [email, setEmail] = useState(registrationHandoff?.email ?? "");
  const [password, setPassword] = useState("");
  const [isDisabled, setIsDisabled] = useState(false);

  // Consumes the handoff after the login form has saved its initial values.
  useEffect(() => {
    if (
      registrationHandoff &&
      useAuthStore.getState().registrationHandoff === registrationHandoff
    ) {
      useAuthStore.setState({ registrationHandoff: null });
    }
  }, [registrationHandoff]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsDisabled(true);
    setTimeout(() => {
      console.log("Login successfuly");
      setIsDisabled(false);
    }, 2000);
  };

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="font-display text-2xl font-bold text-primary">Login</h1>
        <p className="text-xs font-bold tracking-[0.08em] text-on-surface-variant">
          AUTHORIZED ACCESS ONLY
        </p>
        {registrationHandoff && (
          <p className="text-sm font-semibold text-primary" role="status">
            {registrationHandoff.message}
          </p>
        )}
      </div>
      <div>
        <form onSubmit={handleSubmit} className="space-y-5">
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="akanni1850@gmail.com"
            label="EMAIL ADDRESS"
          />
          <Input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••••••"
            label="PASSWORD"
          />
          <p className="-mt-2 text-sm font-semibold text-secondary">
            Forgot password?
          </p>
          <Button type="submit" label="LOG IN" isDisabled={isDisabled} />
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
