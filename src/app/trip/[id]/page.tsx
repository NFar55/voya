"use client";

import React, { useState, useRef, useEffect, Suspense } from "react";
import dynamic from "next/dynamic";
import {
  useSearchParams,
  useRouter,
  usePathname,
  useParams,
} from "next/navigation";
import AppShell from "@/components/layout/AppShell";
import { getTripById, type Trip } from "@/lib/trip-store";
import { pickActivityImage, type Activity, type DayPlan } from "@/lib/itinerary";
import { GripVertical, Clock, Users, Wallet, Compass } from "lucide-react";

// Dynamically import the Leaflet map component to prevent SSR "window is not defined" error
const MapComponent = dynamic(() => import("@/components/map/MapComponent"), {
  ssr: false,
});

// ── TypeScript Types ──
// Activity / DayPlan are shared with the AI generator (see @/lib/itinerary).
interface DayTemplate {
  label: string;
  estimatedCost: number;
  maxBudget: number;
  activities: Omit<Activity, "id">[];
}

// ── 7 Highly Diversified Daily Templates (4-6 activities per day) ──
const DAILY_TEMPLATES: DayTemplate[] = [
  {
    label: "Sorrento Arrival & Cliff Walk",
    estimatedCost: 160,
    maxBudget: 220,
    activities: [
      {
        timeOfDay: "morning",
        timeLabel: "9:30 AM",
        title: "Tasso Square Morning Espresso",
        description: "Wake up with the locals at a historic outdoor café table overlooking Sorrento's energetic main plaza.",
        imageUrl: "https://images.unsplash.com/photo-1498804103079-a6351b050096?auto=format&fit=crop&w=600&q=80",
        rating: "4.7",
        cost: "€",
        duration: "1 hr",
        type: "Coffee",
        tags: ["€", "⭐ 4.7 Rating", "☕ Espresso"],
        lat: 40.6263,
        lng: 14.3757,
      },
      {
        timeOfDay: "morning",
        timeLabel: "10:30 AM",
        title: "San Francesco Cloister Walk",
        description: "Stroll through the 14th-century monastery cloisters decorated with climbing ivy and gothic archways.",
        imageUrl: "https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=600&q=80",
        rating: "4.8",
        cost: "Free",
        duration: "1.5 hrs",
        type: "Sightseeing",
        tags: ["Free", "⭐ 4.8 Rating", "🏛️ History"],
        lat: 40.6282,
        lng: 14.3735,
      },
      {
        timeOfDay: "afternoon",
        timeLabel: "1:00 PM",
        title: "Marina Grande Seafood Lunch",
        description: "Enjoy fresh morning catch right next to the colorful fishing nets at a family-run trattoria.",
        imageUrl: "https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=600&q=80",
        rating: "4.8",
        cost: "€€",
        duration: "1.5 hrs",
        type: "Dining",
        tags: ["€€", "⭐ 4.8 Rating", "🍽️ Seafood"],
        lat: 40.6288,
        lng: 14.3688,
      },
      {
        timeOfDay: "afternoon",
        timeLabel: "3:00 PM",
        title: "Sorrento Valley of the Mills",
        description: "Peer into the dramatic deep gorge containing overgrown stone remains of ancient flour mills.",
        imageUrl: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=600&q=80",
        rating: "4.6",
        cost: "Free",
        duration: "1 hr",
        type: "Landmark",
        tags: ["Free", "⭐ 4.6 Rating", "🌿 Ruins"],
        lat: 40.6247,
        lng: 14.3762,
      },
      {
        timeOfDay: "evening",
        timeLabel: "6:30 PM",
        title: "Sunset Terrace Limoncello Tasting",
        description: "Sip refreshing house-made citrus liqueur on a high cliff terrace as the sun goes down over the sea.",
        imageUrl: "https://images.unsplash.com/photo-1543007630-9710e4a00a20?auto=format&fit=crop&w=600&q=80",
        rating: "4.9",
        cost: "€€",
        duration: "1.5 hrs",
        type: "Tasting",
        tags: ["€€", "⭐ 4.9 Rating", "🍋 Sunset Views"],
        lat: 40.6285,
        lng: 14.3725,
      },
    ],
  },
  {
    label: "Pompeii Ruins & Pizza Making",
    estimatedCost: 230,
    maxBudget: 280,
    activities: [
      {
        timeOfDay: "morning",
        timeLabel: "8:30 AM",
        title: "Circumvesuviana Scenic Train",
        description: "Board the local train from Sorrento skirting Mount Vesuvius to reach the historic ruins of Pompeii.",
        imageUrl: "https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=600&q=80",
        rating: "4.5",
        cost: "€",
        duration: "1 hr",
        type: "Transit",
        tags: ["€", "⭐ 4.5 Rating", "🚆 Train Ride"],
        lat: 40.6248,
        lng: 14.3788,
      },
      {
        timeOfDay: "morning",
        timeLabel: "9:30 AM",
        title: "Pompeii Archaeological Park",
        description: "Step back in time with an expert archaeologist exploring villas, theaters, and preserved stone streets.",
        imageUrl: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=600&q=80",
        rating: "4.9",
        cost: "€€",
        duration: "3 hrs",
        type: "History",
        tags: ["€€", "⭐ 4.9 Rating", "🏛️ Ruins Tour"],
        lat: 40.7485,
        lng: 14.4820,
      },
      {
        timeOfDay: "afternoon",
        timeLabel: "1:00 PM",
        title: "Vesuvius Vineyard Organic Lunch",
        description: "Feast on local meats, cheeses, and legendary Lacryma Christi wines right in the shadow of Mount Vesuvius.",
        imageUrl: "https://images.unsplash.com/photo-1502082553048-f009c37129b9?auto=format&fit=crop&w=600&q=80",
        rating: "4.8",
        cost: "€€",
        duration: "2 hrs",
        type: "Wine Tasting",
        tags: ["€€", "⭐ 4.8 Rating", "🍇 Vineyard"],
        lat: 40.7925,
        lng: 14.4370,
      },
      {
        timeOfDay: "afternoon",
        timeLabel: "3:30 PM",
        title: "Sorrento Lemon Grove Stroll",
        description: "Walk under wooden pergolas packed with massive yellow lemons and breathe in the citrus-infused air.",
        imageUrl: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=600&q=80",
        rating: "4.7",
        cost: "€",
        duration: "1.5 hrs",
        type: "Sightseeing",
        tags: ["€", "⭐ 4.7 Rating", "🍋 Orchards"],
        lat: 40.6410,
        lng: 14.3905,
      },
      {
        timeOfDay: "evening",
        timeLabel: "7:00 PM",
        title: "Wood-Fired Pizza Cooking Class",
        description: "Roll out local dough and fire your own authentic pizza in a historic dome brick oven with a local pizzaiolo.",
        imageUrl: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=600&q=80",
        rating: "4.9",
        cost: "€€€",
        duration: "2.5 hrs",
        type: "Cooking Class",
        tags: ["€€€", "⭐ 4.9 Rating", "🍕 Hands-on"],
        lat: 40.6075,
        lng: 14.3680,
      },
    ],
  },
  {
    label: "Coastline Ferry & Positano Magic",
    estimatedCost: 280,
    maxBudget: 350,
    activities: [
      {
        timeOfDay: "morning",
        timeLabel: "9:00 AM",
        title: "Coastline Ferry to Positano",
        description: "Board the morning ferry and watch the dramatic cliffs and pastel villages rise out of the ocean.",
        imageUrl: "https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=600&q=80",
        rating: "4.7",
        cost: "€",
        duration: "1 hr",
        type: "Transit",
        tags: ["€", "⭐ 4.7 Rating", "🚢 Sea Cruise"],
        lat: 40.6300,
        lng: 14.3755,
      },
      {
        timeOfDay: "morning",
        timeLabel: "10:00 AM",
        title: "Santa Maria Assunta Byzantine Icon",
        description: "Visit the magnificent gold-dome church to admire the historic 12th-century Byzantine Black Madonna icon.",
        imageUrl: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=600&q=80",
        rating: "4.7",
        cost: "Free",
        duration: "1 hr",
        type: "Culture",
        tags: ["Free", "⭐ 4.7 Rating", "⛪ Cathedral"],
        lat: 40.6285,
        lng: 14.4849,
      },
      {
        timeOfDay: "afternoon",
        timeLabel: "12:30 PM",
        title: "Spiaggia Grande Sunbed Rest",
        description: "Relax under the famous orange and blue beach umbrellas and swim in the warm turquoise waters.",
        imageUrl: "https://images.unsplash.com/photo-1520175480921-4edfa2983e0f?auto=format&fit=crop&w=600&q=80",
        rating: "4.6",
        cost: "€€€",
        duration: "3.5 hrs",
        type: "Relaxation",
        tags: ["€€€", "⭐ 4.6 Rating", "🏖️ Sunbeds"],
        lat: 40.6280,
        lng: 14.4844,
      },
      {
        timeOfDay: "afternoon",
        timeLabel: "4:00 PM",
        title: "Positano Fashion Boutiques Stroll",
        description: "Browse narrow cliff paths lined with fine linen apparel, local handmade leather sandals, and pottery.",
        imageUrl: "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=600&q=80",
        rating: "4.7",
        cost: "€€",
        duration: "2 hrs",
        type: "Shopping",
        tags: ["€€", "⭐ 4.7 Rating", "🛍️ Fashion"],
        lat: 40.6290,
        lng: 14.4830,
      },
      {
        timeOfDay: "evening",
        timeLabel: "8:00 PM",
        title: "Romantic Dinner at La Sponda",
        description: "Dine inside a room lit only by 400 candles, enjoying fresh seafood and classical mandolin music.",
        imageUrl: "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=600&q=80",
        rating: "4.9",
        cost: "€€€€",
        duration: "2.5 hrs",
        type: "Fine Dining",
        tags: ["€€€€", "⭐ 4.9 Rating", "🕯️ Michelin"],
        lat: 40.6292,
        lng: 14.4846,
      },
    ],
  },
  {
    label: "Path of the Gods Hike & Praiano",
    estimatedCost: 110,
    maxBudget: 180,
    activities: [
      {
        timeOfDay: "morning",
        timeLabel: "8:00 AM",
        title: "Path of the Gods Cliffside Hike",
        description: "Embark on the legendary mountain trail high above the sea, passing towering cliffs and dynamic gorges.",
        imageUrl: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=600&q=80",
        rating: "5.0",
        cost: "Free",
        duration: "3.5 hrs",
        type: "Outdoor Hike",
        tags: ["Free", "⭐ 5.0 Rating", "🥾 Trekking"],
        lat: 40.6288,
        lng: 14.5385,
      },
      {
        timeOfDay: "afternoon",
        timeLabel: "12:30 PM",
        title: "Rustic Shepherd's Hut Lunch",
        description: "Recharge on fresh goat cheese, organic cherry tomatoes, and warm bread at an isolated mountain hut.",
        imageUrl: "https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=600&q=80",
        rating: "4.8",
        cost: "€",
        duration: "1.5 hrs",
        type: "Food",
        tags: ["€", "⭐ 4.8 Rating", "🧀 Rustic"],
        lat: 40.6322,
        lng: 14.5244,
      },
      {
        timeOfDay: "afternoon",
        timeLabel: "2:30 PM",
        title: "Nocelle Cliff Village Espresso",
        description: "Relax in the quiet, car-free mountain village of Nocelle with a strong espresso and sea views.",
        imageUrl: "https://images.unsplash.com/photo-1498804103079-a6351b050096?auto=format&fit=crop&w=600&q=80",
        rating: "4.7",
        cost: "€",
        duration: "1 hr",
        type: "Coffee",
        tags: ["€", "⭐ 4.7 Rating", "☕ Coffee"],
        lat: 40.6396,
        lng: 14.5176,
      },
      {
        timeOfDay: "afternoon",
        timeLabel: "4:00 PM",
        title: "Scenic Steps Down to Arienzo Beach",
        description: "Walk down 1,500 beautiful steps carved into the mountainside, framed by lemon trees and sea views.",
        imageUrl: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=600&q=80",
        rating: "4.6",
        cost: "Free",
        duration: "1.5 hrs",
        type: "Sightseeing",
        tags: ["Free", "⭐ 4.6 Rating", "🚶 Steps Walk"],
        lat: 40.6298,
        lng: 14.5020,
      },
      {
        timeOfDay: "evening",
        timeLabel: "7:00 PM",
        title: "Praiano Sunset Cocktails",
        description: "Bask in the warm twilight with an Aperol Spritz on a cliffside bar lounge in peaceful Praiano.",
        imageUrl: "https://images.unsplash.com/photo-1543007630-9710e4a00a20?auto=format&fit=crop&w=600&q=80",
        rating: "4.8",
        cost: "€€",
        duration: "1.5 hrs",
        type: "Drinks",
        tags: ["€€", "⭐ 4.8 Rating", "🍹 Sunset Spritz"],
        lat: 40.6120,
        lng: 14.5285,
      },
    ],
  },
  {
    label: "Paper Mills & Ravello Gardens",
    estimatedCost: 210,
    maxBudget: 280,
    activities: [
      {
        timeOfDay: "morning",
        timeLabel: "9:30 AM",
        title: "Amalfi Paper Museum Mill Tour",
        description: "Explore a fully functioning 13th-century water mill and learn how historic Amalfi cotton paper was pressed.",
        imageUrl: "https://images.unsplash.com/photo-1516483638261-f4dbaf036963?auto=format&fit=crop&w=600&q=80",
        rating: "4.7",
        cost: "€",
        duration: "1.5 hrs",
        type: "Museum",
        tags: ["€", "⭐ 4.7 Rating", "📜 Culture"],
        lat: 40.6382,
        lng: 14.6015,
      },
      {
        timeOfDay: "morning",
        timeLabel: "11:00 AM",
        title: "St. Andrew Cathedral & Crypt",
        description: "Climb the grand staircase to tour the 9th-century Roman Catholic cathedral and its golden mosaics.",
        imageUrl: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=600&q=80",
        rating: "4.8",
        cost: "€",
        duration: "1.5 hrs",
        type: "History",
        tags: ["€", "⭐ 4.8 Rating", "🏛️ Crypt"],
        lat: 40.6331,
        lng: 14.6028,
      },
      {
        timeOfDay: "afternoon",
        timeLabel: "1:00 PM",
        title: "Ravello Cathedral Square Lunch",
        description: "Dine on fresh Caprese paninis under stone pillars in the serene mountain square of Ravello.",
        imageUrl: "https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=600&q=80",
        rating: "4.7",
        cost: "€",
        duration: "1 hr",
        type: "Food",
        tags: ["€", "⭐ 4.7 Rating", "🥪 Lunch"],
        lat: 40.6496,
        lng: 14.6115,
      },
      {
        timeOfDay: "afternoon",
        timeLabel: "2:30 PM",
        title: "Villa Cimbrone Terrace of Infinity",
        description: "Stroll high cliffside pine paths that lead to the famous marble busts overlooking the azure sea.",
        imageUrl: "https://images.unsplash.com/photo-1502082553048-f009c37129b9?auto=format&fit=crop&w=600&q=80",
        rating: "4.9",
        cost: "€€",
        duration: "2 hrs",
        type: "Gardens",
        tags: ["€€", "⭐ 4.9 Rating", "🌿 Panorama"],
        lat: 40.6450,
        lng: 14.6118,
      },
      {
        timeOfDay: "afternoon",
        timeLabel: "5:00 PM",
        title: "Ravello Majolica Ceramic Studios",
        description: "Browse vibrant hand-painted clay plates and urns created in family studios for generations.",
        imageUrl: "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=600&q=80",
        rating: "4.6",
        cost: "€",
        duration: "1 hr",
        type: "Shopping",
        tags: ["€", "⭐ 4.6 Rating", "🎨 Art Studio"],
        lat: 40.6488,
        lng: 14.6105,
      },
      {
        timeOfDay: "evening",
        timeLabel: "7:30 PM",
        title: "Villa Rufolo Sunset Chamber Concert",
        description: "Enjoy classical chamber melodies floating over the illuminated cliffs at a sunset classical recital.",
        imageUrl: "https://images.unsplash.com/photo-1511192336575-5a79af67a629?auto=format&fit=crop&w=600&q=80",
        rating: "4.8",
        cost: "€€€",
        duration: "2 hrs",
        type: "Concert",
        tags: ["€€€", "⭐ 4.8 Rating", "🎼 Chamber"],
        lat: 40.6490,
        lng: 14.6112,
      },
    ],
  },
  {
    label: "Furore Fjord & Organic Cooking",
    estimatedCost: 220,
    maxBudget: 270,
    activities: [
      {
        timeOfDay: "morning",
        timeLabel: "9:30 AM",
        title: "Furore Fjord Scenic Bridge",
        description: "Gaze down into the dramatic gorge where emerald ocean waters lap a secret, hidden beach cove.",
        imageUrl: "https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=600&q=80",
        rating: "4.7",
        cost: "Free",
        duration: "1 hr",
        type: "Landmark",
        tags: ["Free", "⭐ 4.7 Rating", "🌉 Bridge View"],
        lat: 40.6212,
        lng: 14.5546,
      },
      {
        timeOfDay: "morning",
        timeLabel: "11:00 AM",
        title: "Emerald Grotto Sea Cave Boat Tour",
        description: "Take a wooden rowboat inside the sea cave to see stalactites and the glowing green subterranean lagoon.",
        imageUrl: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=600&q=80",
        rating: "4.6",
        cost: "€",
        duration: "1.5 hrs",
        type: "Boat Tour",
        tags: ["€", "⭐ 4.6 Rating", "🚣 Rowboat"],
        lat: 40.6150,
        lng: 14.5695,
      },
      {
        timeOfDay: "afternoon",
        timeLabel: "12:30 PM",
        title: "Organic Cliff Terrace Panini Lunch",
        description: "A fresh lunch of warm bread and lemon olive oil served on a cliff terrace under grape vines.",
        imageUrl: "https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=600&q=80",
        rating: "4.7",
        cost: "€€",
        duration: "1.5 hrs",
        type: "Food",
        tags: ["€€", "⭐ 4.7 Rating", "🥪 Terrace"],
        lat: 40.6240,
        lng: 14.5825,
      },
      {
        timeOfDay: "afternoon",
        timeLabel: "3:00 PM",
        title: "Amalfi Farm Organic Cooking Class",
        description: "Harvest herbs and make hand-rolled pasta from scratch at a beautiful 100-year-old cliffside farm.",
        imageUrl: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=600&q=80",
        rating: "4.9",
        cost: "€€€",
        duration: "3 hrs",
        type: "Cooking",
        tags: ["€€€", "⭐ 4.9 Rating", "👩‍🍳 Farm Cooking"],
        lat: 40.6295,
        lng: 14.5680,
      },
      {
        timeOfDay: "evening",
        timeLabel: "7:30 PM",
        title: "Historic Limoncello Cellar Tasting",
        description: "Learn historical distillation secrets and enjoy ice-cold tastings inside a converted stone cellar.",
        imageUrl: "https://images.unsplash.com/photo-1543007630-9710e4a00a20?auto=format&fit=crop&w=600&q=80",
        rating: "4.8",
        cost: "€",
        duration: "1 hr",
        type: "Tasting",
        tags: ["€", "⭐ 4.8 Rating", "🍋 Spirits"],
        lat: 40.6340,
        lng: 14.5980,
      },
    ],
  },
  {
    label: "Capri Gozzo Cruise & Farewell",
    estimatedCost: 530,
    maxBudget: 620,
    activities: [
      {
        timeOfDay: "morning",
        timeLabel: "9:00 AM",
        title: "Private Wooden Gozzo Boat Cruise",
        description: "Board a traditional high-end wooden Gozzo speedboat and set sail for the legendary island of Capri.",
        imageUrl: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=600&q=80",
        rating: "5.0",
        cost: "€€€€",
        duration: "4 hrs",
        type: "Private Cruise",
        tags: ["€€€€", "⭐ 5.0 Rating", "🛥️ Yacht Cruise"],
        lat: 40.5552,
        lng: 14.2405,
      },
      {
        timeOfDay: "morning",
        timeLabel: "11:30 AM",
        title: "Faraglioni Arch Sea Lagoon Swimming",
        description: "Plunge into deep turquoise waters and swim directly through the historic Faraglioni stone sea arch.",
        imageUrl: "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=600&q=80",
        rating: "4.9",
        cost: "Free",
        duration: "1 hr",
        type: "Outdoor Swim",
        tags: ["Free", "⭐ 4.9 Rating", "🏊 Swimming"],
        lat: 40.5419,
        lng: 14.2444,
      },
      {
        timeOfDay: "afternoon",
        timeLabel: "1:30 PM",
        title: "Capri Island Monte Solaro Chairlift",
        description: "Ride the single chairlift to the highest peak of Capri for unmatched 360-degree views of the entire gulf.",
        imageUrl: "https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=600&q=80",
        rating: "4.8",
        cost: "€€",
        duration: "2 hrs",
        type: "Sightseeing",
        tags: ["€€", "⭐ 4.8 Rating", "🚠 Chairlift View"],
        lat: 40.5545,
        lng: 14.2185,
      },
      {
        timeOfDay: "afternoon",
        timeLabel: "4:00 PM",
        title: "Villa San Michele Cliffside Gardens",
        description: "Wander historical Roman ruins and gardens built on a cliffside by Swedish writer Axel Munthe.",
        imageUrl: "https://images.unsplash.com/photo-1502082553048-f009c37129b9?auto=format&fit=crop&w=600&q=80",
        rating: "4.8",
        cost: "€",
        duration: "1.5 hrs",
        type: "Culture",
        tags: ["€", "⭐ 4.8 Rating", "🏛️ Gardens"],
        lat: 40.5570,
        lng: 14.2250,
      },
      {
        timeOfDay: "evening",
        timeLabel: "7:00 PM",
        title: "Capri Piazzetta Farewell Dinner",
        description: "Raise a celebratory glass and enjoy fresh ocean pasta at a tableside setting in Capri's main square.",
        imageUrl: "https://images.unsplash.com/photo-1543007630-9710e4a00a20?auto=format&fit=crop&w=600&q=80",
        rating: "4.9",
        cost: "€€€",
        duration: "2 hrs",
        type: "Dining",
        tags: ["€€€", "⭐ 4.9 Rating", "🥂 Farewell Dinner"],
        lat: 40.5505,
        lng: 14.2428,
      },
    ],
  },
];



// ── Dynamic Day & Date Generator (Any Trip Length) ──
const generateTripDays = (startStr: string, endStr: string): DayPlan[] => {
  const start = new Date(startStr);
  const end = new Date(endStr);
  const diffTime = Math.abs(end.getTime() - start.getTime());
  const numDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

  const days: DayPlan[] = [];

  for (let i = 0; i < numDays; i++) {
    const current = new Date(start);
    current.setDate(start.getDate() + i);

    const shortDay = current.toLocaleDateString("en-US", { weekday: "short" }); // "Mon"
    const month = current.toLocaleDateString("en-US", { month: "short" }); // "Oct"
    const dateNum = current.getDate(); // 12

    // Cycles dynamically through the 7 curated daily template blocks
    const template = DAILY_TEMPLATES[i % DAILY_TEMPLATES.length];

    days.push({
      day: i + 1,
      short: shortDay,
      date: `${month} ${dateNum}`,
      label: template.label,
      estimatedCost: template.estimatedCost,
      maxBudget: template.maxBudget,
      activities: template.activities.map((act, index) => ({
        ...act,
        id: `day-${i + 1}-act-${index + 1}`,
        // Override the template's hard-coded photo with a category-appropriate,
        // per-activity image (same logic the AI itineraries use).
        imageUrl: pickActivityImage(act, index),
      })),
    });
  }

  return days;
};

// ── Defaults (used when a stored trip is missing date fields) ──
const DEFAULT_DESTINATION = "Amalfi Coast Escape";
const DEFAULT_START = "2026-10-12";
const DEFAULT_END = "2026-10-18";

// Title-case a raw destination string and append "Escape" for the trip title.
const formatTripTitle = (destination: string): string => {
  const cleaned = destination.trim();
  if (!cleaned) return DEFAULT_DESTINATION;
  // Drop the country suffix ("Positano, Italy" → "Positano") for a tidy title.
  const primary = cleaned.split(",")[0].trim();
  return `${primary} Escape`;
};

const formatBudget = (val: number): string =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(val);

// ── Friendly fallback when the trip id doesn't resolve ──
function TripNotFound() {
  const router = useRouter();
  return (
    <AppShell showChatPanel={false} showTopBar={false}>
      <div className="min-h-full flex flex-col items-center justify-center text-center px-6 animate-fade-in">
        <div className="w-16 h-16 rounded-full bg-warm-50 border border-warm-100 flex items-center justify-center mb-5">
          <Compass size={26} className="text-brand-300" strokeWidth={1.5} />
        </div>
        <h1 className="font-serif text-3xl text-warm-900 mb-2">Trip not found</h1>
        <p className="text-sm text-warm-500 italic font-serif max-w-sm mb-6">
          We couldn&apos;t find this itinerary — it may have been deleted or the link
          is out of date.
        </p>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/")}
            className="py-3 px-5 rounded-xl border border-warm-200 text-warm-700 text-sm font-medium hover:bg-warm-50 transition-colors"
          >
            Back to your trips
          </button>
          <button
            type="button"
            onClick={() => router.push("/new")}
            className="py-3 px-5 rounded-xl bg-brand-500 text-white text-sm font-medium hover:bg-brand-600 transition-colors shadow-md"
          >
            Plan a new trip
          </button>
        </div>
      </div>
    </AppShell>
  );
}

// ── Sub-component: Main Dynamic Content ──
function TripPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const tripId = typeof params.id === "string" ? params.id : "";

  // Load the trip from localStorage (client-only). `undefined` = still loading,
  // `null` = not found.
  const [trip, setTrip] = useState<Trip | null | undefined>(undefined);
  useEffect(() => {
    setTrip(getTripById(tripId));
  }, [tripId]);

  // 1. URL search parameter sync for list/map toggle
  const activeView = (searchParams.get("view") as "list" | "map") || "list";

  const handleViewChange = (view: "list" | "map") => {
    const nextParams = new URLSearchParams(searchParams.toString());
    nextParams.set("view", view);
    router.push(`${pathname}?${nextParams.toString()}`);
  };

  // 2. Resolve display values from the stored trip (guarding bad/missing dates).
  const destination = trip?.destination ?? "";
  const tripTitle = destination ? formatTripTitle(destination) : DEFAULT_DESTINATION;

  const startParam = trip?.startDate || DEFAULT_START;
  const endParam = trip?.endDate || DEFAULT_END;
  const startValid = !Number.isNaN(new Date(startParam).getTime());
  const endValid = !Number.isNaN(new Date(endParam).getTime());
  const tripStart = startValid ? startParam : DEFAULT_START;
  const tripEnd =
    endValid && new Date(endParam) >= new Date(tripStart) ? endParam : tripStart;

  const travelers = Math.max(1, trip?.travelers || 2);
  const budget = Math.max(0, trip?.budget || 5000);

  // 3. Prefer the AI-generated itinerary saved with the trip; fall back to the
  //    built-in templates for seeded/legacy trips (or if generation failed).
  const tripDays =
    trip?.itinerary && trip.itinerary.length > 0
      ? trip.itinerary
      : generateTripDays(tripStart, tripEnd);

  // Compact trip summary handed to the Travel Assistant so it can answer
  // questions grounded in this specific itinerary.
  const tripContext = [
    `Destination: ${destination || tripTitle}`,
    `Dates: ${tripStart} to ${tripEnd}`,
    `Travelers: ${travelers}. Budget: $${budget}.`,
    `Preferences: ${trip?.preferences?.length ? trip.preferences.join(", ") : "none specified"}.`,
    "Itinerary:",
    ...tripDays.map((d) => {
      const acts = d.activities
        .map((a) => `${a.timeLabel} ${a.title} (${a.type}, ${a.cost})`)
        .join("; ");
      return `Day ${d.day} (${d.short}, ${d.date}) — ${d.label}: ${acts}`;
    }),
  ].join("\n");

  // Dynamic Day Tab Selection state
  const [activeDay, setActiveDay] = useState(1);
  const currentDayPlan = tripDays.find((d) => d.day === activeDay) || tripDays[0];

  // 4. Currently selected pin / carousel card. Persists across renders, clears on day change or map-background click.
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);

  // 5. Track which map pin is currently hovered for the premium micro-tooltip
  const [hoveredActivityId, setHoveredActivityId] = useState<string | null>(null);

  const carouselRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});

  // Clear selection whenever the user switches days
  useEffect(() => {
    setSelectedActivityId(null);
  }, [activeDay]);

  // Center horizontally on selected carousel card
  const handleSelectActivity = (id: string) => {
    setSelectedActivityId(id);
    const element = cardRefs.current[id];
    if (element && carouselRef.current) {
      const container = carouselRef.current;
      const elementOffset = element.offsetLeft;
      const elementWidth = element.offsetWidth;
      const containerWidth = container.offsetWidth;

      container.scrollTo({
        left: elementOffset - (containerWidth / 2) + (elementWidth / 2),
        behavior: "smooth",
      });
    }
  };

  // Progress percentage calculation
  const progressPercent = Math.min(
    100,
    (currentDayPlan.estimatedCost / currentDayPlan.maxBudget) * 100
  );

  // Group activities by timeSlot for clean list-view sections
  const groupedActivities = currentDayPlan.activities.reduce((acc, act) => {
    if (!acc[act.timeOfDay]) {
      acc[act.timeOfDay] = [];
    }
    acc[act.timeOfDay]!.push(act);
    return acc;
  }, {} as { [key in "morning" | "afternoon" | "evening"]?: Activity[] });

  // ── Loading / not-found gates (after all hooks, to keep hook order stable) ──
  if (trip === undefined) {
    return (
      <div className="flex h-screen items-center justify-center bg-surface-page text-warm-500 font-sans text-sm gap-2">
        <Clock size={16} className="animate-spin text-brand-500" />
        <span>Loading your itinerary...</span>
      </div>
    );
  }
  if (trip === null) {
    return <TripNotFound />;
  }

  return (
    <AppShell
      showChatPanel={true}
      showTopBar={true}
      tripName={tripTitle}
      showViewToggle={true}
      activeView={activeView}
      onViewChange={handleViewChange}
      tripContext={tripContext}
    >
      <div className="flex flex-col h-full bg-surface-page">

        {/* ── Trip Summary Bar (destination, travelers & budget) ── */}
        <div className="flex items-center justify-between gap-4 px-8 py-3 border-b border-warm-100 bg-surface shrink-0">
          <div className="min-w-0">
            <span className="text-2xs font-semibold tracking-editorial uppercase text-warm-400 block">
              Itinerary
            </span>
            <h2 className="font-serif italic text-lg text-warm-900 truncate">
              {tripTitle}
            </h2>
          </div>
          <div className="flex items-center gap-5 shrink-0 text-sm">
            <div className="flex items-center gap-1.5 text-warm-600">
              <Users size={15} className="text-warm-400" />
              <span>
                {travelers} {travelers === 1 ? "Traveler" : "Travelers"}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-warm-600">
              <Wallet size={15} className="text-warm-400" />
              <span>
                <span className="font-semibold text-brand-500">
                  {formatBudget(budget)}
                </span>{" "}
                budget
              </span>
            </div>
          </div>
        </div>

        {/* ── Dynamic Day Tabs (dates driven by the chosen range) ── */}
        <div className="flex items-center gap-1 border-b border-warm-200 px-8 bg-surface shrink-0 overflow-x-auto scrollbar-thin">
          {tripDays.map(({ day, short, date }) => {
            const isActive = activeDay === day;
            return (
              <button
                key={day}
                onClick={() => setActiveDay(day)}
                className={`px-5 py-3 text-sm font-medium transition-colors relative cursor-pointer shrink-0 ${
                  isActive
                    ? "text-brand-500 font-semibold"
                    : "text-warm-400 hover:text-warm-600"
                }`}
              >
                <span className="text-2xs tracking-editorial uppercase block">
                  Day {day}
                </span>
                <span className="block mt-0.5 whitespace-nowrap">
                  {short}, {date}
                </span>
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-500 rounded-t-full" />
                )}
              </button>
            );
          })}
        </div>

        {/* ── Dynamic Main Canvas Area ── */}
        <div className="flex-1 overflow-y-auto min-h-0 scrollbar-thin">

          {activeView === "list" ? (
            /* ── VIEW A: LIST VIEW (Grouped by time-of-day) ── */
            <div className="px-8 py-8 max-w-3xl mx-auto space-y-8 animate-fade-in">
              {(["morning", "afternoon", "evening"] as const).map((timeSlot) => {
                const slotActivities = groupedActivities[timeSlot];
                if (!slotActivities || slotActivities.length === 0) return null;

                return (
                  <section key={timeSlot} className="space-y-4">
                    {/* Time Slot Divider (Morning, Afternoon, Evening) */}
                    <div className="flex items-center gap-3 mb-2">
                      <span className="section-label">{timeSlot}</span>
                      <span className="flex-1 h-px bg-warm-200" />
                    </div>

                    {/* Activities List Cards */}
                    {slotActivities.map((act) => (
                      <div
                        key={act.id}
                        className="card p-0 overflow-hidden flex items-stretch border border-warm-100/30 hover:border-warm-200/50 shadow-card"
                      >
                        {/* Drag Handle Column */}
                        <div className="w-9 shrink-0 flex items-center justify-center border-r border-warm-100/50 text-warm-300/80 bg-warm-50/20">
                          <GripVertical size={16} strokeWidth={1.8} />
                        </div>

                        {/* Card Image Area */}
                        <div className="w-36 sm:w-44 h-32 shrink-0 relative overflow-hidden">
                          <img
                            src={act.imageUrl}
                            alt={act.title}
                            className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                          />
                        </div>

                        {/* Card Content Details */}
                        <div className="flex-1 p-4 sm:p-5 flex flex-col justify-between min-w-0">
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <h3 className="text-base sm:text-lg font-serif text-warm-900 truncate">
                                {act.title}
                              </h3>
                              <span className="text-xs font-semibold text-brand-500 shrink-0">
                                {act.timeLabel}
                              </span>
                            </div>
                            <p className="text-sm text-warm-600 font-serif italic line-clamp-2">
                              &ldquo;{act.description}&rdquo;
                            </p>
                          </div>

                          {/* Pill Tags */}
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            <span className="pill text-brand-500 font-semibold">
                              {act.cost}
                            </span>
                            <span className="pill">⭐ {act.rating} Rating</span>
                            <span className="pill">⏱️ {act.duration}</span>
                            <span className="pill bg-warm-50 text-warm-600 border border-warm-200">
                              {act.type}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </section>
                );
              })}
            </div>
          ) : (
            /* ── VIEW B: MAP VIEW (Abstract Terrain Navigation) ── */
            <div className="h-full flex flex-col relative animate-fade-in">

              {/* Map Canvas Background Container */}
              <div className="flex-1 min-h-[350px] sm:min-h-[400px] relative bg-[#FDFBF7] overflow-hidden border-b border-warm-200">

                <MapComponent
                  activities={currentDayPlan.activities}
                  activeDay={activeDay}
                  selectedActivityId={selectedActivityId}
                  onSelectActivity={handleSelectActivity}
                  onMapBackgroundClick={() => setSelectedActivityId(null)}
                  hoveredActivityId={hoveredActivityId}
                  setHoveredActivityId={setHoveredActivityId}
                />

                {/* Floating "Itinerary Day Navigation" overlay card */}
                <div className="absolute top-5 left-5 bg-surface/95 backdrop-blur-sm border border-warm-100 shadow-card p-4 rounded-xl z-[1000] w-56 sm:w-64">
                  <div className="flex items-center justify-between border-b border-warm-100 pb-2 mb-2">
                    <h3 className="font-serif italic font-semibold text-warm-900">
                      Itinerary
                    </h3>
                    <div className="flex items-center gap-1">
                      <span className="text-3xs font-semibold text-warm-400 tracking-editorial uppercase">
                        Show All
                      </span>
                      <button className="w-6 h-3.5 bg-warm-200 rounded-full relative p-0.5 transition-colors focus:outline-none">
                        <span className="w-2.5 h-2.5 bg-surface rounded-full shadow-sm block translate-x-2.5 bg-brand-500" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1 text-xs max-h-56 overflow-y-auto scrollbar-thin">
                    {tripDays.map((d) => (
                      <button
                        key={d.day}
                        onClick={() => setActiveDay(d.day)}
                        className={`w-full flex items-center justify-between px-2 py-1.5 rounded-md text-left transition-colors cursor-pointer ${
                          activeDay === d.day
                            ? "bg-brand-550/10 bg-brand-50 text-brand-600 font-semibold"
                            : "text-warm-500 hover:bg-warm-50 hover:text-warm-800"
                        }`}
                      >
                        <span className="truncate pr-2">
                          Day {d.day}: {d.label}
                        </span>
                        <span className="text-3xs text-warm-400 shrink-0">
                          {d.short}, {d.date.split(" ")[1]}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

              </div>

              {/* Horizontal Scroll Carousel at the bottom of the map */}
              <div
                ref={carouselRef}
                className="bg-surface/50 border-b border-warm-200 py-4 flex overflow-x-auto gap-4 scrollbar-thin px-5 pb-6 shrink-0 snap-x"
              >
                {currentDayPlan.activities.map((act, index) => {
                  const isSelected = selectedActivityId === act.id;
                  return (
                    <div
                      key={act.id}
                      ref={(el) => {
                        cardRefs.current[act.id] = el;
                      }}
                      onClick={() => handleSelectActivity(act.id)}
                      className={`w-72 sm:w-80 shrink-0 snap-center rounded-xl bg-surface border shadow-card transition-all duration-300 cursor-pointer overflow-hidden ${
                        isSelected
                          ? "border-brand-500 ring-1 ring-brand-500 scale-[1.02] shadow-lg"
                          : "border-warm-100 hover:border-warm-200"
                      }`}
                    >
                      {/* Image header with time badge */}
                      <div className="h-36 sm:h-40 relative overflow-hidden">
                        <img
                          src={act.imageUrl}
                          alt={act.title}
                          className="w-full h-full object-cover"
                        />
                        <div className="bg-brand-500 text-white text-3xs font-semibold px-2.5 py-1 rounded-br-lg absolute top-0 left-0 tracking-editorial uppercase">
                          {act.timeLabel}
                        </div>
                      </div>

                      {/* Details block */}
                      <div className="p-4 space-y-1 min-w-0">
                        <h4 className="font-serif text-sm sm:text-base text-warm-900 truncate">
                          {index + 1}. {act.title}
                        </h4>
                        <p className="text-xs text-warm-500 line-clamp-2 italic font-sans leading-relaxed">
                          &ldquo;{act.description}&rdquo;
                        </p>

                        <div className="flex flex-wrap gap-1 pt-2">
                          <span className="bg-warm-50 text-warm-600 border border-warm-100 text-3xs tracking-editorial uppercase px-2 py-0.5 rounded-md font-semibold">
                            {act.type}
                          </span>
                          <span className="bg-brand-50 text-brand-600 border border-brand-100 text-3xs tracking-editorial uppercase px-2 py-0.5 rounded-md font-semibold">
                            {act.cost}
                          </span>
                          <span className="bg-warm-50 text-warm-600 border border-warm-100 text-3xs tracking-editorial uppercase px-2 py-0.5 rounded-md font-semibold">
                            ⭐ {act.rating}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

            </div>
          )}

        </div>

        {/* ── Bottom Cost Tracker section ── */}
        <div className="flex items-center justify-between p-5 px-8 border-t border-warm-200 bg-surface shrink-0">
          <span className="text-xs tracking-editorial uppercase font-semibold text-warm-500">
            Day Total
          </span>
          <div className="flex items-center gap-4">
            <div className="w-36 sm:w-48 h-1.5 bg-warm-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-brand-500 rounded-full transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <span className="text-sm font-medium text-warm-800">
              Estimated Cost: <span className="text-brand-500 font-semibold">${currentDayPlan.estimatedCost}</span> / ${currentDayPlan.maxBudget}
            </span>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

// ── Primary Default Export wrapping in Suspense boundary ──
export default function DailySchedulePage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen items-center justify-center bg-surface-page text-warm-500 font-sans text-sm gap-2">
          <Clock size={16} className="animate-spin text-brand-500" />
          <span>Generating itinerary escape...</span>
        </div>
      }
    >
      <TripPageContent />
    </Suspense>
  );
}
