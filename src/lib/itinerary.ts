// ── Shared itinerary types & helpers ──
// These types describe a generated daily itinerary. They are shared between the
// trip page (which renders them) and the /api/generate-itinerary route (which
// builds them from the AI model's response), so the shape stays in one place.

export type TimeOfDay = "morning" | "afternoon" | "evening";

export interface Activity {
  id: string;
  timeOfDay: TimeOfDay;
  timeLabel: string; // "9:30 AM"
  title: string;
  description: string;
  imageUrl: string;
  rating: string; // "4.7"
  cost: string; // "Free" | "€" | "€€" | "€€€" | "€€€€"
  duration: string; // "1.5 hrs"
  type: string; // "Dining", "Sightseeing", …
  tags: string[];
  lat: number;
  lng: number;
}

export interface DayPlan {
  day: number;
  short: string; // "Mon"
  date: string; // "Oct 12"
  label: string;
  activities: Activity[];
  estimatedCost: number;
  maxBudget: number;
}

/** The lighter, date-agnostic shape the AI model returns for a single day.
 *  Dates, ids and images are filled in server-side by {@link buildDayPlans}. */
export interface AiActivity {
  timeOfDay: TimeOfDay;
  timeLabel: string;
  title: string;
  description: string;
  rating: string;
  cost: string;
  duration: string;
  type: string;
  tags: string[];
  lat: number;
  lng: number;
}

export interface AiDay {
  label: string;
  estimatedCost: number;
  maxBudget: number;
  activities: AiActivity[];
}

// ── Activity imagery ──
// Each activity gets a *category-appropriate* photo. We classify the activity by
// keyword (its type/title/tags) into a category, map that category to a set of
// Unsplash-style search keywords, and build a LoremFlickr URL from them.
//
// Why LoremFlickr and not source.unsplash.com? Unsplash discontinued the
// `source.unsplash.com/featured/?keywords` endpoint (it now returns HTTP 503),
// so it can no longer serve keyword-based images. LoremFlickr is the working,
// no-API-key, keyword-based equivalent: loremflickr.com/<w>/<h>/<keywords>.
// A `?lock=<seed>` derived from the activity makes the choice stable per card
// while still giving each activity a different photo.

const CATEGORY_QUERIES: { keywords: string[]; query: string }[] = [
  // More specific categories first; the broad "landmark" catch-all is last.
  { keywords: ["museum", "gallery", "exhibit"], query: "museum,gallery,interior" },
  { keywords: ["cathedral", "church", "basilica", "temple", "shrine", "monastery", "cloister", "chapel", "mosque"], query: "cathedral,church,architecture" },
  { keywords: ["concert", "music", "fado", "opera", "theater", "theatre", "performance", "show", "live"], query: "concert,performance,music" },
  { keywords: ["coffee", "espresso", "café", "cafe", "breakfast"], query: "cafe,coffee" },
  { keywords: ["cocktail", "drinks", "bar", "spritz", "aperitivo", "limoncello", "tasting", "cellar"], query: "cocktail,bar,drinks" },
  { keywords: ["wine", "vineyard", "winery"], query: "vineyard,wine" },
  { keywords: ["dining", "dinner", "lunch", "food", "seafood", "restaurant", "trattoria", "pizza", "pasta", "cooking", "tapas", "panini", "meal"], query: "food,restaurant,cuisine" },
  { keywords: ["hike", "trek", "trail", "hiking", "mountain", "gorge", "outdoor"], query: "hiking,trail,mountain" },
  { keywords: ["beach", "coast", "swim", "lagoon", "seaside", "shore", "sunbed", "spiaggia"], query: "beach,coast,sea" },
  { keywords: ["garden", "gardens", "park", "botanical", "grove", "orchard"], query: "garden,park,nature" },
  { keywords: ["viewpoint", "panorama", "panoramic", "miradouro", "overlook", "vista", "lookout", "sunset", "skyline", "terrace"], query: "panorama,viewpoint,scenic" },
  { keywords: ["ferry", "boat", "cruise", "yacht", "sail", "harbor", "harbour", "grotto"], query: "boat,harbor,coast" },
  { keywords: ["train", "transit", "transfer", "tram", "metro", "funicular", "chairlift"], query: "tram,cityscape,travel" },
  { keywords: ["market", "shopping", "boutique", "bazaar", "ceramic", "studio"], query: "market,street,shopping" },
  { keywords: ["culture", "cultural", "art", "craft", "mosaic", "icon"], query: "art,culture,heritage" },
  { keywords: ["walk", "stroll", "neighborhood", "neighbourhood", "old town", "quarter", "district", "village"], query: "oldtown,street,architecture" },
  { keywords: ["landmark", "monument", "arch", "tower", "palace", "castle", "fort", "ruins", "archaeolog", "sightseeing", "square", "plaza", "piazza", "praça", "bridge", "cathedral"], query: "landmark,architecture,monument" },
];

// Generic scenic keywords when nothing else matches.
const FALLBACK_QUERY = "travel,landscape,scenic";

/** Stable non-negative hash of a string → used as the LoremFlickr `lock` seed
 *  so each activity reliably gets the same (but distinct) photo. */
function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

/** Map an activity to a category-appropriate, per-activity image URL. */
export function pickActivityImage(
  activity: Pick<AiActivity, "type" | "title" | "tags">,
  index: number
): string {
  const haystack = [activity.type, activity.title, ...(activity.tags ?? [])]
    .join(" ")
    .toLowerCase();

  const match = CATEGORY_QUERIES.find((entry) =>
    entry.keywords.some((kw) => haystack.includes(kw))
  );
  const query = match?.query ?? FALLBACK_QUERY;

  // Seed from the title (unique per activity) so two same-category stops on the
  // same day still get different photos; fall back to the index if title-less.
  const seed = hashString(activity.title || `act-${index}`);
  return `https://loremflickr.com/800/600/${query}?lock=${seed}`;
}

/** Parse a "yyyy-mm-dd" string as a *local* date. Using `new Date(str)` would
 *  parse it as UTC midnight, which renders as the previous day in negative-offset
 *  timezones — hence the manual component parse. */
function parseLocalDate(isoDate: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  if (!match) return null;
  const [, y, m, d] = match;
  return new Date(Number(y), Number(m) - 1, Number(d));
}

/** Turn the AI's date-agnostic days into full DayPlans: assign real dates from
 *  the trip's start date, stable ids, and a working image per activity. */
export function buildDayPlans(aiDays: AiDay[], startDate: string): DayPlan[] {
  const start = parseLocalDate(startDate);

  return aiDays.map((aiDay, dayIndex) => {
    let short = "";
    let date = "";
    if (start) {
      const current = new Date(start);
      current.setDate(start.getDate() + dayIndex);
      short = current.toLocaleDateString("en-US", { weekday: "short" });
      const month = current.toLocaleDateString("en-US", { month: "short" });
      date = `${month} ${current.getDate()}`;
    }

    return {
      day: dayIndex + 1,
      short,
      date,
      label: aiDay.label,
      estimatedCost: aiDay.estimatedCost,
      maxBudget: aiDay.maxBudget,
      activities: aiDay.activities.map((act, actIndex) => ({
        ...act,
        id: `day-${dayIndex + 1}-act-${actIndex + 1}`,
        imageUrl: pickActivityImage(act, actIndex),
      })),
    };
  });
}
