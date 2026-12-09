import Providers from "@/app/providers";
import RequireSession from "@/components/RequireSession";
import ScanProgress from "@/features/scan/ScanProgress";

type ScanPageProps = {
  params: Promise<{ taskId: string }>;
};

export default async function ScanPage({ params }: ScanPageProps) {
  const { taskId } = await params;

  return (
    <main className="mx-auto w-full max-w-2xl px-margin-mobile py-10">
      <Providers>
        <RequireSession>
          <ScanProgress taskId={taskId} />
        </RequireSession>
      </Providers>
    </main>
  );
}