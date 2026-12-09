"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/dashboard", label: "Overview" },
  { href: "/exam-studio", label: "Exam studio" },
  { href: "/cv-builder", label: "CV builder" },
  { href: "/visa-tracker", label: "Visa tracker" },
  { href: "/billing", label: "Billing" },
  { href: "/account", label: "Account" },
];

export function DashboardNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Workspace" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
      {links.map((link) => {
        const active = pathname === link.href;
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={
              active
                ? "inline-flex h-11 shrink-0 items-center rounded-lg bg-[#0F5132] px-4 text-sm font-medium text-white"
                : "inline-flex h-11 shrink-0 items-center rounded-lg px-4 text-sm font-medium text-stone-800 hover:bg-white"
            }
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
