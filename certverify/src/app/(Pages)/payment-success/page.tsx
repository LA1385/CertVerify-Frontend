import PaymentStatusCard from "@/features/payments/PaymentStatusCard";

// Passes the reference from Squad to the payment status card.
export default async function PaymentSuccessPage({
  searchParams,
}: { searchParams: Promise<{ reference?: string | string[] }> }) {
  const { reference } = await searchParams;

  return (
    <main className="px-5 py-12">
      <PaymentStatusCard reference={typeof reference === "string" && reference.trim() ? reference : null} />
    </main>
  );
}
