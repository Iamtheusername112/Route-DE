"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardPen, FileText, ListChecks } from "lucide-react";

const tabs = [
  { href: "/exam-studio", label: "Studio", icon: ClipboardPen },
  { href: "/cv-builder", label: "Documents", icon: FileText },
  { href: "/visa-tracker", label: "Visa", icon: ListChecks },
];

export function MobileTabBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Workspace"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid h-16 grid-cols-3">
        {tabs.map((tab) => {
          const active = pathname === tab.href;
          const Icon = tab.icon;
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={
                  active
                    ? "flex h-full flex-col items-center justify-center gap-1 text-xs font-medium text-[#0F5132]"
                    : "flex h-full flex-col items-center justify-center gap-1 text-xs font-medium text-stone-700"
                }
              >
                <Icon aria-hidden className="size-5" />
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
