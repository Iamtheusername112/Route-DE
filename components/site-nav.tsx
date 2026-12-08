"use client";

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { cn } from "cn";
import { LogoutButton } from "@/components/logout-button";

const CLOSE_MS = 300;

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
  const [present, setPresent] = useState(false);
  const [shown, setShown] = useState(false);
  const timer = useRef<number | null>(null);
  const skipPath = useRef(true);

  const closeMenu = useCallback(() => {
    setShown(false);
    if (timer.current) window.clearTimeout(timer.current);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    timer.current = window.setTimeout(() => {
      setPresent(false);
      timer.current = null;
    }, reduce ? 0 : CLOSE_MS);
  }, []);

  const openMenu = useCallback(() => {
    if (timer.current) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
    setPresent(true);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(true);
      return;
    }
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setShown(true));
    });
  }, []);

  useEffect(() => {
    if (skipPath.current) {
      skipPath.current = false;
      return;
    }
    closeMenu();
  }, [pathname, closeMenu]);

  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  useEffect(() => {
    if (!present) return;

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") closeMenu();
    }

    const media = window.matchMedia("(min-width: 768px)");
    function onWide() {
      if (media.matches) {
        setShown(false);
        setPresent(false);
      }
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
  }, [present, closeMenu]);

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
          className={cn(
            "inline-flex size-11 items-center justify-center rounded-lg text-[#0F5132] transition-colors hover:bg-[#FAFAF9]",
            shown && "bg-[#FAFAF9]",
          )}
          aria-expanded={present}
          aria-controls={present ? menuId : undefined}
          aria-label={present ? "Close menu" : "Open menu"}
          onClick={() => (shown ? closeMenu() : openMenu())}
        >
          <span className="relative size-6">
            <Menu
              aria-hidden
              className={cn(
                "absolute inset-0 size-6 transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                shown ? "rotate-90 scale-75 opacity-0" : "rotate-0 scale-100 opacity-100",
              )}
            />
            <X
              aria-hidden
              className={cn(
                "absolute inset-0 size-6 transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                shown ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-75 opacity-0",
              )}
            />
          </span>
        </button>

        {present ? (
          <>
            <div
              className={cn(
                "fixed inset-0 top-16 z-30 bg-stone-950/40 transition-opacity duration-300 ease-out motion-reduce:transition-none",
                shown ? "opacity-100" : "opacity-0",
              )}
              onClick={closeMenu}
            />
            <div
              data-menu-panel
              className={cn(
                "absolute inset-x-0 top-full z-40 grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                shown ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
              )}
            >
              <div className="min-h-0 overflow-hidden">
                <nav
                  id={menuId}
                  aria-label="Primary"
                  aria-hidden={!shown}
                  inert={!shown}
                  className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-border bg-white px-4 py-3 shadow-lg"
                >
                  <ul className="flex flex-col gap-1">
                    {siteLinks.map((link, index) => (
                      <li
                        key={link.href}
                        className={shown ? "routede-menu-item" : undefined}
                        style={shown ? { animationDelay: `${index * 40}ms` } : undefined}
                      >
                        <MenuLink href={link.href} active={pathname === link.href} onNavigate={closeMenu}>
                          {link.label}
                        </MenuLink>
                      </li>
                    ))}
                  </ul>

                  {fullName ? (
                    <>
                      <p
                        className={cn(
                          "mt-4 px-3 text-xs font-semibold tracking-wide text-stone-600 uppercase",
                          shown && "routede-menu-item",
                        )}
                        style={shown ? { animationDelay: "80ms" } : undefined}
                      >
                        Workspace
                      </p>
                      <ul className="mt-1 flex flex-col gap-1">
                        {workspaceLinks.map((link, index) => (
                          <li
                            key={link.href}
                            className={shown ? "routede-menu-item" : undefined}
                            style={shown ? { animationDelay: `${120 + index * 40}ms` } : undefined}
                          >
                            <MenuLink href={link.href} active={pathname === link.href} onNavigate={closeMenu}>
                              {link.label}
                            </MenuLink>
                          </li>
                        ))}
                      </ul>
                      <div
                        className={cn("mt-4 border-t border-border pt-4", shown && "routede-menu-item")}
                        style={shown ? { animationDelay: "320ms" } : undefined}
                      >
                        <p className="px-3 text-sm text-stone-700">{fullName}</p>
                        <LogoutButton className="mt-3 w-full" />
                      </div>
                    </>
                  ) : (
                    <div className="mt-3 flex flex-col gap-2 border-t border-border pt-3">
                      <div className={shown ? "routede-menu-item" : undefined} style={shown ? { animationDelay: "80ms" } : undefined}>
                        <MenuLink href="/login" active={pathname === "/login"} onNavigate={closeMenu}>
                          Log in
                        </MenuLink>
                      </div>
                      <div className={shown ? "routede-menu-item" : undefined} style={shown ? { animationDelay: "120ms" } : undefined}>
                        <Link
                          href="/register"
                          onClick={closeMenu}
                          className="inline-flex h-11 items-center justify-center rounded-lg bg-[#0F5132] px-4 text-sm font-medium text-white hover:bg-[#0c4128]"
                        >
                          Create account
                        </Link>
                      </div>
                    </div>
                  )}
                </nav>
              </div>
            </div>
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
