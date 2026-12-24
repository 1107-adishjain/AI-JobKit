import { Bar, HeaderShell } from "@/components/HeaderShell";

// Shown the moment a kit is clicked, while the page loads on the server.
export default function Loading() {
  return (
    <>
      <HeaderShell />
      <main className="mx-auto max-w-5xl px-4 pb-24 pt-8 sm:px-6 sm:pt-10" aria-busy="true" aria-label="Loading kit">
        <div className="mb-4 flex items-center justify-between">
          <Bar className="h-9 w-40 rounded-full" />
          <Bar className="h-8 w-48 rounded-full" />
        </div>
        <div className="flex flex-col gap-6 border-b border-border pb-8 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-3">
            <Bar className="h-3 w-24" />
            <Bar className="h-10 w-80 max-w-full" />
            <Bar className="h-5 w-40" />
          </div>
          <Bar className="h-14 w-60" />
        </div>
        <div className="mt-6 flex flex-wrap gap-2">
          {["w-16", "w-20", "w-14", "w-24", "w-[4.5rem]", "w-16"].map((w, i) => <Bar key={i} className={`h-7 ${w}`} />)}
        </div>
        <Bar className="mt-8 h-36 w-full rounded-2xl" />
        <div className="mt-10 grid gap-6 lg:grid-cols-[200px_1fr] lg:gap-10">
          <div className="space-y-2">{Array.from({ length: 7 }, (_, i) => <Bar key={i} className="h-8 w-full" />)}</div>
          <Bar className="h-80 w-full rounded-2xl" />
        </div>
      </main>
    </>
  );
}
