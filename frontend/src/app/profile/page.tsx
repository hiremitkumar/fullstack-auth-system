"use client";

import { AuthGuard } from "@/components/auth-guard";
import { useAuthStore } from "@/store/auth-store";

export default function ProfilePage() {
  const user = useAuthStore((s) => s.user);

  const formattedDate = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "-";

  return (
    <AuthGuard>
      <div className="max-w-lg rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-semibold text-gray-900">User Profile</h1>
        <p className="mt-1 text-sm text-gray-600">
          Your account details from the server.
        </p>

        <dl className="mt-6 divide-y divide-gray-100 text-sm">
          <div className="flex justify-between py-3">
            <dt className="text-gray-500">Name</dt>
            <dd className="font-medium text-gray-900">{user?.name}</dd>
          </div>
          <div className="flex justify-between py-3">
            <dt className="text-gray-500">Email</dt>
            <dd className="font-medium text-gray-900">{user?.email}</dd>
          </div>
          <div className="flex justify-between py-3">
            <dt className="text-gray-500">Member Since</dt>
            <dd className="font-medium text-gray-900">{formattedDate}</dd>
          </div>
        </dl>
      </div>
    </AuthGuard>
  );
}
