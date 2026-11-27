export default function StorefrontLoading() {
  return (
    <div className="container-x animate-pulse py-24" aria-busy="true" aria-label="Loading page">
      <div className="h-8 w-56 rounded-xl bg-navy-800/10" />
      <div className="mt-4 h-4 w-96 max-w-full rounded-lg bg-navy-800/10" />
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="overflow-hidden rounded-bento border border-navy-800/10 bg-white">
            <div className="aspect-[4/3] bg-navy-800/10" />
            <div className="space-y-3 p-5">
              <div className="h-5 w-2/3 rounded bg-navy-800/10" />
              <div className="h-4 w-full rounded bg-navy-800/10" />
              <div className="h-9 w-28 rounded-full bg-navy-800/10" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
