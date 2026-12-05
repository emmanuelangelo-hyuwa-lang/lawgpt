
import type { Metadata } from "next";
import Link from "next/link";
import { getSummary } from "@/lib/data";
import Navigation from "./navigation";
import "./globals.css";

export const metadata: Metadata = {
  title: "Codebook | Home occupation permit review",
  description: "Review permit applications and inspect the ordinance, tests and rules behind a draft decision.",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { law, model, runId } = await getSummary();
  return <html lang="en"><body>
    <a href="#content" className="skip-link">Skip to content</a>
    <header className="masthead"><div className="shell">
      <Link href="/" className="brand"><span aria-hidden="true">§</span>Codebook</Link>
      <span>{law.city} <span className="mast-separator">/</span> Home occupations</span>
    </div></header>
    <Navigation />
    <main className="shell" id="content">{children}</main>
    <footer><div className="shell"><a href={law.sourceUrl}>{law.title}</a><span>{law.version} · {model} · {runId}</span></div></footer>
  </body></html>;
}
