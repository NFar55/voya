"use client";

import React from "react";
import {
  Bell,
  Settings,
  Plus,
  List,
  MapPin,
} from "lucide-react";

interface TopBarProps {
  tripName?: string;
  showViewToggle?: boolean;
  activeView?: "list" | "map";
  onViewChange?: (view: "list" | "map") => void;
}

export default function TopBar({
  tripName = "Amalfi Coast Escape",
  showViewToggle = false,
  activeView = "list",
  onViewChange,
}: TopBarProps) {
  return (
    <header className="flex items-center justify-between h-16 px-6 bg-surface border-b border-warm-100 shrink-0">
      {/* ── Left: trip name ── */}
      <h2 className="font-serif text-xl text-warm-900 truncate">
        {tripName}
      </h2>

      {/* ── Center: view toggle + avatars ── */}
      <div className="flex items-center gap-4">
        {showViewToggle && (
          <div className="flex items-center bg-warm-50 rounded-full p-0.5 border border-warm-200">
            <button
              onClick={() => onViewChange?.("list")}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-200 ${
                activeView === "list"
                  ? "bg-brand-500 text-white shadow-sm"
                  : "text-warm-500 hover:text-warm-700"
              }`}
            >
              <List size={14} strokeWidth={2} />
              <span>List</span>
            </button>
            <button
              onClick={() => onViewChange?.("map")}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-200 ${
                activeView === "map"
                  ? "bg-brand-500 text-white shadow-sm"
                  : "text-warm-500 hover:text-warm-700"
              }`}
            >
              <MapPin size={14} strokeWidth={2} />
              <span>Map</span>
            </button>
          </div>
        )}

        {/* Collaborator avatar stack */}
        <div className="flex items-center -space-x-2">
          {["AM", "SF", "MR"].map((initials, i) => (
            <div
              key={i}
              className="w-8 h-8 rounded-full border-2 border-surface flex items-center justify-center text-2xs font-semibold bg-warm-200 text-warm-600"
            >
              {initials}
            </div>
          ))}
          <button className="w-8 h-8 rounded-full border-2 border-surface flex items-center justify-center bg-warm-100 text-warm-500 hover:bg-warm-200 transition-colors">
            <Plus size={14} strokeWidth={2} />
          </button>
        </div>
      </div>

      {/* ── Right: icons ── */}
      <div className="flex items-center gap-1">
        <button className="p-2 rounded-lg text-warm-400 hover:text-warm-600 hover:bg-warm-50 transition-colors">
          <Bell size={18} strokeWidth={1.8} />
        </button>
        <button className="p-2 rounded-lg text-warm-400 hover:text-warm-600 hover:bg-warm-50 transition-colors">
          <Settings size={18} strokeWidth={1.8} />
        </button>
      </div>
    </header>
  );
}
