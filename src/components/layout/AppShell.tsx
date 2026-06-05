"use client";

import React from "react";
import Sidebar from "./Sidebar";
import ChatPanel from "./ChatPanel";
import TopBar from "./TopBar";

interface AppShellProps {
  children: React.ReactNode;
  /** Show the right-hand chat panel (only on trip-detail / planning screens) */
  showChatPanel?: boolean;
  /** Show the top bar with trip name + view toggle */
  showTopBar?: boolean;
  /** Props forwarded to TopBar */
  tripName?: string;
  showViewToggle?: boolean;
  activeView?: "list" | "map";
  onViewChange?: (view: "list" | "map") => void;
  chatMode?: "chat" | "proactive";
  /** Compact trip summary forwarded to ChatPanel as model context */
  tripContext?: string;
}

export default function AppShell({
  children,
  showChatPanel = false,
  showTopBar = false,
  tripName,
  showViewToggle,
  activeView,
  onViewChange,
  chatMode = "chat",
  tripContext,
}: AppShellProps) {
  return (
    <div className="flex h-screen overflow-hidden bg-surface-page">
      {/* ── Left: Sidebar ── */}
      <div className="w-[var(--sidebar-width)] shrink-0">
        <Sidebar />
      </div>

      {/* ── Center: Main content area ── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {showTopBar && (
          <TopBar
            tripName={tripName}
            showViewToggle={showViewToggle}
            activeView={activeView}
            onViewChange={onViewChange}
          />
        )}
        <main className="flex-1 overflow-y-auto scrollbar-thin">
          {children}
        </main>
      </div>

      {/* ── Right: Chat panel (conditional) ── */}
      {showChatPanel && (
        <div className="w-[var(--chat-panel-width)] shrink-0">
          <ChatPanel mode={chatMode} tripContext={tripContext} />
        </div>
      )}
    </div>
  );
}
