"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const pages = [
  ["/", "Results"], ["/review", "Review a permit"], ["/trace", "Law and code"],
  ["/factory", "Factory & catches"], ["/feedback", "Staff feedback"],
];

export default function Navigation() {
  const pathname = usePathname();
  return <nav aria-label="Main" className="site-nav"><div className="shell">
    {pages.map(([href, label]) => <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}>{label}</Link>)}
  </div></nav>;
}
