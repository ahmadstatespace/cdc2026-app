/** Shapes of the generated program.json (see scripts/scrape-program.mjs). */
export type DayId = 'mo' | 'tu' | 'we' | 'th' | 'fr';

export type Day = { id: DayId; name: string; short: string; date: string };

export type Role = 'Chair' | 'Co-Chair' | 'Organizer';

export type Session = {
  id: string;
  code: string;
  day: DayId;
  room: string;
  title: string;
  type: string;
  start: string | null;
  end: string | null;
  people: { r: Role; a: string; f: string }[];
  papers: string[];
  /** RI sessions and their interactive follow-up blocks point at each other. */
  linked?: string;
};

export type Paper = {
  id: string;
  code: string;
  s: string;
  start: string | null;
  end: string | null;
  title: string;
  authors: { a: string; f: string }[];
  kw: string[];
  abs: string;
};

export type Program = {
  meta: {
    version: number;
    hash: string;
    generatedAt: string;
    sourceUpdated: string | null;
    source: string;
  };
  days: Day[];
  sessions: Session[];
  papers: Paper[];
  authors: Record<string, { n: string }>;
  keywords: Record<string, string>;
};

/** Organizer-editable content (assets/data/info.json). */
export type Announcement = {
  id: string;
  title: string;
  body: string;
  level?: 'info' | 'important';
  postedAt?: string;
};

export type ConferenceEvent = {
  id: string;
  day: string; // YYYY-MM-DD
  start: string; // HH:MM (Honolulu time)
  end: string;
  title: string;
  location: string;
  kind: 'social' | 'break' | 'meal' | 'outreach' | 'ceremony' | 'special';
  note?: string;
  url?: string;
};

export type Person = { name: string; affiliation: string; role?: string; photo?: string };

export type Place = {
  id: string;
  name: string;
  category: 'cafe' | 'restaurant' | 'bar' | 'treat' | 'essentials';
  cuisine: string;
  neighborhood: string;
  address: string;
  lat: number;
  lng: number;
  walkMin: number | null;
  price: string;
  blurb: string;
  tip?: string;
  reservations?: boolean;
};

export type Room = { name: string; building: string; floor?: string; note?: string };

export type Info = {
  version: number;
  updatedAt: string;
  conference: {
    name: string;
    shortName: string;
    dates: string;
    city: string;
    website: string;
    programUrl: string;
  };
  announcements: Announcement[];
  wifi: { network: string | null; password: string | null; note: string };
  venue: {
    name: string;
    address: string;
    phone: string;
    lat: number;
    lng: number;
    image?: string;
    blurb: string;
    mapUrl?: string | null;
    rooms: Room[];
  };
  events: ConferenceEvent[];
  plenaries: (Person & { sessionId: string; label?: string; bio?: string })[];
  committee: Person[];
  programCommittee: Person[];
  sponsors: { tier: string; name: string; logo?: string; blurb: string; url?: string }[];
  places: Place[];
  travel: {
    airport: string;
    transport: { name: string; detail: string; price?: string }[];
    tips: { title: string; body: string }[];
    weather: { title: string; body: string };
    phrases: { word: string; meaning: string }[];
  };
  explore: { name: string; blurb: string; image?: string }[];
  sessionTypeNotes?: Record<string, string>;
  /** Author ids whose photo must not be shown (opt-out requests). */
  photoOptOut?: string[];
  /** Who to contact to remove a photo, e.g. an email address. */
  photoRemovalContact?: string | null;
};
