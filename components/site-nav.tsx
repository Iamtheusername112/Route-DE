"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { LogoutButton } from "@/components/logout-button";

const workspaceLinks = [
  { href: "/dashboard", label: "Overview" },
  { href: "/exam-studio", label: "Exam studio" },
  { href: "/cv-builder", label: "CV builder" },
  { href: "/visa-tracker", label: "Visa tracker" },
  { href: "/billing", label: "Billing" },
];

const siteLinks = [
  { href: "/#diagnostic", label: "Diagnostic" },
  { href: "/pricing", label: "Pricing" },
];

export function SiteNav({ fullName }: { fullName: string | null }) {
  const pathname = usePathname();
  const menuId = useId();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    const media = window.matchMedia("(min-width: 768px)");
    function onWide() {
      if (media.matches) setOpen(false);
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    media.addEventListener("change", onWide);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
      media.removeEventListener("change", onWide);
    };
  }, [open]);

  return (
    <>
      <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
        {siteLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="rounded-lg px-3 py-2 text-sm font-medium text-stone-800 hover:text-[#0F5132]"
          >
            {link.label}
          </Link>
        ))}
        {fullName ? (
          <>
            <Link
              href="/dashboard"
              className="rounded-lg px-3 py-2 text-sm font-medium text-stone-800 hover:text-[#0F5132]"
            >
              Dashboard
            </Link>
            <span className="max-w-40 truncate px-2 text-sm text-stone-700" title={fullName}>
              {fullName}
            </span>
            <LogoutButton />
          </>
        ) : (
          <>
            <Link
              href="/login"
              className="rounded-lg px-3 py-2 text-sm font-medium text-stone-800 hover:text-[#0F5132]"
            >
              Log in
            </Link>
            <Link
              href="/register"
              className="inline-flex h-11 items-center rounded-lg bg-[#0F5132] px-4 text-sm font-medium text-white hover:bg-[#0c4128]"
            >
              Create account
            </Link>
          </>
        )}
      </nav>

      <div className="md:hidden">
        <button
          type="button"
          className="inline-flex size-11 items-center justify-center rounded-lg text-[#0F5132] hover:bg-[#FAFAF9]"
          aria-expanded={open}
          aria-controls={menuId}
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((current) => !current)}
        >
          {open ? <X aria-hidden className="size-6" /> : <Menu aria-hidden className="size-6" />}
        </button>

        {open ? (
          <>
          <div className="fixed inset-0 top-16 z-30 bg-stone-950/40" onClick={() => setOpen(false)} />
          <nav
            id={menuId}
            aria-label="Primary"
            className="absolute inset-x-0 top-full z-40 max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-border bg-white px-4 py-3 shadow-lg"
          >
            <ul className="flex flex-col gap-1">
              {siteLinks.map((link) => (
                <li key={link.href}>
                  <MenuLink href={link.href} active={pathname === link.href} onNavigate={() => setOpen(false)}>
                    {link.label}
                  </MenuLink>
                </li>
              ))}
            </ul>

            {fullName ? (
              <>
                <p className="mt-4 px-3 text-xs font-semibold tracking-wide text-stone-600 uppercase">Workspace</p>
                <ul className="mt-1 flex flex-col gap-1">
                  {workspaceLinks.map((link) => (
                    <li key={link.href}>
                      <MenuLink
                        href={link.href}
                        active={pathname === link.href}
                        onNavigate={() => setOpen(false)}
                      >
                        {link.label}
                      </MenuLink>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 border-t border-border pt-4">
                  <p className="px-3 text-sm text-stone-700">{fullName}</p>
                  <LogoutButton className="mt-3 w-full" />
                </div>
              </>
            ) : (
              <div className="mt-3 flex flex-col gap-2 border-t border-border pt-3">
                <MenuLink href="/login" active={pathname === "/login"} onNavigate={() => setOpen(false)}>
                  Log in
                </MenuLink>
                <Link
                  href="/register"
                  onClick={() => setOpen(false)}
                  className="inline-flex h-11 items-center justify-center rounded-lg bg-[#0F5132] px-4 text-sm font-medium text-white hover:bg-[#0c4128]"
                >
                  Create account
                </Link>
              </div>
            )}
          </nav>
          </>
        ) : null}
      </div>
    </>
  );
}

function MenuLink({
  href,
  active,
  onNavigate,
  children,
}: {
  href: string;
  active: boolean;
  onNavigate: () => void;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      onClick={onNavigate}
      className={
        active
          ? "flex h-11 items-center rounded-lg bg-[#0F5132] px-3 text-sm font-medium text-white"
          : "flex h-11 items-center rounded-lg px-3 text-sm font-medium text-stone-800 hover:bg-[#FAFAF9]"
      }
    >
      {children}
    </Link>
  );
}
