"use client";

import {
  FileClock,
  FolderClosed,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings2,
  X,
} from "lucide-react";
import Link from "next/link";

import { Brand, CompactBrand } from "@/components/brand";
import type { CurrentUser } from "./types";

const navigation = [
  { href: "/dashboard", key: "overview", label: "Overview", icon: LayoutDashboard },
  {
    href: "/dashboard/documents",
    key: "documents",
    label: "My documents",
    icon: FolderClosed,
  },
  {
    href: "/dashboard/reminders",
    key: "reminders",
    label: "Reminders",
    icon: FileClock,
  },
  {
    href: "/dashboard/settings",
    key: "settings",
    label: "Settings",
    icon: Settings2,
  },
] as const;

interface DashboardSidebarProps {
  activePage: string;
  documentCount: number;
  isOpen: boolean;
  isLoggingOut: boolean;
  onClose: () => void;
  onLogout: () => void;
  user: CurrentUser;
}

export function DashboardSidebar({
  activePage,
  documentCount,
  isOpen,
  isLoggingOut,
  onClose,
  onLogout,
  user,
}: DashboardSidebarProps) {
  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return (
    <>
      {isOpen && (
        <button
          aria-label="Close navigation"
          className="fixed inset-0 z-40 bg-ink/35 md:hidden"
          onClick={onClose}
          type="button"
        />
      )}
      <aside
        aria-label="Dashboard sidebar"
        className={`fixed inset-y-0 left-0 z-50 flex w-[min(18rem,88vw)] flex-col border-r border-line bg-beige px-5 py-6 transition-transform duration-200 md:z-20 md:w-[72px] md:px-3 lg:w-60 lg:px-5 md:translate-x-0 md:visible ${
          isOpen ? "visible translate-x-0" : "invisible -translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between md:hidden lg:flex">
          <Brand href="/dashboard" />
          <button
            aria-label="Close navigation"
            className="inline-flex size-10 items-center justify-center rounded-md text-muted hover:bg-paper md:hidden"
            onClick={onClose}
            type="button"
          >
            <X aria-hidden="true" size={19} />
          </button>
        </div>
        <div className="hidden justify-center md:flex lg:hidden">
          <CompactBrand href="/dashboard" />
        </div>

        <nav
          aria-label="Dashboard navigation"
          className="mt-9 space-y-1 md:mt-7 lg:mt-9"
        >
          {navigation.map(({ href, icon: Icon, key, label }) => {
            const active = activePage === key;
            return (
              <Link
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 items-center gap-3 rounded-md border px-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${
                  active
                    ? "border-line bg-paper font-medium text-ink"
                      : "border-transparent text-muted hover:bg-paper/70 hover:text-ink"
                } md:justify-center md:px-0 lg:justify-start lg:px-3`}
                href={href}
                key={key}
                onClick={() => {
                  onClose();
                }}
              >
                <Icon
                  aria-hidden="true"
                  className={active ? "text-terracotta-deep" : ""}
                  size={18}
                  strokeWidth={1.8}
                />
                <span className="md:sr-only lg:not-sr-only lg:flex-1">
                  {label}
                </span>
                {key === "documents" && (
                  <span className="hidden font-mono text-xs text-stone lg:inline">
                    {documentCount}
                  </span>
                )}
                {active && (
                  <span
                    aria-hidden="true"
                    className="hidden size-1.5 rounded-full bg-terracotta lg:inline-block"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto border-t border-line pt-4">
          <div className="flex min-w-0 items-center gap-3 md:justify-center lg:justify-start">
            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-medium text-paper">
              {initials || "YC"}
            </span>
            <div className="min-w-0 md:hidden lg:block">
              <p className="truncate text-sm font-semibold text-ink">
                {user.name}
              </p>
              <p className="truncate text-xs text-stone">{user.email}</p>
            </div>
          </div>
          <button
            className="mt-3 inline-flex min-h-10 w-full items-center gap-2 rounded-md px-2 text-sm text-muted hover:bg-paper/70 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold disabled:cursor-wait disabled:opacity-60 md:justify-center md:px-0 lg:justify-start lg:px-2"
            disabled={isLoggingOut}
            onClick={onLogout}
            type="button"
          >
            <LogOut aria-hidden="true" size={16} />
            <span className="md:sr-only lg:not-sr-only">
              {isLoggingOut ? "Signing out…" : "Sign out"}
            </span>
          </button>
          <p className="mt-2 text-[11px] leading-4 text-stone md:hidden lg:block">
            SMS reminders are currently in demo mode.
          </p>
        </div>
      </aside>
    </>
  );
}

export function MobileDashboardHeader({
  onMenu,
}: {
  onMenu: () => void;
}) {
  return (
    <header className="fixed inset-x-0 top-0 z-30 flex h-16 items-center justify-between border-b border-line bg-ivory/95 px-4 backdrop-blur md:hidden">
      <Brand href="/dashboard" />
      <button
        aria-label="Open navigation"
        className="inline-flex size-11 items-center justify-center rounded-md border border-line bg-paper text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
        onClick={onMenu}
        type="button"
      >
        <Menu aria-hidden="true" size={19} />
      </button>
    </header>
  );
}
