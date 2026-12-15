"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  LogOut,
  Menu,
  Moon,
  Sun,
  X,
  type LucideIcon,
} from "lucide-react";

export type PanelTheme = "light" | "dark";

export interface NavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  badge?: string | number;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export function getThemeTokens(theme: PanelTheme) {
  if (theme === "light") {
    return {
      isLight: true,
      pageBg: "bg-[#F8FAFC] text-[#0F172A]",
      sidebarBg: "bg-[#F1F5F9] border-[#E2E8F0]",
      headerBg: "bg-white/95 border-[#E2E8F0]",
      card: "bg-white border border-[#E2E8F0] shadow-xs",
      cardSubtle: "bg-[#F8FAFC] border border-[#E2E8F0]",
      heading: "text-[#0F172A]",
      muted: "text-[#64748B]",
      border: "border-[#E2E8F0]",
      input:
        "bg-white border border-[#CBD5E1] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:outline-none",
      primaryBtn:
        "bg-[#1D4ED8] text-white hover:bg-[#1E40AF] transition-colors shadow-xs",
      secondaryBtn:
        "bg-white border border-[#CBD5E1] text-[#0F172A] hover:bg-[#F1F5F9] transition-colors",
      activeNav: "bg-white text-[#1D4ED8] border border-[#CBD5E1] shadow-xs font-medium",
      idleNav: "text-[#475569] hover:bg-white/70 hover:text-[#0F172A]",
      accentText: "text-[#1D4ED8]",
      badgeGold: "bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A]",
      tableHead: "bg-[#F8FAFC] text-[#475569] border-b border-[#E2E8F0]",
      tableRow: "border-b border-[#F1F5F9] hover:bg-[#F8FAFC]",
    };
  }
  return {
    isLight: false,
    pageBg: "bg-[#070606] text-[#F5EFE6]",
    sidebarBg: "bg-[#0D0B0A] border-white/[0.08]",
    headerBg: "bg-[#0D0B0A]/95 border-white/[0.08]",
    card: "bg-[#110F0E] border border-white/[0.08]",
    cardSubtle: "bg-[#0A0808] border border-white/[0.06]",
    heading: "text-[#F5EFE6]",
    muted: "text-[#9C9286]",
    border: "border-white/[0.08]",
    input:
      "bg-[#070606] border border-white/[0.12] text-[#F5EFE6] placeholder:text-[#6E655B] focus:border-[#D4A857] focus:outline-none",
    primaryBtn:
      "bg-[#D4A857] text-[#070606] hover:bg-[#E2BC72] transition-colors font-semibold",
    secondaryBtn:
      "bg-white/[0.04] border border-white/[0.12] text-[#F5EFE6] hover:bg-white/[0.08] transition-colors",
    activeNav:
      "bg-[#D4A857]/15 text-[#D4A857] border border-[#D4A857]/30 font-medium",
    idleNav: "text-[#A79E92] hover:bg-white/[0.04] hover:text-[#F5EFE6]",
    accentText: "text-[#D4A857]",
    badgeGold: "bg-[#D4A857]/15 text-[#D4A857] border border-[#D4A857]/30",
    tableHead: "bg-[#0A0808] text-[#9C9286] border-b border-white/[0.08]",
    tableRow: "border-b border-white/[0.05] hover:bg-white/[0.02]",
  };
}

interface DashboardShellProps {
  portalName: string;
  portalSubtitle: string;
  navGroups: NavGroup[];
  activeId: string;
  onSelect: (id: string) => void;
  username: string;
  roleLabel: string;
  onLogout: () => void;
  theme: PanelTheme;
  onToggleTheme: () => void;
  headerActions?: ReactNode;
  children: ReactNode;
}

export function usePanelTheme(): [PanelTheme, () => void] {
  const [theme, setTheme] = useState<PanelTheme>("light");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("nord_panel_theme");
      if (saved === "dark" || saved === "light") {
        setTheme(saved);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggle = () => {
    setTheme((prev) => {
      const next: PanelTheme = prev === "light" ? "dark" : "light";
      try {
        window.localStorage.setItem("nord_panel_theme", next);
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  return [theme, toggle];
}

export function DashboardShell({
  portalName,
  portalSubtitle,
  navGroups,
  activeId,
  onSelect,
  username,
  roleLabel,
  onLogout,
  theme,
  onToggleTheme,
  headerActions,
  children,
}: DashboardShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const t = getThemeTokens(theme);

  let activeGroupTitle = portalName;
  let activeItemLabel = "";
  for (const g of navGroups) {
    const found = g.items.find((i) => i.id === activeId);
    if (found) {
      activeGroupTitle = g.title;
      activeItemLabel = found.label;
      break;
    }
  }

  const renderNav = (isMobile: boolean) => (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div
        className={`flex items-center justify-between border-b px-4 py-4 ${t.border}`}
      >
        {(!collapsed || isMobile) && (
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-serif text-sm font-bold ${
                  t.isLight
                    ? "bg-[#0F172A] text-[#D4A857]"
                    : "bg-[#D4A857] text-[#070606]"
                }`}
              >
                N
              </div>
              <div className="truncate">
                <p className={`truncate text-sm font-semibold tracking-wide ${t.heading}`}>
                  {portalName}
                </p>
                <p className={`truncate text-[11px] ${t.muted}`}>{portalSubtitle}</p>
              </div>
            </div>
          </div>
        )}
        {collapsed && !isMobile && (
          <div
            className={`mx-auto flex h-8 w-8 items-center justify-center rounded-lg font-serif text-sm font-bold ${
              t.isLight
                ? "bg-[#0F172A] text-[#D4A857]"
                : "bg-[#D4A857] text-[#070606]"
            }`}
          >
            N
          </div>
        )}
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className={`rounded-lg p-1.5 ${t.muted}`}
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className={`hidden rounded-lg p-1.5 lg:inline-flex ${t.muted} hover:opacity-80`}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      {/* Scrollable Navigation */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {navGroups.map((group) => (
          <div key={group.title}>
            {(!collapsed || isMobile) && (
              <p
                className={`mb-1.5 px-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] ${t.muted}`}
              >
                {group.title}
              </p>
            )}
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = item.id === activeId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    title={collapsed && !isMobile ? item.label : undefined}
                    onClick={() => {
                      onSelect(item.id);
                      if (isMobile) setMobileOpen(false);
                    }}
                    className={`group flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-sm transition-all ${
                      active ? t.activeNav : t.idleNav
                    } ${collapsed && !isMobile ? "justify-center px-2" : ""}`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {(!collapsed || isMobile) && (
                      <span className="flex-1 truncate">{item.label}</span>
                    )}
                    {(!collapsed || isMobile) && item.badge !== undefined && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${t.badgeGold}`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom Profile + Theme + Logout */}
      <div className={`border-t p-3 space-y-2 ${t.border}`}>
        <button
          type="button"
          onClick={onToggleTheme}
          title={theme === "light" ? "Switch to Dark Theme" : "Switch to Light Theme"}
          className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium ${t.secondaryBtn} ${
            collapsed && !isMobile ? "justify-center px-2" : ""
          }`}
        >
          {theme === "light" ? (
            <Moon className="h-4 w-4 shrink-0" />
          ) : (
            <Sun className="h-4 w-4 shrink-0 text-[#D4A857]" />
          )}
          {(!collapsed || isMobile) && (
            <span>{theme === "light" ? "Dark Theme" : "Light Theme"}</span>
          )}
        </button>

        {(!collapsed || isMobile) && (
          <div className={`flex items-center justify-between rounded-lg px-2.5 py-2 ${t.cardSubtle}`}>
            <div className="min-w-0">
              <p className={`truncate text-xs font-semibold ${t.heading}`}>{username}</p>
              <p className={`truncate text-[10px] uppercase tracking-wider ${t.muted}`}>
                {roleLabel}
              </p>
            </div>
            <button
              type="button"
              onClick={onLogout}
              title="Sign Out"
              className="rounded-md p-1.5 text-rose-500 hover:bg-rose-500/10"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        )}

        {collapsed && !isMobile && (
          <button
            type="button"
            onClick={onLogout}
            title="Sign Out"
            className="flex w-full items-center justify-center rounded-lg p-2 text-rose-500 hover:bg-rose-500/10"
          >
            <LogOut className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className={`flex min-h-screen ${t.pageBg}`}>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 border-r transition-all duration-200 lg:block ${t.sidebarBg} ${
          collapsed ? "w-[72px]" : "w-64"
        }`}
      >
        <div className="sticky top-0 h-screen">{renderNav(false)}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className={`relative z-10 w-64 border-r ${t.sidebarBg}`}>
            {renderNav(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className={`sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 backdrop-blur-md lg:px-6 ${t.headerBg}`}
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className={`rounded-lg p-1.5 lg:hidden ${t.secondaryBtn}`}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <div className={`flex items-center gap-1.5 text-[11px] ${t.muted}`}>
                <span>{portalName}</span>
                <span>/</span>
                <span>{activeGroupTitle}</span>
                <span>/</span>
                <span className={`font-medium ${t.accentText}`}>{activeItemLabel}</span>
              </div>
              <h1 className={`text-lg font-semibold tracking-tight ${t.heading}`}>
                {activeItemLabel}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {headerActions}
            <Link
              href="/"
              target="_blank"
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${t.secondaryBtn}`}
            >
              <span>Live Site</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={onToggleTheme}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium ${t.secondaryBtn}`}
              title="Toggle Light/Dark theme"
            >
              {theme === "light" ? (
                <Moon className="h-3.5 w-3.5" />
              ) : (
                <Sun className="h-3.5 w-3.5 text-[#D4A857]" />
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
