"use client";

import React from "react";
import {
  Compass,
  // Icons for nav items hidden until those features ship (see navItems below):
  // CalendarDays,  // Daily Schedule — removed: it lives inside a trip, not the sidebar
  // Bookmark,
  // FileText,
  // Wallet,
  // Sparkles,
  Plus,
  Settings,
} from "lucide-react";

const navItems = [
  { id: "trip-overview", label: "Trip Overview", icon: Compass },
  // "Daily Schedule" removed from the sidebar: it requires a specific trip id in
  // the URL, so travelers reach it by clicking a trip on the dashboard instead.
  // Hidden for now — these features aren't finished yet. Re-enable by
  // uncommenting these entries and their icon imports above.
  // { id: "saved", label: "Saved", icon: Bookmark },
  // { id: "documents", label: "Documents", icon: FileText },
  // { id: "expenses", label: "Expenses", icon: Wallet },
  // { id: "ai-assistant", label: "AI Assistant", icon: Sparkles },
] as const;

import { useRouter, usePathname } from "next/navigation";

export default function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();

  // Determine active nav item from current URL path. Inside a trip there's no
  // matching sidebar item anymore (Daily Schedule was removed), so nothing
  // highlights there; the dashboard highlights "Trip Overview".
  const activeItem = pathname.startsWith("/trip") ? "" : "trip-overview";

  return (
    <aside className="flex flex-col h-full bg-surface border-r border-warm-100">
      {/* ── Brand ── */}
      <div className="px-5 pt-6 pb-4 cursor-pointer" onClick={() => router.push("/")}>
        <h1 className="font-serif italic text-brand-500 text-xl leading-tight">
          Wanderer Journal
        </h1>
        <p className="text-2xs tracking-editorial uppercase text-warm-400 mt-0.5">
          Modern Editorial Travel
        </p>
      </div>

      {/* ── Navigation ── */}
      <nav className="flex-1 px-3 mt-2 space-y-0.5">
        {navItems.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => {
              if (id === "trip-overview") {
                router.push("/");
              } else {
                alert(`The "${label}" section is placeholder for now!`);
              }
            }}
            className={`nav-item w-full ${
              activeItem === id ? "nav-item--active" : ""
            }`}
          >
            <Icon size={18} strokeWidth={1.8} />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      {/* ── New Trip CTA ── */}
      <div className="px-4 mb-4">
        <button
          onClick={() => router.push("/new")}
          className="flex items-center justify-center gap-2 w-full py-2.5 rounded-lg bg-brand-500 text-white text-sm font-medium hover:bg-brand-600 transition-colors duration-200"
        >
          <Plus size={16} strokeWidth={2} />
          <span>New Trip</span>
        </button>
      </div>

      {/* ── User profile ── */}
      <div className="px-4 py-4 border-t border-warm-100">
        <div className="flex items-center gap-3">
          {/* Avatar placeholder */}
          <div className="w-9 h-9 rounded-full bg-warm-200 flex items-center justify-center text-warm-600 text-sm font-semibold shrink-0">
            AM
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-warm-800 truncate">
              Alex Mercer
            </p>
            <p className="text-2xs tracking-editorial uppercase text-warm-400">
              Premium Member
            </p>
          </div>
          <button className="text-warm-400 hover:text-warm-600 transition-colors">
            <Settings size={16} strokeWidth={1.8} />
          </button>
        </div>
      </div>
    </aside>
  );
}
