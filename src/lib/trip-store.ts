// ── localStorage-backed trip persistence ──
// There is no backend yet (Supabase is installed but unused), so trips live in
// the browser's localStorage. All access goes through this module so the storage
// key and (de)serialization stay in one place.

import type { DayPlan } from "./itinerary";

export type TripStatus = "upcoming" | "past";

export interface Trip {
  id: string;
  destination: string;
  startDate: string; // ISO date string (yyyy-mm-dd)
  endDate: string; // ISO date string (yyyy-mm-dd)
  travelers: number;
  budget: number;
  preferences: string[];
  createdAt: string; // ISO timestamp
  /** AI-generated daily itinerary. Absent on seeded/legacy trips — the trip page
   *  falls back to its built-in templates when this is missing. */
  itinerary?: DayPlan[];
  /** Derived from endDate vs. today — see {@link deriveStatus}. Persisted for
   *  convenience but always recomputed on read so it can never go stale. */
  status: TripStatus;
}

const STORAGE_KEY = "wanderer:trips";

/** A trip is "past" once its end date is before today; otherwise "upcoming". */
export function deriveStatus(endDate: string): TripStatus {
  const end = new Date(endDate);
  if (Number.isNaN(end.getTime())) return "upcoming";
  // Compare on date only — clear the time component on "today".
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  // The trip is still "upcoming" through the final day itself.
  return end.getTime() < today.getTime() ? "past" : "upcoming";
}

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function readRaw(): Trip[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as Trip[];
  } catch {
    // Corrupt / unparseable storage — treat as empty rather than crashing.
    return [];
  }
}

function writeRaw(trips: Trip[]): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(trips));
}

/** Recompute the derived status so callers never see a stale value. */
function withFreshStatus(trip: Trip): Trip {
  return { ...trip, status: deriveStatus(trip.endDate) };
}

// ── Public API ──

export function getAllTrips(): Trip[] {
  return readRaw()
    .map(withFreshStatus)
    // Newest first.
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export function getTripById(id: string): Trip | null {
  const trip = readRaw().find((t) => t.id === id);
  return trip ? withFreshStatus(trip) : null;
}

/** Insert a new trip or update an existing one (matched by id). */
export function saveTrip(trip: Trip): Trip {
  const fresh = withFreshStatus(trip);
  const trips = readRaw();
  const existingIndex = trips.findIndex((t) => t.id === fresh.id);
  if (existingIndex >= 0) {
    trips[existingIndex] = fresh;
  } else {
    trips.push(fresh);
  }
  writeRaw(trips);
  return fresh;
}

export function deleteTrip(id: string): void {
  writeRaw(readRaw().filter((t) => t.id !== id));
}

/** RFC4122-ish UUID. Uses crypto.randomUUID when available, with a fallback. */
export function generateId(): string {
  if (isBrowser() && typeof window.crypto?.randomUUID === "function") {
    return window.crypto.randomUUID();
  }
  // Fallback for older browsers / non-secure contexts.
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// ── First-run seeding ──
// Pre-populate two sample trips the first time the app loads so the dashboard
// isn't empty. Only seeds when storage has never been initialized.

const SEEDED_FLAG = "wanderer:seeded";

export function seedSampleTripsIfEmpty(): void {
  if (!isBrowser()) return;
  // Only seed once — and never clobber real user data.
  if (window.localStorage.getItem(SEEDED_FLAG) === "true") return;
  if (readRaw().length > 0) {
    window.localStorage.setItem(SEEDED_FLAG, "true");
    return;
  }

  const samples: Trip[] = [
    {
      id: generateId(),
      destination: "Amalfi Coast, Italy",
      startDate: "2026-10-12",
      endDate: "2026-10-18",
      travelers: 2,
      budget: 6500,
      preferences: ["relaxed", "foodie", "beaches"],
      createdAt: "2026-05-01T09:00:00.000Z",
      status: "upcoming",
    },
    {
      id: generateId(),
      destination: "Tokyo, Japan",
      startDate: "2025-04-03",
      endDate: "2025-04-11",
      travelers: 2,
      budget: 8000,
      preferences: ["cultural", "foodie", "nightlife"],
      createdAt: "2025-01-15T09:00:00.000Z",
      status: "past",
    },
  ];

  writeRaw(samples.map(withFreshStatus));
  window.localStorage.setItem(SEEDED_FLAG, "true");
}
