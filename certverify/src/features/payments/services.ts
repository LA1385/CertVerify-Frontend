import type {
  InitiatePaymentRequest,
  InitiatePaymentResponse,
  VerifyPaymentResponse,
} from "@/types/payment";

export class PaymentApiError extends Error {
  // Keeps the HTTP status available for sign-in and retry decisions.
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = "PaymentApiError";
  }
}

// Shares Bearer authentication and error handling across payment calls.
async function requestPayment(
  path: "/pay/initiate" | `/pay/verify/${string}`,
  accessToken: string,
  options: RequestInit,
): Promise<unknown> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, "");

  if (!apiUrl) {
    throw new Error("NEXT_PUBLIC_API_URL is missing.");
  }

  const headers = new Headers(options.headers);
  headers.set("Authorization", `Bearer ${accessToken}`);

  let response: Response;
  try {
    response = await fetch(`${apiUrl}/payment${path}`, { ...options, headers });
  } catch {
    throw new Error("Could not reach the payment service. Please try again.");
  }

  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = typeof body === "object" && body !== null && "detail" in body
      ? body.detail
      : undefined;
    const message = typeof detail === "string" && detail.trim()
      ? detail
      : "Payment request failed. Please try again.";

    throw new PaymentApiError(message, response.status);
  }

  return body;
}

// Creates a Squad checkout for the signed-in user.
export async function initiatePayment(
  payload: InitiatePaymentRequest,
  accessToken: string,
): Promise<InitiatePaymentResponse> {
  const body = await requestPayment("/pay/initiate", accessToken, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (
    typeof body !== "object" ||
    body === null ||
    !("checkout_url" in body) ||
    typeof body.checkout_url !== "string" ||
    !/^https?:\/\//i.test(body.checkout_url) ||
    !URL.canParse(body.checkout_url) ||
    !("transaction_ref" in body) ||
    typeof body.transaction_ref !== "string" ||
    !body.transaction_ref.trim()
  ) {
    throw new Error("The payment service did not return a valid checkout.");
  }

  return { checkout_url: body.checkout_url, transaction_ref: body.transaction_ref };
}

// Checks the latest outcome for the requested transaction.
export async function verifyPayment(
  reference: string,
  accessToken: string,
): Promise<VerifyPaymentResponse> {
  const body = await requestPayment(`/pay/verify/${encodeURIComponent(reference)}`, accessToken, {
    method: "GET",
    cache: "no-store",
  });

  if (
    typeof body !== "object" ||
    body === null ||
    !("paid" in body) ||
    typeof body.paid !== "boolean" ||
    !("status" in body) ||
    typeof body.status !== "string" ||
    !body.status.trim() ||
    !("transaction_ref" in body) ||
    body.transaction_ref !== reference
  ) {
    throw new Error("The payment service did not return a valid status for this transaction.");
  }

  const amount = "amount" in body ? body.amount : undefined;
  const email = "email" in body ? body.email : undefined;
  const message = "message" in body ? body.message : undefined;

  return {
    paid: body.paid,
    status: body.status,
    transaction_ref: reference,
    amount: typeof amount === "number" || amount === null ? amount : undefined,
    email: typeof email === "string" || email === null ? email : undefined,
    message: typeof message === "string" || message === null ? message : undefined,
  };
}
