// Maps a destination string to a hero image. The rest of the app uses direct
// images.unsplash.com photo URLs (Unsplash's old `source.unsplash.com` random
// endpoint was discontinued), so we curate a few well-known spots and fall back
// to a generic warm travel photo for anything unrecognized.

const UNSPLASH = (id: string) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=80`;

// Keyed by a lowercase substring matched against the destination.
const DESTINATION_IMAGES: { match: string; url: string }[] = [
  { match: "amalfi", url: UNSPLASH("photo-1533165850316-fc4d65f3eb50") },
  { match: "positano", url: UNSPLASH("photo-1533165850316-fc4d65f3eb50") },
  { match: "tokyo", url: UNSPLASH("photo-1540959733332-eab4deabeeaf") },
  { match: "japan", url: UNSPLASH("photo-1540959733332-eab4deabeeaf") },
  { match: "kyoto", url: UNSPLASH("photo-1493976040374-85c8e12f0c0e") },
  { match: "paris", url: UNSPLASH("photo-1502602898657-3e91760cbb34") },
  { match: "france", url: UNSPLASH("photo-1502602898657-3e91760cbb34") },
  { match: "santorini", url: UNSPLASH("photo-1570077188670-e3a8d69ac5ff") },
  { match: "greece", url: UNSPLASH("photo-1570077188670-e3a8d69ac5ff") },
  { match: "mykonos", url: UNSPLASH("photo-1601581875309-fafbf2d3ed3a") },
  { match: "barcelona", url: UNSPLASH("photo-1583422409516-2895a77efded") },
  { match: "spain", url: UNSPLASH("photo-1583422409516-2895a77efded") },
  { match: "mallorca", url: UNSPLASH("photo-1571406384350-3a4f55ac48f8") },
  { match: "rome", url: UNSPLASH("photo-1552832230-c0197dd311b5") },
  { match: "florence", url: UNSPLASH("photo-1543429776-2782fc8e1acd") },
  { match: "venice", url: UNSPLASH("photo-1514890547357-a9ee288728e0") },
  { match: "italy", url: UNSPLASH("photo-1533165850316-fc4d65f3eb50") },
  { match: "nice", url: UNSPLASH("photo-1491166617655-0723a0999cfc") },
  { match: "capri", url: UNSPLASH("photo-1534445867742-43195f401b6c") },
  { match: "sorrento", url: UNSPLASH("photo-1533165850316-fc4d65f3eb50") },
];

// Generic warm coastal travel photo for unmatched destinations.
const FALLBACK_IMAGE = UNSPLASH("photo-1488646953014-85cb44e25828");

export function getDestinationImage(destination: string): string {
  const haystack = destination.toLowerCase();
  const hit = DESTINATION_IMAGES.find(({ match }) => haystack.includes(match));
  return hit ? hit.url : FALLBACK_IMAGE;
}
