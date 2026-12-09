import Providers from "@/app/providers";
import RequireSession from "@/components/RequireSession";
import ReportView from "@/features/report/ReportView";

type ReportPageProps = {
  params: Promise<{ ref: string }>;
};

export default async function ReportPage({ params }: ReportPageProps) {
  const { ref } = await params;

  return (
    <main className="mx-auto w-full max-w-3xl px-margin-mobile py-10">
      <Providers>
        <RequireSession>
          <ReportView transactionRef={ref} />
        </RequireSession>
      </Providers>
    </main>
  );
}