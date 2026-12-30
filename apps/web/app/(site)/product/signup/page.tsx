import Link from "next/link";
import type { Metadata } from "next";
import ProductVendorSignupForm from "./SignupForm";

export const metadata: Metadata = { title: "Create Product Vendor Account | Rank Coterie" };

const ERRORS: Record<string, string> = {
  email_required: "Email is required.",
  username_required: "Username is required.",
  password_too_short: "Password must be at least 8 characters.",
  password_mismatch: "Passwords do not match.",
  email_exists: "An account with this email already exists. Sign in instead.",
  username_taken: "That username is already taken.",
};

export default async function ProductVendorSignupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const message = error ? ERRORS[error] ?? error : null;
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-sm flex-col justify-center py-16 px-4">
      <div className="rounded-2xl border border-zinc-200 bg-white p-8 shadow-lg">
        <h1 className="text-2xl font-semibold text-zinc-900">Create vendor account</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Register to manage your products. An administrator must assign products
          to your account before you can sign in to the vendor portal.
        </p>
        {message && (
          <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {message}
          </p>
        )}
        <ProductVendorSignupForm />
        <div className="mt-8 border-t border-zinc-100 pt-4 text-sm text-zinc-500">
          Already have an account?{" "}
          <Link href="/product/login" className="font-medium text-zinc-700 underline">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}