"use client";

import Link from "next/link";
import { AuthGuard } from "@/components/auth-guard";
import { useAuthStore } from "@/store/auth-store";

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);

  return (
    <AuthGuard>
      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-semibold text-gray-900">Dashboard</h1>
        <p className="mt-2 text-sm text-gray-600">
          Welcome back, <span className="font-medium text-gray-900">{user?.name}</span>.
          You are viewing a protected route.
        </p>

        <div className="mt-6 flex gap-3">
          <Link
            href="/profile"
            className="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700"
          >
            View Profile
          </Link>
        </div>
      </div>
    </AuthGuard>
  );
}
