import Link from "next/link";

export default function HomePage() {
  return (
    <div className="mx-auto mt-12 max-w-lg rounded-lg border border-gray-200 bg-white p-8 text-center shadow-sm">
      <h1 className="text-2xl font-semibold text-gray-900">
        User Authentication System
      </h1>
      <p className="mt-2 text-sm text-gray-600">
        Next.js + NestJS + PostgreSQL with httpOnly JWT cookies and refresh
        token rotation.
      </p>

      <div className="mt-6 flex justify-center gap-3">
        <Link
          href="/login"
          className="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700"
        >
          Sign In
        </Link>
        <Link
          href="/register"
          className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          Create Account
        </Link>
      </div>
    </div>
  );
}
