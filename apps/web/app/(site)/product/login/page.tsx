import Link from "next/link";
import LoginCard from "@/components/auth/LoginCard";
import { productLogin } from "./actions";
import type { Metadata } from "next";
import { loginErrorMessage } from "@/lib/auth/login-messages";

export const metadata: Metadata = { title: "Product Vendor Login | Rank Coterie" };

export default async function ProductLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <LoginCard
      title="Product Vendor Login"
      subtitle="Manage your vendor products."
      action={productLogin}
      serverError={loginErrorMessage(error)}
      help={
        <>
          Company owner?{" "}
          <Link href="/company/login" className="font-medium text-zinc-700 underline">
            Company login
          </Link>
          <br />
          Directory owner?{" "}
          <Link href="/listing/login" className="font-medium text-zinc-700 underline">
            Listing login
          </Link>
          <br />
          No account yet?{" "}
          <Link href="/product/signup" className="font-medium text-zinc-700 underline">
            Create account
          </Link>
        </>
      }
    />
  );
}