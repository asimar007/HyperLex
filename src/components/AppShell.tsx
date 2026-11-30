"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronRight, Moon, PanelLeft, Sun, X } from "lucide-react";
import Logo from "./Logo";
import Sidebar from "./Sidebar";
import { useChat } from "@/context/ChatProvider";
import { classNames } from "@/lib/utils";

export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { active, setActiveId } = useChat();
  const [desktopOpen, setDesktopOpen] = useState(true);
  const drawer = useRef<HTMLDialogElement>(null);
  const isNews = pathname === "/hackernews";
  const isThread = !isNews && active !== null;

  const closeDrawer = () => drawer.current?.close();

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeOnResize = () => {
      if (desktop.matches) drawer.current?.close();
    };
    desktop.addEventListener("change", closeOnResize);
    return () => desktop.removeEventListener("change", closeOnResize);
  }, []);

  const toggleTheme = () => {
    const root = document.documentElement;
    const dark = getComputedStyle(root).colorScheme === "dark";
    const theme = dark ? "light" : "dark";
    root.dataset.theme = theme;
    try {
      localStorage.setItem("hyperlex_theme", theme);
    } catch {
      // Theme switching still works when storage is unavailable.
    }
  };

  return (
    <div className="min-h-screen">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2 focus:text-sm"
      >
        Skip to content
      </a>

      <aside
        id="desktop-sidebar"
        className={classNames(
          "fixed inset-y-0 left-0 z-40 hidden w-[248px] border-r border-rule bg-rail transition-[transform,visibility] duration-200 lg:block",
          !desktopOpen && "invisible -translate-x-full"
        )}
      >
        <Sidebar />
      </aside>

      <dialog
        ref={drawer}
        id="mobile-sidebar"
        aria-label="Navigation"
        className="drawer fixed inset-y-0 left-0 right-auto m-0 h-dvh max-h-none w-[min(19rem,85vw)] max-w-none border-r border-rule bg-rail p-0 text-ink backdrop:bg-black/40 lg:hidden"
        onClick={(event) => {
          if (event.target === event.currentTarget) closeDrawer();
        }}
      >
        <Sidebar onNavigate={closeDrawer} />
        <button type="button" onClick={closeDrawer} className="icon-button absolute right-4 top-4" aria-label="Close navigation">
          <X size={19} />
        </button>
      </dialog>

      <div className={classNames("transition-[padding] duration-200", desktopOpen && "lg:pl-[248px]")}>
        <header className="sticky top-0 z-30 flex h-[65px] items-center justify-between gap-3 border-b border-rule bg-paper/95 px-4 backdrop-blur md:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setDesktopOpen((open) => !open)}
              className="icon-button hidden lg:inline-flex"
              aria-label={desktopOpen ? "Hide sidebar" : "Show sidebar"}
              aria-expanded={desktopOpen}
              aria-controls="desktop-sidebar"
            >
              <PanelLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() => drawer.current?.showModal()}
              className="icon-button lg:hidden"
              aria-label="Open navigation"
              aria-haspopup="dialog"
              aria-controls="mobile-sidebar"
            >
              <PanelLeft size={19} />
            </button>
            {!desktopOpen && (
              <Link href="/" onClick={() => setActiveId(null)} className="hidden shrink-0 lg:inline-flex">
                <Logo />
              </Link>
            )}
            <Link href="/" onClick={() => setActiveId(null)} className="shrink-0 lg:hidden">
              <Logo />
            </Link>
            <div className="hidden min-w-0 items-center gap-2 border-l border-rule pl-3 text-sm text-muted lg:flex">
              {isThread ? (
                <>
                  <Link href="/" onClick={() => setActiveId(null)} className="hover:text-accent">Research</Link>
                  <ChevronRight size={13} className="shrink-0" aria-hidden="true" />
                  <span className="truncate font-medium text-ink" title={active.title}>{active.title}</span>
                </>
              ) : (
                <span className="font-medium text-ink">{isNews ? "Hacker News" : "Research"}</span>
              )}
            </div>
          </div>
          <button type="button" onClick={toggleTheme} className="icon-button border border-rule bg-surface" aria-label="Toggle color theme" title="Toggle color theme">
            <Moon size={17} className="theme-moon" />
            <Sun size={17} className="theme-sun" />
          </button>
        </header>

        <main id="main">{children}</main>
      </div>
    </div>
  );
}
