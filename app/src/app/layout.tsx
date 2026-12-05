import type { Metadata } from "next";
import Link from "next/link";
import { getSummary } from "@/lib/data";
import "./globals.css";

export const metadata: Metadata = { title: "Codebook · Law in, audited software out", description: "A software factory that turns city law into traceable, tested permit-review software." };

const NAV = [
  ["/", "Results"],
  ["/trace", "Law → Code"],
  ["/factory", "Factory & catches"],
  ["/feedback", "Staff feedback"],
] as const;

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const summary = await getSummary();
  return <html lang="en"><body className="antialiased">
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4">
        <Link href="/" className="flex items-center gap-2.5 text-lg font-semibold tracking-tight text-stone-900">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-sm font-bold text-white">§</span>Codebook
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1 text-sm font-medium">
          {NAV.map(([href, label]) => <Link key={href} href={href} className="rounded-md px-3 py-2 text-stone-600 hover:bg-stone-100 hover:text-stone-900">{label}</Link>)}
          <Link href="/review" className="ml-2 rounded-md bg-teal-700 px-3.5 py-2 text-white hover:bg-teal-800">Review a permit</Link>
        </nav>
      </div>
    </header>
    <main className="mx-auto max-w-6xl px-6 py-10">{children}</main>
    <footer className="mx-auto max-w-6xl border-t border-stone-200 px-6 py-6 text-sm text-stone-500">
      {summary.law.title} · {summary.law.city} · model {summary.model} · run {summary.runId}
    </footer>
  </body></html>;
}
