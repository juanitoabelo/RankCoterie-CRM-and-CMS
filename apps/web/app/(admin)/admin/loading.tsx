/** Instant loading skeleton for admin routes — shows while the server renders. */
export default function AdminLoading() {
  return (
    <div className="mx-auto max-w-screen-2xl animate-pulse" aria-busy="true" aria-label="Loading">
      <div className="h-4 w-24 rounded bg-[#E2E8F0]" />
      <div className="mt-3 h-8 w-56 rounded bg-[#E2E8F0]" />
      <div className="mt-2 h-4 w-72 rounded bg-[#F1F5F9]" />
      <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-36 rounded-2xl border border-[#E2E8F0] bg-white" />
        ))}
      </div>
    </div>
  );
}
