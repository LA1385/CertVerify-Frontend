"use client";

import { useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import Button from "@/components/ui/Button";
import { useAuthStore } from "@/features/auth";
import { saveCheckout } from "./checkoutStorage";
import { initiatePayment } from "./services";

// Starts the monthly upgrade and opens Squad in the same tab.
export default function UpgradeButton() {
  const isSignedIn = useAuthStore((state) => state.session !== null);
  const startingCheckout = useRef(false);
  const { mutate, isPending, error } = useMutation({
    // Saves the credentials used to start this checkout before leaving CertVerify.
    mutationFn: async () => {
      const session = useAuthStore.getState().session;
      if (!session || session.expiresAt <= Date.now()) {
        throw new Error("Sign in again to start an upgrade.");
      }

      const checkout = await initiatePayment(
        { amount_naira: 5000, plan: "user_monthly" },
        session.accessToken,
      );

      saveCheckout({
        accessToken: session.accessToken,
        expiresAt: session.expiresAt,
        reference: checkout.transaction_ref,
      });

      return checkout.checkout_url;
    },
    // Hands off payment collection to Squad.
    onSuccess: (checkoutUrl) => window.location.assign(checkoutUrl),
    // Re-enables checkout when initiation fails.
    onSettled: () => {
      startingCheckout.current = false;
    },
    retry: false,
    networkMode: "always",
  });

  // Prevents repeated clicks from creating multiple checkout orders.
  function startUpgrade() {
    if (startingCheckout.current) return;
    startingCheckout.current = true;
    mutate();
  }

  if (!isSignedIn) {
    return <Link href="/login" className="font-semibold text-secondary underline">Sign in to upgrade</Link>;
  }

  return (
    <Button
      type="button"
      label="Upgrade"
      isDisabled={isPending}
      onSelect={startUpgrade}
      error={error?.message}
    />
  );
}
