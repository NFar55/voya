"use client";

import React, { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import AppShell from "@/components/layout/AppShell";
import { saveTrip, generateId, deriveStatus, type Trip } from "@/lib/trip-store";
import type { DayPlan } from "@/lib/itinerary";
import {
  MapPin,
  Calendar,
  Users,
  ChevronDown,
  ChevronUp,
  Plus,
  Minus,
  Shield,
  Sparkles,
  Search,
  Loader2,
} from "lucide-react";

// Predefined set of beautiful destinations for client-side autocomplete autocomplete suggestions
const SUGGESTED_DESTINATIONS = [
  "Positano, Italy",
  "Amalfi, Italy",
  "Ravello, Italy",
  "Sorrento, Italy",
  "Capri, Italy",
  "Rome, Italy",
  "Florence, Italy",
  "Venice, Italy",
  "Paris, France",
  "Nice, France",
  "Barcelona, Spain",
  "Mallorca, Spain",
  "Santorini, Greece",
  "Mykonos, Greece",
];

const VIBES = [
  { id: "relaxed", label: "Relaxed" },
  { id: "adventurous", label: "Adventurous" },
  { id: "foodie", label: "Foodie" },
  { id: "cultural", label: "Cultural" },
  { id: "nightlife", label: "Nightlife" },
  { id: "family", label: "Family" },
];

const DIETARY_NEEDS = [
  { id: "vegan", label: "Vegan" },
  { id: "vegetarian", label: "Vegetarian" },
  { id: "gluten-free", label: "Gluten-Free" },
  { id: "dairy-free", label: "Dairy-Free" },
  { id: "nut-free", label: "Nut-Free" },
];

const INTERESTS = [
  { id: "beaches", label: "Beaches & Coasts" },
  { id: "history", label: "History & Ruins" },
  { id: "food-wine", label: "Local Food & Wine" },
  { id: "active", label: "Active & Outdoors" },
  { id: "art", label: "Art & Architecture" },
  { id: "shopping", label: "Local Shopping" },
];

export default function TripSetupPage() {
  const router = useRouter();

  // ── Form State ──
  const [destination, setDestination] = useState("");
  const [destinationError, setDestinationError] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [filteredDestinations, setFilteredDestinations] = useState<string[]>([]);

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [travelers, setTravelers] = useState(2);
  const [budget, setBudget] = useState(5000);

  const [isPreferencesOpen, setIsPreferencesOpen] = useState(false);

  // Multi-select chip state lists
  const [selectedVibes, setSelectedVibes] = useState<string[]>([]);
  const [selectedDietary, setSelectedDietary] = useState<string[]>([]);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);

  // While the AI itinerary is generating we lock the form and show progress.
  const [isGenerating, setIsGenerating] = useState(false);

  const suggestionsRef = useRef<HTMLDivElement>(null);

  // ── Autocomplete Filtering ──
  useEffect(() => {
    if (destination.trim() === "") {
      setFilteredDestinations([]);
      return;
    }
    const filtered = SUGGESTED_DESTINATIONS.filter((item) =>
      item.toLowerCase().includes(destination.toLowerCase())
    );
    setFilteredDestinations(filtered);
  }, [destination]);

  // Click outside listener for autocomplete suggestions
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (suggestionsRef.current && !suggestionsRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // ── Handlers ──
  const handleDestinationSelect = (val: string) => {
    setDestination(val);
    setDestinationError("");
    setShowSuggestions(false);
  };

  const handleTravelerChange = (change: number) => {
    setTravelers((prev) => Math.max(1, prev + change));
  };

  const toggleChip = (
    id: string,
    list: string[],
    setList: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    if (list.includes(id)) {
      setList(list.filter((x) => x !== id));
    } else {
      setList([...list, id]);
    }
  };

  const formatBudget = (val: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(val);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isGenerating) return; // Guard against double-submit.

    // A destination is required — bail out and surface an inline error.
    const trimmedDestination = destination.trim();
    if (!trimmedDestination) {
      setDestinationError("Please enter a destination");
      return;
    }

    const id = generateId();
    const preferences = [...selectedVibes, ...selectedDietary, ...selectedInterests];
    const trip: Trip = {
      id,
      destination: trimmedDestination,
      startDate,
      endDate,
      travelers,
      budget,
      preferences,
      createdAt: new Date().toISOString(),
      status: deriveStatus(endDate),
    };

    // Ask the model to craft a real itinerary for this destination. If it fails
    // for any reason we still save the trip — the trip page falls back to its
    // built-in templates when no itinerary is attached.
    setIsGenerating(true);
    try {
      const res = await fetch("/api/generate-itinerary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          destination: trimmedDestination,
          startDate,
          endDate,
          travelers,
          budget,
          preferences,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { itinerary?: DayPlan[] };
        if (data.itinerary?.length) {
          trip.itinerary = data.itinerary;
        }
      } else {
        console.error("Itinerary generation failed:", await res.text());
      }
    } catch (err) {
      console.error("Itinerary generation error:", err);
    }

    saveTrip(trip);
    router.push(`/trip/${id}`);
  };

  return (
    <AppShell showChatPanel={true} chatMode="proactive" showTopBar={false}>
      <div className="min-h-full flex flex-col justify-between py-12 px-6 max-w-2xl mx-auto animate-fade-in relative z-10">

        {/* ── Top Header Section ── */}
        <div className="text-center mb-8">
          <h1 className="font-serif text-4xl sm:text-5xl text-warm-900 leading-tight">
            Where to?
          </h1>
          <p className="text-sm text-warm-500 italic mt-2.5 max-w-md mx-auto leading-relaxed">
            Design your perfect escape with intentional moments and effortless planning.
          </p>
        </div>

        {/* ── Main Setup Card ── */}
        <div className="card p-8 sm:p-10 border border-warm-100/50 shadow-lg bg-surface">
          <form onSubmit={handleSubmit} className="space-y-6">

            {/* 1. Destination Input */}
            <div className="relative">
              <label className="block text-2xs font-semibold tracking-editorial uppercase text-warm-500 mb-1.5">
                Destination
              </label>
              <div
                className={`relative flex items-center border-b transition-colors py-1 ${
                  destinationError
                    ? "border-brand-500 focus-within:border-brand-500"
                    : "border-warm-200 focus-within:border-brand-400"
                }`}
              >
                <Search size={18} className="text-warm-400 mr-2.5 shrink-0" />
                <input
                  type="text"
                  value={destination}
                  onChange={(e) => {
                    setDestination(e.target.value);
                    if (destinationError) setDestinationError("");
                    setShowSuggestions(true);
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  placeholder="e.g. Positano, Italy"
                  className="w-full bg-transparent font-serif italic text-lg sm:text-xl text-warm-900 placeholder:text-brand-300 focus:outline-none py-0.5"
                />
              </div>

              {/* Inline validation error */}
              {destinationError && (
                <p className="mt-1.5 text-2xs font-medium text-brand-600 animate-fade-in">
                  {destinationError}
                </p>
              )}

              {/* Autocomplete Suggestions Box */}
              {showSuggestions && filteredDestinations.length > 0 && (
                <div
                  ref={suggestionsRef}
                  className="absolute left-0 right-0 mt-1.5 bg-surface border border-warm-100 rounded-lg shadow-card-hover z-50 max-h-56 overflow-y-auto scrollbar-thin divide-y divide-warm-50/50"
                >
                  {filteredDestinations.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => handleDestinationSelect(item)}
                      className="w-full text-left px-4 py-3 text-sm text-warm-700 hover:bg-brand-50 hover:text-brand-700 transition-colors flex items-center gap-2"
                    >
                      <MapPin size={14} className="text-brand-400 shrink-0" />
                      <span>{item}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* 2 & 3. Side-by-Side Dates & Travelers Stepper */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

              {/* Date Range Picker */}
              <div>
                <label className="block text-2xs font-semibold tracking-editorial uppercase text-warm-500 mb-1.5">
                  Travel Dates
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <div className="relative flex items-center border-b border-warm-200 focus-within:border-brand-400 transition-colors py-1">
                    <Calendar size={14} className="text-warm-400 mr-1.5 shrink-0" />
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full bg-transparent text-xs text-warm-800 focus:outline-none cursor-pointer"
                      required
                    />
                  </div>
                  <div className="relative flex items-center border-b border-warm-200 focus-within:border-brand-400 transition-colors py-1">
                    <Calendar size={14} className="text-warm-400 mr-1.5 shrink-0" />
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      min={startDate}
                      className="w-full bg-transparent text-xs text-warm-800 focus:outline-none cursor-pointer"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Travelers Stepper */}
              <div>
                <label className="block text-2xs font-semibold tracking-editorial uppercase text-warm-500 mb-1.5">
                  Travelers
                </label>
                <div className="flex items-center justify-between border-b border-warm-200 py-1">
                  <div className="flex items-center text-warm-800 gap-2 font-sans text-sm sm:text-base">
                    <Users size={16} className="text-warm-400" />
                    <span>
                      {travelers} {travelers === 1 ? "Traveler" : "Travelers"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleTravelerChange(-1)}
                      disabled={travelers <= 1}
                      className="w-7 h-7 rounded-full border border-warm-200 flex items-center justify-center hover:bg-warm-50 active:bg-warm-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-warm-600"
                    >
                      <Minus size={12} strokeWidth={2} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTravelerChange(1)}
                      className="w-7 h-7 rounded-full border border-warm-200 flex items-center justify-center hover:bg-warm-50 active:bg-warm-100 transition-colors text-warm-600"
                    >
                      <Plus size={12} strokeWidth={2} />
                    </button>
                  </div>
                </div>
              </div>

            </div>

            {/* 4. Budget Slider */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-2xs font-semibold tracking-editorial uppercase text-warm-500">
                  Budget Range
                </label>
                <span className="font-serif text-brand-500 font-semibold text-base sm:text-lg">
                  {formatBudget(budget)}
                </span>
              </div>
              <input
                type="range"
                min="500"
                max="20000"
                step="500"
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                className="w-full h-1 bg-warm-100 rounded-lg appearance-none cursor-pointer accent-brand-500 focus:outline-none"
              />
              <div className="flex justify-between text-3xs text-warm-400 font-medium tracking-editorial uppercase mt-1">
                <span>$500</span>
                <span>$20,000</span>
              </div>
            </div>

            {/* 5. Preferences Accordion */}
            <div className="border-t border-warm-100 pt-4">
              <button
                type="button"
                onClick={() => setIsPreferencesOpen(!isPreferencesOpen)}
                className="w-full flex items-center justify-between text-2xs font-semibold tracking-editorial uppercase text-warm-500 hover:text-warm-800 transition-colors focus:outline-none"
              >
                <span>Travel Preferences</span>
                {isPreferencesOpen ? (
                  <ChevronUp size={14} className="text-warm-400" />
                ) : (
                  <ChevronDown size={14} className="text-warm-400" />
                )}
              </button>

              {isPreferencesOpen && (
                <div className="mt-5 space-y-5 animate-fade-in divide-y divide-warm-50/50">

                  {/* Vibe Selection */}
                  <div className="pt-2">
                    <h4 className="text-xs font-semibold text-warm-600 mb-2 font-sans">Vibe</h4>
                    <div className="flex flex-wrap gap-2">
                      {VIBES.map((v) => {
                        const isSelected = selectedVibes.includes(v.id);
                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => toggleChip(v.id, selectedVibes, setSelectedVibes)}
                            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all duration-200 cursor-pointer ${
                              isSelected
                                ? "bg-brand-500 border-brand-500 text-white shadow-sm"
                                : "bg-surface border-warm-200 text-warm-600 hover:bg-warm-50 hover:text-warm-800"
                            }`}
                          >
                            {v.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Dietary Needs */}
                  <div className="pt-4">
                    <h4 className="text-xs font-semibold text-warm-600 mb-2 font-sans">Dietary Needs</h4>
                    <div className="flex flex-wrap gap-2">
                      {DIETARY_NEEDS.map((d) => {
                        const isSelected = selectedDietary.includes(d.id);
                        return (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() => toggleChip(d.id, selectedDietary, setSelectedDietary)}
                            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all duration-200 cursor-pointer ${
                              isSelected
                                ? "bg-brand-500 border-brand-500 text-white shadow-sm"
                                : "bg-surface border-warm-200 text-warm-600 hover:bg-warm-50 hover:text-warm-800"
                            }`}
                          >
                            {d.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Interests */}
                  <div className="pt-4">
                    <h4 className="text-xs font-semibold text-warm-600 mb-2 font-sans">Interests</h4>
                    <div className="flex flex-wrap gap-2">
                      {INTERESTS.map((i) => {
                        const isSelected = selectedInterests.includes(i.id);
                        return (
                          <button
                            key={i.id}
                            type="button"
                            onClick={() => toggleChip(i.id, selectedInterests, setSelectedInterests)}
                            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all duration-200 cursor-pointer ${
                              isSelected
                                ? "bg-brand-500 border-brand-500 text-white shadow-sm"
                                : "bg-surface border-warm-200 text-warm-600 hover:bg-warm-50 hover:text-warm-800"
                            }`}
                          >
                            {i.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                </div>
              )}
            </div>

            {/* Build My Itinerary CTA Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isGenerating}
                className="w-full py-4 px-6 rounded-xl bg-brand-500 text-white font-medium tracking-editorial uppercase text-xs hover:bg-brand-600 active:scale-[0.99] transition-all duration-200 shadow-md hover:shadow-lg focus:outline-none disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isGenerating && <Loader2 size={14} className="animate-spin" />}
                {isGenerating ? "Crafting your itinerary…" : "Build my itinerary"}
              </button>
              <p className="text-2xs text-warm-400 italic text-center mt-3 font-serif">
                {isGenerating
                  ? "Our AI is designing your days — this can take a moment."
                  : "Crafting your escape with care."}
              </p>
            </div>

          </form>
        </div>

        {/* ── Quieter Invite Link & Bottom Badge Indicators ── */}
        <div className="mt-8 flex flex-col items-center gap-6">
          <button
            type="button"
            className="text-xs text-warm-500 font-medium hover:text-brand-500 transition-colors relative hover:underline decoration-1 decoration-warm-300 underline-offset-4 cursor-pointer"
            onClick={() => alert("Invite link copied to clipboard! Share it with your friends.")}
          >
            Invite friends to plan together
          </button>

          <div className="flex items-center gap-6 text-3xs font-semibold tracking-editorial uppercase text-warm-400/80">
            <div className="flex items-center gap-1.5">
              <Shield size={10} className="text-warm-300" />
              <span>Secure Data</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Sparkles size={10} className="text-warm-300" />
              <span>AI Powered</span>
            </div>
          </div>
        </div>

      </div>
    </AppShell>
  );
}
