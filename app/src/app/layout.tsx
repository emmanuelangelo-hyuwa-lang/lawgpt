import type { Metadata } from "next";
import Link from "next/link";
import { getSummary } from "@/lib/data";
import "./globals.css";

export const metadata: Metadata = { title: "Codebook | Verified permit software", description: "From city law to traceable permit review software." };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const summary = await getSummary();
  return <html lang="en"><body>
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-4 px-6 py-5 lg:px-10">
        <Link href="/" className="flex items-center gap-3 text-2xl font-black tracking-tight text-slate-900"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-lg text-white">C</span>Codebook</Link>
        <nav aria-label="Main navigation" className="flex gap-2 text-sm font-semibold">
          <Link className="rounded-lg px-4 py-2 hover:bg-teal-50 hover:text-teal-800" href="/">Factory</Link>
          <Link className="rounded-lg px-4 py-2 hover:bg-teal-50 hover:text-teal-800" href="/trace">Trace law → code</Link>
          <Link className="rounded-lg bg-teal-700 px-4 py-2 text-white hover:bg-teal-800" href="/review">Review a permit</Link>
        </nav>
      </div>
    </header>
    <main className="mx-auto max-w-[1500px] px-6 py-8 lg:px-10">{children}</main>
    <footer className="mx-auto max-w-[1500px] border-t border-slate-200 px-6 py-6 text-sm text-slate-500 lg:px-10">Codebook · {summary.law.city} · {summary.law.version} · Run {summary.runId}</footer>
  </body></html>;
}
