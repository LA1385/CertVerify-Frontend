import Providers from "@/app/providers";
import { ApiKeysPanel } from "@/features/b2b";

// Provides a landing page for successful sign-ins.
export default function DashboardPage() {
  return (
    <main className="space-y-5 p-5">
      <h1 className="font-display text-2xl font-bold text-primary">Dashboard</h1>
      <Providers>
        <ApiKeysPanel />
      </Providers>
    </main>
  );
}
