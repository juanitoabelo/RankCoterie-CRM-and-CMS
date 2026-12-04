"use client";

import Image from "next/image";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

type NavItem = {
  href: string;
  label: string;
  soon?: boolean;
};

type NavGroup = {
  title: string;
  items: NavItem[];
};

function isActive(href: string, pathname: string): boolean {
  const path = href.split("?")[0];
  if (path === "/admin") return pathname === "/admin" || pathname === "/admin/";
  return pathname === path || pathname.startsWith(path + "/");
}

function initials(name: string): string {
  const words = name.trim().split(/[\s@.]+/).filter(Boolean);
  return words.slice(0, 2).map((word) => word[0]).join("").toUpperCase() || "RC";
}

export default function AdminSidebar({
  groups,
  userName,
  userEmail,
  isSuperAdmin,
  subscriberOnly,
  logoutAction,
}: {
  groups: NavGroup[];
  userName: string;
  userEmail: string;
  isSuperAdmin: boolean;
  subscriberOnly: boolean;
  logoutAction: () => Promise<void>;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [groupPreferences, setGroupPreferences] = useState<Record<string, boolean>>({});
  const isAdminPage = pathname === "/admin" || pathname === "/admin/";
  const myListingActive = pathname === "/admin/my-listing" || pathname.startsWith("/admin/my-listing/");
  const displayName = userName || userEmail;

  function toggleGroup(title: string, expanded: boolean) {
    setGroupPreferences((current) => ({ ...current, [title]: !expanded }));
  }

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-30 flex h-16 items-center justify-between border-b border-[#E2E8F0] bg-white/95 pl-[4.25rem] pr-4 backdrop-blur md:left-60 md:pl-6 md:pr-8">
        <p className="text-sm font-semibold text-[#0A192F]">Admin workspace</p>
        <details className="group relative">
          <summary aria-label={`Account menu for ${displayName}`} className="flex cursor-pointer list-none items-center gap-2 rounded-xl px-2 py-1.5 outline-none transition hover:bg-[#F8FAFC] focus-visible:ring-2 focus-visible:ring-[#0090FF] [&::-webkit-details-marker]:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FFF1DE] text-sm font-bold text-[#0A192F]">
              {initials(displayName)}
            </span>
            <span className="hidden text-left sm:block">
              <span className="block max-w-40 truncate text-sm font-semibold text-[#0A192F]">{displayName}</span>
              <span className="block text-xs text-[#64748B]">{isSuperAdmin ? "Super Admin" : "Team account"}</span>
            </span>
            <svg className="h-4 w-4 text-[#64748B] transition group-open:rotate-180" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.09 1.03l-4.25 4.5a.75.75 0 01-1.09 0l-4.25-4.5a.75.75 0 01.02-1.05z" clipRule="evenodd" />
            </svg>
          </summary>
          <div className="absolute right-0 top-full z-50 mt-2 w-72 rounded-2xl border border-[#E2E8F0] bg-white p-3 shadow-xl shadow-[#0A192F]/10">
            <div className="flex items-center gap-3 rounded-xl bg-[#F8FAFC] p-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FFF1DE] text-sm font-bold text-[#0A192F]">
                {initials(displayName)}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-[#0A192F]">{displayName}</span>
                <span className="block truncate text-xs text-[#64748B]">{userEmail}</span>
                {isSuperAdmin ? <span className="mt-1 inline-block rounded-full bg-[#E6FAF5] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#087E66]">Super Admin</span> : null}
              </span>
            </div>
            <form action={logoutAction} className="mt-2 border-t border-[#E2E8F0] pt-2">
              <button type="submit" className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-[#B42318] transition hover:bg-[#FEF3F2]">
                <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path fillRule="evenodd" d="M3 4.75A1.75 1.75 0 014.75 3h5.5A1.75 1.75 0 0112 4.75V6a.75.75 0 01-1.5 0V4.75a.25.25 0 00-.25-.25h-5.5a.25.25 0 00-.25.25v10.5c0 .138.112.25.25.25h5.5a.25.25 0 00.25-.25V14a.75.75 0 011.5 0v1.25A1.75 1.75 0 0110.25 17h-5.5A1.75 1.75 0 013 15.25V4.75zm10.22 1.72a.75.75 0 011.06 0l3 3a.75.75 0 010 1.06l-3 3a.75.75 0 11-1.06-1.06l1.72-1.72H8.75a.75.75 0 010-1.5h9.19l-1.72-1.72a.75.75 0 010-1.06z" clipRule="evenodd" />
                </svg>
                Sign out
              </button>
            </form>
          </div>
        </details>
      </header>

      <button
        type="button"
        aria-label={mobileOpen ? "Close admin navigation" : "Open admin navigation"}
        aria-expanded={mobileOpen}
        onClick={() => setMobileOpen((value) => !value)}
        className="fixed left-3 top-3 z-50 rounded-lg border border-[#E2E8F0] bg-white p-2 text-[#0A192F] shadow-sm md:hidden"
      >
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          {mobileOpen ? (
            <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
          ) : (
            <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
          )}
        </svg>
      </button>

      {mobileOpen ? (
        <button
          type="button"
          aria-label="Close admin navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-30 bg-[#0A192F]/40 md:hidden"
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 max-w-[85vw] flex-col overflow-y-auto border-r border-[#E2E8F0] bg-white transition-transform duration-200 md:w-60 md:translate-x-0 ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <Link href="/admin" onClick={() => setMobileOpen(false)} aria-label="Rank Coterie admin home" className="flex h-20 shrink-0 items-center border-b border-[#122541] bg-[#0A192F] px-4">
          <Image
            src="/rank-coterie-logo.jpg"
            alt="Rank Coterie — CMS, CRM, lead management and traffic"
            width={1120}
            height={400}
            priority
            className="h-auto w-full"
          />
        </Link>

        <nav className="flex-1 px-3 py-5">
          <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-[#94A3B8]">Main menu</p>
          <ul className="space-y-1">
            {subscriberOnly ? (
              <li>
                <Link
                  href="/admin/my-listing"
                  onClick={() => setMobileOpen(false)}
                  aria-current={myListingActive ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${myListingActive ? "bg-[#EAF5FF] text-[#0A192F]" : "text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0A192F]"}`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${myListingActive ? "bg-[#FF8A00]" : "bg-[#CBD5E1]"}`} />
                  My Listing
                </Link>
              </li>
            ) : (
              <li>
                <Link
                  href="/admin"
                  onClick={() => setMobileOpen(false)}
                  aria-current={isAdminPage ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${isAdminPage ? "bg-[#EAF5FF] text-[#0A192F]" : "text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0A192F]"}`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${isAdminPage ? "bg-[#FF8A00]" : "bg-[#CBD5E1]"}`} />
                  Dashboard
                </Link>
              </li>
            )}
          </ul>

          {groups.length > 0 ? (
            <p className="mb-2 mt-7 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-[#94A3B8]">Manage</p>
          ) : null}
          <div className="space-y-1">
            {groups.map((group, index) => {
              const activeHref = group.items
                .filter((item) => isActive(item.href, pathname))
                .map((item) => item.href.split("?")[0])
                .sort((a, b) => b.length - a.length)[0];
              const expanded = groupPreferences[group.title] ?? Boolean(activeHref);
              const groupId = `admin-nav-group-${index}`;

              return (
                <section key={group.title}>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={groupId}
                    onClick={() => toggleGroup(group.title, expanded)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition-colors ${activeHref ? "text-[#0A192F]" : "text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0A192F]"}`}
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${activeHref ? "bg-[#FF8A00]" : "bg-[#CBD5E1]"}`} />
                      <span className="truncate">{group.title}</span>
                      <span className="rounded-full bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-medium text-[#64748B]">{group.items.length}</span>
                    </span>
                    <svg className={`h-4 w-4 shrink-0 text-[#94A3B8] transition-transform ${expanded ? "rotate-180" : ""}`} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.09 1.03l-4.25 4.5a.75.75 0 01-1.09 0l-4.25-4.5a.75.75 0 01.02-1.05z" clipRule="evenodd" />
                    </svg>
                  </button>
                  <ul id={groupId} hidden={!expanded} className="mt-1 space-y-0.5 border-l border-[#E2E8F0] ml-[1.4rem] pl-2">
                    {group.items.map((item) => {
                      const active = item.href.split("?")[0] === activeHref;
                      return (
                        <li key={item.label}>
                          {item.soon ? (
                            <span className="flex cursor-not-allowed items-center justify-between rounded-lg px-3 py-2 text-xs text-[#94A3B8]">
                              {item.label}
                              <span className="text-[9px] font-semibold uppercase">Soon</span>
                            </span>
                          ) : (
                            <Link
                              href={item.href}
                              onClick={() => setMobileOpen(false)}
                              aria-current={active ? "page" : undefined}
                              className={`block rounded-lg px-3 py-2 text-xs leading-5 transition-colors ${active ? "bg-[#FFF4E5] font-semibold text-[#0A192F]" : "text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#0A192F]"}`}
                            >
                              {item.label}
                            </Link>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>
        </nav>

        <div className="border-t border-[#E2E8F0] px-5 py-4">
          <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-[#94A3B8]">CMS / CRM workspace</p>
          <p className="mt-1 text-xs font-medium text-[#64748B]">Rank Coterie</p>
        </div>
      </aside>
    </>
  );
}
