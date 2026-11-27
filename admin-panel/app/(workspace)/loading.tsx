export default function WorkspaceLoading() {
  return (
    <div className="animate-pulse space-y-5 p-6 lg:p-8" aria-busy="true" aria-label="Loading workspace">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-44 rounded-lg bg-[#E9E9E9]" />
          <div className="h-4 w-72 rounded-md bg-[#EFEFEF]" />
        </div>
        <div className="flex gap-2">
          <div className="h-9 w-28 rounded-xl bg-[#EAEAEA]" />
          <div className="h-9 w-32 rounded-xl bg-[#E2E2E2]" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-24 rounded-2xl border border-[#ECECEC] bg-white p-4">
            <div className="h-3 w-20 rounded bg-[#EFEFEF]" />
            <div className="mt-4 h-6 w-16 rounded bg-[#E6E6E6]" />
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-[#ECECEC] bg-white p-5">
        <div className="h-5 w-40 rounded bg-[#EAEAEA]" />
        <div className="mt-4 space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-11 rounded-xl bg-[#F4F4F4]" />
          ))}
        </div>
      </div>
    </div>
  );
}
