/**
 * Admin Dashboard Page
 * 
 * Uses the Dashboard module for stats.
 */
import Link from "next/link";
import { redirect } from "next/navigation";
import { getDashboardStats } from "@/modules/dashboard";
import { requireUser, isSubscriberOnly } from "@/modules/auth";

export const revalidate = 0;

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ forbidden?: string }>;
}) {
  const user = await requireUser();
  if (isSubscriberOnly(user)) redirect("/admin/my-listing");
  const { forbidden } = await searchParams;

  let stats;
  try {
    stats = await getDashboardStats();
  } catch (error) {
    console.error("Failed to fetch dashboard stats:", error);
    stats = {
      pendingListings: 0,
      liveListings: 0,
      activeExclusions: 0,
      contentTemplates: 0,
    };
  }

  const cards = [
    { label: "Listings pending review", value: stats.pendingListings, href: "/admin/listings?status=PENDING_REVIEW", accent: "#FF8A00", detail: "Review queue" },
    { label: "Live listings", value: stats.liveListings, href: "/admin/listings?status=LIVE", accent: "#00D2A0", detail: "Published directory" },
    { label: "Active exclusions", value: stats.activeExclusions, href: "/admin/exclusions", accent: "#0090FF", detail: "Directory controls" },
    { label: "Content templates", value: stats.contentTemplates, href: "/admin/content", accent: "#0A192F", detail: "Content library" },
  ];

  return (
    <div className="mx-auto max-w-screen-2xl">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF8A00]">Overview</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#0A192F]">Dashboard</h1>
          <p className="mt-2 text-sm text-[#64748B]">Your directory and growth workspace at a glance.</p>
        </div>
        <p className="text-xs font-medium text-[#64748B]">CMS / CRM workspace</p>
      </div>
      {forbidden ? (
        <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          You do not have permission to access that page. Ask a Super Admin to
          grant access under System Tools → Tools Permission.
        </div>
      ) : null}
      <section aria-label="Workspace statistics" className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <Link
            key={c.label}
            href={c.href}
            className="group relative overflow-hidden rounded-2xl border border-[#E2E8F0] border-t-[3px] bg-white p-5 shadow-sm shadow-[#0A192F]/[0.025] transition hover:-translate-y-0.5 hover:border-[#CBD5E1] hover:shadow-lg hover:shadow-[#0A192F]/[0.06]"
            style={{ borderTopColor: c.accent }}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-[#64748B]">{c.label}</p>
                <p className="mt-3 text-4xl font-semibold tracking-tight text-[#0A192F]">{c.value}</p>
              </div>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F8FAFC] text-[#0A192F]" aria-hidden="true">
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 19V5m0 14h16M8 15v-4m4 4V7m4 8v-6m4 6V9" />
                </svg>
              </span>
            </div>
            <div className="mt-5 flex items-center justify-between border-t border-[#F1F5F9] pt-3">
              <span className="text-xs font-medium text-[#64748B]">{c.detail}</span>
              <svg className="h-4 w-4 text-[#94A3B8] transition group-hover:translate-x-0.5 group-hover:text-[#0A192F]" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path fillRule="evenodd" d="M3.5 10a.75.75 0 01.75-.75h9.69L10.72 6.03a.75.75 0 111.06-1.06l4.5 4.5a.75.75 0 010 1.06l-4.5 4.5a.75.75 0 11-1.06-1.06l3.22-3.22H4.25A.75.75 0 013.5 10z" clipRule="evenodd" />
              </svg>
            </div>
          </Link>
        ))}
      </section>
    </div>
  );
}