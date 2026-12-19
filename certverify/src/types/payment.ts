export type InitiatePaymentRequest = {
  amount_naira: number;
  email?: string | null;
  plan: "user_monthly";
};

export type InitiatePaymentResponse = {
  checkout_url: string;
  transaction_ref: string;
};

export type VerifyPaymentResponse = {
  paid: boolean;
  status: string;
  amount?: number | null;
  email?: string | null;
  transaction_ref: string;
  message?: string | null;
};
