type Checkout = {
  accessToken: string;
  expiresAt: number;
  reference: string;
};

const checkoutKey = "certverify:pending-checkout";

// Keeps the checkout credential available across the Squad redirect.
export function saveCheckout(checkout: Checkout) {
  try {
    localStorage.setItem(checkoutKey, JSON.stringify(checkout));
  } catch {
    throw new Error("Could not save checkout in this browser. Please try again.");
  }
}

// Reads the checkout record and discards expired or malformed values.
export function readCheckout(): Checkout | null {
  try {
    const raw = localStorage.getItem(checkoutKey);
    if (raw === null) return null;

    const checkout: unknown = JSON.parse(raw);
    if (
      typeof checkout === "object" &&
      checkout !== null &&
      "accessToken" in checkout &&
      typeof checkout.accessToken === "string" &&
      checkout.accessToken.trim() &&
      "expiresAt" in checkout &&
      typeof checkout.expiresAt === "number" &&
      Number.isFinite(checkout.expiresAt) &&
      checkout.expiresAt > Date.now() &&
      "reference" in checkout &&
      typeof checkout.reference === "string" &&
      checkout.reference.trim()
    ) {
      return {
        accessToken: checkout.accessToken,
        expiresAt: checkout.expiresAt,
        reference: checkout.reference,
      };
    }
  } catch {
    // Verification can resume through sign-in when storage is unavailable.
  }

  try {
    localStorage.removeItem(checkoutKey);
  } catch {
    // Some browsers block access to local storage.
  }
  return null;
}

// Removes a checkout only when it belongs to this payment.
export function clearCheckout(reference: string) {
  if (readCheckout()?.reference === reference) {
    try {
      localStorage.removeItem(checkoutKey);
    } catch {
      // The browser may block storage between reading and removing the record.
    }
  }
}
