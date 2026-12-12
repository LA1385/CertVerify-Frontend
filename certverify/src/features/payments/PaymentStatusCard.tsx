"use client";

import { useEffect, useId } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import Button from "@/components/ui/Button";
import { useAuthStore } from "@/features/auth";
import type { VerifyPaymentResponse } from "@/types/payment";
import { clearCheckout, readCheckout } from "./checkoutStorage";
import { PaymentApiError, verifyPayment } from "./services";

class PaymentSignInRequired extends Error {}

// Distinguishes provider declines from unsuccessful status checks.
function isFinalFailure(payment: VerifyPaymentResponse) {
  const status = payment.status.trim().toLowerCase();
  return status === "abandoned" || status === "initiation_failed" ||
    (status === "failed" && !payment.message);
}

// Uses the current session or the matching checkout credential.
async function checkPayment(reference: string) {
  const session = useAuthStore.getState().session;
  const checkout = readCheckout();
  const accessToken = session && session.expiresAt > Date.now()
    ? session.accessToken
    : checkout?.reference === reference ? checkout.accessToken : undefined;

  if (!accessToken) throw new PaymentSignInRequired();

  try {
    const payment = await verifyPayment(reference, accessToken);
    if (payment.paid || isFinalFailure(payment)) clearCheckout(reference);
    return payment;
  } catch (error) {
    if (error instanceof PaymentApiError && error.status === 401) {
      if (accessToken === checkout?.accessToken) clearCheckout(reference);
      throw new PaymentSignInRequired();
    }
    throw error;
  }
}

// Shows the verified outcome and lets users resume unfinished payments.
export default function PaymentStatusCard({ reference }: { reference: string | null }) {
  const scope = useId();
  const { data, error, isFetching, isPending, refetch } = useQuery({
    queryKey: ["payments", "verify", reference, scope],
    // Checks only the reference supplied by the return URL.
    queryFn: () => checkPayment(reference ?? ""),
    enabled: reference !== null,
    gcTime: 0,
    retry: false,
    networkMode: "always",
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  // Removes the saved credential if it expires while this page stays open.
  useEffect(() => {
    const checkout = readCheckout();
    if (!reference || checkout?.reference !== reference) return;

    const timer = window.setTimeout(() => clearCheckout(reference), checkout.expiresAt - Date.now());
    return () => window.clearTimeout(timer);
  }, [reference]);

  const backToUpgrade = <Link href="/dashboard" className="font-semibold text-secondary underline">Back to Upgrade</Link>;
  let title: string;
  let message: string | undefined;
  let action = null;

  if (!reference) {
    title = "Missing payment reference";
    message = "The return link did not include a transaction reference.";
    action = backToUpgrade;
  } else if (isFetching || isPending) {
    title = "Checking your payment…";
  } else if (error instanceof PaymentSignInRequired) {
    title = "Sign in to check your payment";
    message = "Use the account that started the checkout.";
    action = (
      <Link href={{ pathname: "/login", query: { paymentReference: reference } }} className="font-semibold text-secondary underline">
        Sign in
      </Link>
    );
  } else if (!error && data?.paid) {
    title = "Payment successful";
    action = <Link href="/dashboard" className="font-semibold text-secondary underline">Back to dashboard</Link>;
  } else if (!error && data && isFinalFailure(data)) {
    title = "Payment failed";
    action = backToUpgrade;
  } else {
    const pending = !error && data?.status.trim().toLowerCase() === "pending";
    title = pending ? "Payment is still processing" : "Unable to confirm payment";
    message = pending ? "Check again in a moment." : error?.message ?? data?.message ?? "Please check again shortly.";
    action = <Button type="button" label="Check again" isDisabled={false} onSelect={() => void refetch()} />;
  }

  return (
    <section className="mx-auto w-full max-w-md space-y-4 rounded-xl border border-outline-variant bg-surface-container-lowest p-6 sm:p-8">
      <div role="status" className="space-y-2">
        <h1 className="font-display text-2xl font-bold text-primary">{title}</h1>
        {message && <p className="text-sm text-on-surface-variant">{message}</p>}
      </div>
      {action}
    </section>
  );
}