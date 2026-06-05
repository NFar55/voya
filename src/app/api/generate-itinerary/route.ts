import { NextResponse } from "next/server";
import { buildDayPlans, type AiDay, type DayPlan } from "@/lib/itinerary";

// This route talks to a paid API and must run server-side so the API key never
// reaches the browser. Always dynamic — every trip is a fresh generation.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const DEFAULT_MODEL = "deepseek/deepseek-v4-pro";

interface GenerateRequest {
  destination?: string;
  startDate?: string;
  endDate?: string;
  travelers?: number;
  budget?: number;
  preferences?: string[];
}

/** Inclusive number of days between two ISO dates (clamped to 1–14). */
function tripLengthDays(startDate?: string, endDate?: string): number {
  const start = startDate ? new Date(startDate) : null;
  const end = endDate ? new Date(endDate) : null;
  if (!start || !end || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return 5; // Sensible default when dates are missing.
  }
  const diff = Math.abs(end.getTime() - start.getTime());
  const days = Math.ceil(diff / (1000 * 60 * 60 * 24)) + 1;
  return Math.min(Math.max(days, 1), 14);
}

function buildPrompt(req: GenerateRequest, numDays: number): string {
  const prefs = req.preferences?.length ? req.preferences.join(", ") : "none specified";
  return [
    `Plan a ${numDays}-day travel itinerary for: ${req.destination}.`,
    `Travelers: ${req.travelers ?? 2}. Total trip budget: about $${req.budget ?? 5000} USD.`,
    `Traveler preferences: ${prefs}.`,
    "",
    "Requirements:",
    `- Produce exactly ${numDays} day objects in the "days" array, in chronological order.`,
    "- Each day has 4 to 6 activities spread across morning, afternoon, and evening.",
    "- Activities must be real, well-known places or experiences at this destination.",
    "- lat/lng must be accurate real-world coordinates for each place.",
    "- timeLabel like \"9:30 AM\". duration like \"1.5 hrs\". rating is a string 4.3–5.0.",
    "- cost is one of: \"Free\", \"€\", \"€€\", \"€€€\", \"€€€€\" (reflecting relative price).",
    "- type is a short category like \"Dining\", \"Sightseeing\", \"Museum\", \"Hike\".",
    "- tags: 2-3 short labels, e.g. [\"€€\", \"⭐ 4.8 Rating\", \"🍽️ Seafood\"].",
    "- estimatedCost and maxBudget are whole USD numbers for the day's activities.",
    "- label is a short evocative title for the day, e.g. \"Old Town & Harbor Sunset\".",
    "- Honor any dietary or vibe preferences when choosing food and activities.",
  ].join("\n");
}

// Schema we tell the model to follow. response_format json_object keeps it parseable.
const SYSTEM_PROMPT = `You are an expert travel planner. Respond with ONLY a JSON object, no markdown, matching exactly:
{
  "days": [
    {
      "label": string,
      "estimatedCost": number,
      "maxBudget": number,
      "activities": [
        {
          "timeOfDay": "morning" | "afternoon" | "evening",
          "timeLabel": string,
          "title": string,
          "description": string,
          "rating": string,
          "cost": string,
          "duration": string,
          "type": string,
          "tags": string[],
          "lat": number,
          "lng": number
        }
      ]
    }
  ]
}`;

const TIME_OF_DAY = new Set(["morning", "afternoon", "evening"]);

/** Defensively coerce the model output into well-formed AiDay[]. Drops anything
 *  malformed rather than trusting the model blindly. */
function normalizeDays(raw: unknown): AiDay[] {
  const daysRaw = Array.isArray(raw)
    ? raw
    : Array.isArray((raw as { days?: unknown })?.days)
      ? (raw as { days: unknown[] }).days
      : [];

  const days: AiDay[] = [];
  for (const d of daysRaw) {
    const day = d as Record<string, unknown>;
    const activitiesRaw = Array.isArray(day?.activities) ? day.activities : [];
    const activities = activitiesRaw
      .map((a) => {
        const act = a as Record<string, unknown>;
        const timeOfDay = String(act.timeOfDay ?? "morning").toLowerCase();
        const lat = Number(act.lat);
        const lng = Number(act.lng);
        if (!act.title || Number.isNaN(lat) || Number.isNaN(lng)) return null;
        return {
          timeOfDay: (TIME_OF_DAY.has(timeOfDay) ? timeOfDay : "morning") as AiDay["activities"][number]["timeOfDay"],
          timeLabel: String(act.timeLabel ?? ""),
          title: String(act.title),
          description: String(act.description ?? ""),
          rating: String(act.rating ?? "4.6"),
          cost: String(act.cost ?? "€€"),
          duration: String(act.duration ?? "1 hr"),
          type: String(act.type ?? "Activity"),
          tags: Array.isArray(act.tags) ? act.tags.map(String) : [],
          lat,
          lng,
        };
      })
      .filter((a): a is AiDay["activities"][number] => a !== null);

    if (activities.length === 0) continue;
    days.push({
      label: String(day.label ?? "Day plan"),
      estimatedCost: Number(day.estimatedCost) || 0,
      maxBudget: Number(day.maxBudget) || Number(day.estimatedCost) || 0,
      activities,
    });
  }
  return days;
}

export async function POST(request: Request) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "OPENROUTER_API_KEY is not configured on the server." },
      { status: 500 }
    );
  }

  let body: GenerateRequest;
  try {
    body = (await request.json()) as GenerateRequest;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!body.destination?.trim()) {
    return NextResponse.json({ error: "destination is required." }, { status: 400 });
  }

  const numDays = tripLengthDays(body.startDate, body.endDate);
  const model = process.env.OPENROUTER_MODEL || DEFAULT_MODEL;

  let aiResponse: Response;
  try {
    aiResponse = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        // Optional OpenRouter attribution headers.
        "HTTP-Referer": "https://wanderer-journal.local",
        "X-Title": "Wanderer Journal",
      },
      body: JSON.stringify({
        model,
        response_format: { type: "json_object" },
        temperature: 0.8,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: buildPrompt(body, numDays) },
        ],
      }),
    });
  } catch (err) {
    return NextResponse.json(
      { error: `Failed to reach OpenRouter: ${(err as Error).message}` },
      { status: 502 }
    );
  }

  if (!aiResponse.ok) {
    const detail = await aiResponse.text().catch(() => "");
    return NextResponse.json(
      { error: `OpenRouter error (${aiResponse.status}): ${detail.slice(0, 500)}` },
      { status: 502 }
    );
  }

  const completion = (await aiResponse.json().catch(() => null)) as
    | { choices?: { message?: { content?: string } }[] }
    | null;
  const content = completion?.choices?.[0]?.message?.content;
  if (!content) {
    return NextResponse.json(
      { error: "Model returned an empty response." },
      { status: 502 }
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    // Some models wrap JSON in prose/fences — grab the first {...} block.
    const match = content.match(/\{[\s\S]*\}/);
    if (!match) {
      return NextResponse.json(
        { error: "Could not parse model output as JSON." },
        { status: 502 }
      );
    }
    try {
      parsed = JSON.parse(match[0]);
    } catch {
      return NextResponse.json(
        { error: "Could not parse model output as JSON." },
        { status: 502 }
      );
    }
  }

  const aiDays = normalizeDays(parsed);
  if (aiDays.length === 0) {
    return NextResponse.json(
      { error: "Model returned no usable days." },
      { status: 502 }
    );
  }

  const itinerary: DayPlan[] = buildDayPlans(aiDays, body.startDate || "");
  return NextResponse.json({ itinerary });
}
