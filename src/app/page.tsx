"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AppShell from "@/components/layout/AppShell";
import {
  getAllTrips,
  deleteTrip,
  seedSampleTripsIfEmpty,
  type Trip,
} from "@/lib/trip-store";
import { getDestinationImage } from "@/lib/destination-image";
import { Plus, MapPin, Users, Trash2, Compass } from "lucide-react";

// The signed-in traveler (mirrors the placeholder profile in the sidebar).
const USER_FIRST_NAME = "Alex";

// "Positano, Italy" → "Positano Escape" for a tidy card title.
function formatTripTitle(destination: string): string {
  const primary = destination.split(",")[0].trim();
  return primary ? `${primary} Escape` : "Untitled Trip";
}

// "2026-10-12" + "2026-10-18" → "Oct 12 – 18, 2026" (or spanning months/years).
function formatDateRange(startDate: string, endDate: string): string {
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return "Dates to be decided";
  }

  const month = (d: Date) => d.toLocaleDateString("en-US", { month: "short" });
  const sameMonth =
    start.getMonth() === end.getMonth() &&
    start.getFullYear() === end.getFullYear();
  const sameYear = start.getFullYear() === end.getFullYear();

  if (sameMonth) {
    return `${month(start)} ${start.getDate()} – ${end.getDate()}, ${end.getFullYear()}`;
  }
  if (sameYear) {
    return `${month(start)} ${start.getDate()} – ${month(end)} ${end.getDate()}, ${end.getFullYear()}`;
  }
  return `${month(start)} ${start.getDate()}, ${start.getFullYear()} – ${month(end)} ${end.getDate()}, ${end.getFullYear()}`;
}

// Soft, warm placeholder avatars — one per traveler (capped for layout).
const AVATAR_TONES = [
  "bg-brand-200 text-brand-700",
  "bg-warm-200 text-warm-700",
  "bg-brand-100 text-brand-600",
  "bg-warm-300 text-warm-700",
];

function TravelerAvatars({ count }: { count: number }) {
  const visible = Math.min(count, 4);
  const overflow = count - visible;
  return (
    <div className="flex items-center">
      <div className="flex -space-x-2">
        {Array.from({ length: visible }).map((_, i) => (
          <div
            key={i}
            className={`w-7 h-7 rounded-full ring-2 ring-surface flex items-center justify-center text-3xs font-semibold ${
              AVATAR_TONES[i % AVATAR_TONES.length]
            }`}
            aria-hidden
          >
            <Users size={12} strokeWidth={2} />
          </div>
        ))}
      </div>
      {overflow > 0 && (
        <span className="ml-2 text-2xs text-warm-500 font-medium">
          +{overflow}
        </span>
      )}
    </div>
  );
}

function TripCard({
  trip,
  onOpen,
  onDelete,
}: {
  trip: Trip;
  onOpen: (id: string) => void;
  onDelete: (trip: Trip) => void;
}) {
  const isPast = trip.status === "past";
  return (
    <div
      onClick={() => onOpen(trip.id)}
      className="group card p-0 overflow-hidden flex items-stretch border border-warm-100/40 hover:border-warm-200/70 shadow-card hover:shadow-card-hover transition-all duration-300 cursor-pointer animate-fade-in"
    >
      {/* Hero image */}
      <div className="w-44 sm:w-60 h-36 sm:h-44 shrink-0 relative overflow-hidden">
        <img
          src={getDestinationImage(trip.destination)}
          alt={trip.destination}
          className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${
            isPast ? "grayscale-[35%]" : ""
          }`}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-transparent to-surface/10" />
      </div>

      {/* Details */}
      <div className="flex-1 p-5 sm:p-6 flex flex-col justify-between min-w-0">
        <div className="space-y-1.5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="font-serif text-xl sm:text-2xl text-warm-900 truncate">
                {formatTripTitle(trip.destination)}
              </h3>
              <p className="flex items-center gap-1.5 text-sm text-warm-500 mt-1">
                <MapPin size={13} className="text-brand-400 shrink-0" />
                <span className="truncate">{trip.destination}</span>
              </p>
            </div>

            {/* Status pill */}
            <span
              className={`pill shrink-0 ${
                isPast
                  ? "bg-warm-100 text-warm-500 border border-warm-200"
                  : "bg-brand-50 text-brand-600 border border-brand-100"
              }`}
            >
              {isPast ? "Past" : "Upcoming"}
            </span>
          </div>

          <p className="text-sm text-warm-600 font-serif italic">
            {formatDateRange(trip.startDate, trip.endDate)}
          </p>
        </div>

        {/* Footer: travelers + delete-on-hover */}
        <div className="flex items-center justify-between mt-3">
          <TravelerAvatars count={trip.travelers} />

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation(); // don't open the trip when deleting
              onDelete(trip);
            }}
            aria-label="Delete trip"
            className="opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity p-2 rounded-lg text-warm-400 hover:text-brand-600 hover:bg-brand-50 cursor-pointer"
          >
            <Trash2 size={16} strokeWidth={1.8} />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loaded, setLoaded] = useState(false);

  // Seed sample data on first load, then read all trips. localStorage is only
  // available client-side, so this runs after mount.
  useEffect(() => {
    seedSampleTripsIfEmpty();
    setTrips(getAllTrips());
    setLoaded(true);
  }, []);

  const handleOpen = (id: string) => router.push(`/trip/${id}`);

  const handleDelete = (trip: Trip) => {
    const confirmed = window.confirm(
      `Delete "${formatTripTitle(trip.destination)}"? This can't be undone.`
    );
    if (!confirmed) return;
    deleteTrip(trip.id);
    setTrips(getAllTrips());
  };

  const upcoming = trips.filter((t) => t.status === "upcoming");
  const past = trips.filter((t) => t.status === "past");

  return (
    <AppShell showChatPanel={false} showTopBar={false}>
      <div className="min-h-full px-6 sm:px-10 py-10 max-w-5xl mx-auto animate-fade-in">

        {/* ── Header ── */}
        <header className="flex items-start justify-between gap-4 mb-10">
          <div>
            <h1 className="font-serif text-4xl sm:text-5xl text-warm-900 leading-tight">
              Your trips
            </h1>
            <p className="text-sm text-warm-500 italic mt-2 font-serif">
              Where to next, {USER_FIRST_NAME}?
            </p>
          </div>
          <button
            type="button"
            onClick={() => router.push("/new")}
            className="flex items-center gap-2 py-3 px-5 rounded-xl bg-brand-500 text-white text-sm font-medium hover:bg-brand-600 active:scale-[0.99] transition-all duration-200 shadow-md hover:shadow-lg shrink-0"
          >
            <Plus size={16} strokeWidth={2} />
            <span>Plan a new trip</span>
          </button>
        </header>

        {/* Wait for client load before judging emptiness to avoid a flash. */}
        {loaded && (
          <div className="space-y-12">

            {/* ── Upcoming Trips ── */}
            <section>
              <div className="flex items-center gap-3 mb-5">
                <span className="section-label">Upcoming Trips</span>
                <span className="flex-1 h-px bg-warm-200" />
              </div>

              {upcoming.length > 0 ? (
                <div className="space-y-4">
                  {upcoming.map((trip) => (
                    <TripCard
                      key={trip.id}
                      trip={trip}
                      onOpen={handleOpen}
                      onDelete={handleDelete}
                    />
                  ))}
                </div>
              ) : (
                <div className="card border border-dashed border-warm-200 bg-surface/60 p-10 flex flex-col items-center text-center">
                  <Compass size={28} className="text-brand-300 mb-3" strokeWidth={1.5} />
                  <p className="text-sm text-warm-500 italic font-serif mb-4">
                    No adventures on the horizon yet.
                  </p>
                  <button
                    type="button"
                    onClick={() => router.push("/new")}
                    className="text-xs font-semibold tracking-editorial uppercase text-brand-500 hover:text-brand-600 transition-colors"
                  >
                    Plan your first trip →
                  </button>
                </div>
              )}
            </section>

            {/* ── Past Adventures ── */}
            <section>
              <div className="flex items-center gap-3 mb-5">
                <span className="section-label">Past Adventures</span>
                <span className="flex-1 h-px bg-warm-200" />
              </div>

              {past.length > 0 ? (
                <div className="space-y-4">
                  {past.map((trip) => (
                    <TripCard
                      key={trip.id}
                      trip={trip}
                      onOpen={handleOpen}
                      onDelete={handleDelete}
                    />
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center text-center py-12 px-6">
                  {/* Quiet illustration */}
                  <div className="w-16 h-16 rounded-full bg-warm-50 border border-warm-100 flex items-center justify-center mb-4">
                    <MapPin size={24} className="text-warm-300" strokeWidth={1.5} />
                  </div>
                  <p className="text-base text-warm-500 italic font-serif">
                    Your travel story starts here.
                  </p>
                </div>
              )}
            </section>

          </div>
        )}
      </div>
    </AppShell>
  );
}
