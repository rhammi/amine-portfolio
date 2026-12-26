"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const links = [
  { href: "/", label: "Home" },
  { href: "/experience", label: "Experience" },
  { href: "/projects", label: "Projects" },
  { href: "/for", label: "For Teams" },
  { href: "/lab/machinery", label: "Machinery Lab" },
  { href: "/lab/reliability", label: "Reliability Lab" },
  { href: "/education", label: "Education" },
  { href: "/lifesaving", label: "Lifesaving" },
  { href: "/about", label: "About" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    function handleClick(event: MouseEvent) {
      if (!navRef.current?.contains(event.target as Node)) setMobileOpen(false);
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape" && mobileOpen) {
        setMobileOpen(false);
        navRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
      }
    }
    document.addEventListener("click", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("click", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [mobileOpen]);

  return (
    <header
      ref={navRef}
      className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/92 backdrop-blur-xl"
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-[60] focus:rounded-md focus:bg-slate-950 focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>
      <div className="mx-auto flex max-w-[1200px] items-center justify-between px-5 py-3 sm:px-8">
        <Link
          href="/"
          className="group inline-flex items-center gap-3 text-base font-bold tracking-tight text-slate-950 sm:text-lg"
        >
          <span className="grid h-9 w-9 place-items-center rounded-md bg-orange-700 text-xs font-bold text-white">
            AR
          </span>
          <span>Amine Rhammi</span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-0.5 text-[13px] font-semibold text-slate-700 xl:flex"
        >
          {links.map((link) => {
            const active =
              pathname === link.href ||
              (link.href !== "/" && pathname.startsWith(link.href));
            return (
              <Link
                aria-current={active ? "page" : undefined}
                key={link.href}
                href={link.href}
                className={
                  active
                    ? "inline-flex min-h-11 items-center rounded-md bg-slate-950 px-2.5 py-2 text-white"
                    : "inline-flex min-h-11 items-center rounded-md px-2.5 py-2 hover:bg-slate-100 hover:text-slate-950"
                }
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden sm:block">
          <a
            href="/resume.pdf" download="Amine_Rhammi_Engineering_CV.pdf"
            className="journal-button journal-button-outline"
          >
            Download CV
          </a>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setMobileOpen((v) => !v);
            }}
            className="min-h-11 rounded-md border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-900 xl:hidden"
            aria-label="Toggle navigation"
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
          >
            Menu
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          id="mobile-navigation"
          className="border-t border-slate-200 bg-white px-5 py-4 xl:hidden"
        >
          <nav
            aria-label="Mobile navigation"
            className="flex flex-col gap-1 text-sm font-semibold text-slate-900"
          >
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="flex min-h-11 items-center rounded-md px-3 py-2 hover:bg-slate-100"
              >
                {link.label}
              </Link>
            ))}
            <a
              href="/resume.pdf" download="Amine_Rhammi_Engineering_CV.pdf"
              className="mt-2 rounded-lg bg-slate-950 px-3 py-2 text-center font-bold text-white"
            >
              Download CV
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}
