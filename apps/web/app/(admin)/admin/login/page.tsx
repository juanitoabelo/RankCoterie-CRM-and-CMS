import { LoginForm } from "./LoginForm";
import Image from "next/image";
import { loginErrorMessage } from "@/lib/auth/login-messages";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <div className="grid min-h-screen md:grid-cols-2">
      <section className="relative flex min-h-64 flex-col justify-between overflow-hidden bg-[#0A192F] px-7 py-8 text-white sm:px-12 sm:py-10 md:min-h-screen md:px-14 md:py-12">
        <div aria-hidden className="pointer-events-none absolute -right-36 -top-40 h-[28rem] w-[28rem] rounded-full border border-[#0090FF]/15" />
        <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full border border-[#00D2A0]/15" />
        <div className="relative z-10 flex min-h-56 flex-1 flex-col justify-center md:min-h-0">
          <Image
            src="/rank-coterie-logo.jpg"
            alt="Rank Coterie — CMS, CRM, lead management and traffic"
            width={1120}
            height={400}
            priority
            className="mb-9 h-auto w-full max-w-[500px]"
          />
          <h1 style={{ color: "#FFFFFF" }} className="max-w-lg text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
            Your work, connected.
          </h1>
          <p className="mt-4 max-w-md text-sm leading-6 text-[#CBD5E1] sm:text-base">
            Manage content, customer relationships, and growth from one secure workspace.
          </p>
        </div>
        <p className="relative z-10 mt-8 text-xs font-medium uppercase tracking-[0.14em] text-[#94A3B8]">
          CMS / CRM · Lead management &amp; traffic
        </p>
      </section>

      <section className="flex min-h-[65vh] items-center justify-center bg-[#F8FAFC] px-5 py-12 md:min-h-screen md:px-10">
        <div className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-[0_24px_70px_-38px_rgba(10,25,47,0.28)] sm:p-9">
          <div className="mb-8">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF8A00]">Admin portal</p>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-[#0A192F] sm:text-3xl">Welcome back</h2>
            <p className="mt-2 text-sm leading-6 text-[#64748B]">
              Sign in with your email or username to continue to your workspace.
            </p>
          </div>
          <LoginForm error={loginErrorMessage(error)} />
          <p className="mt-6 border-t border-[#E2E8F0] pt-5 text-center text-xs leading-5 text-[#64748B]">
            Authorized team members only. If you need access, contact your system administrator.
          </p>
        </div>
      </section>
    </div>
  );
}
