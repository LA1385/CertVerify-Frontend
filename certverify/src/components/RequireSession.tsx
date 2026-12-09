"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useAuthStore } from "@/features/auth/store";

// Stopgap until the protected route wrapper from the auth work lands.
export default function RequireSession({ children }: { children: ReactNode }) {
  const isSignedIn = useAuthStore((state) => state.session !== null);

  if (!isSignedIn) {
    return (
      <div className="space-y-4 border border-outline-variant bg-surface-container-lowest p-8 text-center">
        <p className="text-sm text-on-surface-variant">Please sign in to continue.</p>
        <Link href="/login" className="text-sm font-bold text-secondary hover:underline">
          Go to login
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}