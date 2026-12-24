import { Bar, HeaderShell } from "@/components/HeaderShell";

export default function Loading() {
  return (
    <>
      <HeaderShell />
      <main className="mx-auto max-w-[1120px] px-5 pb-24 pt-12 sm:px-8" aria-busy="true" aria-label="Loading applications">
        <div className="flex items-end justify-between gap-4">
          <div className="space-y-3">
            <Bar className="h-3 w-20" />
            <Bar className="h-11 w-72 max-w-full" />
          </div>
          <Bar className="h-11 w-28 rounded-full" />
        </div>
        <Bar className="mt-8 h-24 w-full rounded-2xl" />
        <div className="mt-8 space-y-3">{Array.from({ length: 5 }, (_, i) => <Bar key={i} className="h-16 w-full rounded-xl" />)}</div>
      </main>
    </>
  );
}
