import UpgradeButton from "@/features/payments/UpgradeButton";

// Gives signed-in users a place to start an upgrade.
export default function DashboardPage() {
  return (
    <main className="space-y-4 p-5">
      <h1>Dashboard</h1>
      <div className="max-w-xs">
        <UpgradeButton />
      </div>
    </main>
  );
}
