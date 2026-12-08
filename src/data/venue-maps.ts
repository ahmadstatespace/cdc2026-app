/**
 * Redrawn floor plans of the CDC 2026 venue (Hilton Hawaiian Village), traced from the
 * official hotel plans and simplified for a phone screen. Layouts keep what is next to
 * what; sizes are schematic. Coordinates are in each plan's own viewBox.
 */

export type PlanId = 'resort' | 'midpac' | 'tapa' | 'kalia' | 'exhibits';

type Box = { x: number; y: number; w: number; h: number };

export type PlanShape =
  /** A bookable room. `name` is its full name ("South Pacific 1"), `label` what fits on the plan. */
  | ({ t: 'room'; id: string; name: string; label: string[] } & Box)
  /** Lobbies, lounges and outdoor areas. */
  | ({ t: 'space'; id: string; name: string; label: string[]; tone: 'lounge' | 'outdoor' | 'lobby'; vertical?: boolean } & Box)
  /** Exhibitor booths and registration desks. */
  | ({ t: 'booth'; id: string; label: string[]; tone?: 'registration' } & Box)
  /** Small markers: elevators, escalators, restrooms, coffee, registration. */
  | { t: 'poi'; kind: PoiKind; x: number; y: number }
  /** Group captions ("South Pacific") and road names. */
  | { t: 'caption'; text: string[]; x: number; y: number; size?: number; vertical?: boolean; muted?: boolean }
  /** "Continues to…" arrows at the edge of a plan. */
  | { t: 'link'; text: string; x: number; y: number; to?: PlanId }
  /** Resort map: buildings, a numbered pin for CDC venues, and where tapping goes. */
  | ({ t: 'building'; id: string; name: string; label: string[]; pin?: number; to?: PlanId; vertical?: boolean } & Box)
  /** Resort map: free-form scenery (ocean, lagoon, lawn, pools, roads). */
  | { t: 'scenery'; kind: 'ocean' | 'lagoon' | 'beach' | 'lawn' | 'pool' | 'road' | 'garden'; d: string };

export type PoiKind = 'elevator' | 'escalator' | 'restroom' | 'coffee' | 'registration';

export type Plan = {
  id: PlanId;
  title: string;
  short: string;
  where: string;
  how: string;
  width: number;
  height: number;
  /** Building footprint drawn under the rooms. */
  outline?: string;
  shapes: PlanShape[];
};

/* ------------------------------------------------------------------ helpers */

/** Scale (and optionally rotate a quarter-turn counterclockwise) a plan traced in source units. */
function projector(o: { W: number; sx: number; sy: number; ox?: number; oy?: number; ccw?: boolean }) {
  const ox = o.ox ?? 0;
  const oy = o.oy ?? 0;
  const box = (x: number, y: number, w: number, h: number): Box =>
    o.ccw
      ? { x: ox + y * o.sx, y: oy + (o.W - x - w) * o.sy, w: h * o.sx, h: w * o.sy }
      : { x: ox + x * o.sx, y: oy + y * o.sy, w: w * o.sx, h: h * o.sy };
  const pt = (x: number, y: number) => (o.ccw ? { x: ox + y * o.sx, y: oy + (o.W - x) * o.sy } : { x: ox + x * o.sx, y: oy + y * o.sy });
  const path = (pts: [number, number][]) =>
    pts.map(([x, y], i) => {
      const p = pt(x, y);
      return `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    }).join(' ') + ' Z';
  return { box, pt, path };
}

/* ------------------------------------------------- Mid-Pacific (6th floor) */

// Traced from the hotel plan (landscape), then turned so the Coral ballroom sits on top.
const mp = projector({ W: 860, sx: 0.857, sy: 0.74, oy: 22, ccw: true });

const MIDPAC: Plan = {
  id: 'midpac',
  title: 'Mid-Pacific Conference Center',
  short: 'Mid-Pacific',
  where: '6th floor',
  how: 'Most sessions are here. Take the elevators up to the 6th floor. Registration, exhibits and coffee are in the Coral Lounge.',
  width: 360,
  height: 22 + 860 * 0.74 + 6,
  outline: mp.path([
    [5, 7],
    [750, 7],
    [750, 128],
    [858, 128],
    [858, 348],
    [750, 348],
    [750, 413],
    [5, 413],
  ]),
  shapes: [
    { t: 'link', text: 'Kalia Tower · Kalia Executive Conference Center', ...mp.pt(876, 210), to: 'kalia' },
    // Nautilus
    { t: 'space', id: 'nautilusLounge', name: 'Nautilus Lounge', label: ['Nautilus Lounge'], tone: 'lounge', ...mp.box(753, 128, 44, 220) },
    { t: 'room', id: 'naut2', name: 'Nautilus 2', label: ['2'], ...mp.box(802, 160, 52, 46) },
    { t: 'room', id: 'naut1', name: 'Nautilus 1', label: ['1'], ...mp.box(802, 210, 52, 46) },
    { t: 'caption', text: ['Nautilus'], ...mp.pt(828, 300) },
    { t: 'poi', kind: 'restroom', ...mp.pt(775, 335) },
    // Coral ballroom
    { t: 'room', id: 'coral5', name: 'Coral 5', label: ['Coral 5'], ...mp.box(575, 100, 172, 112) },
    { t: 'room', id: 'coral4', name: 'Coral 4', label: ['Coral 4'], ...mp.box(575, 212, 172, 113) },
    { t: 'room', id: 'coral3', name: 'Coral 3', label: ['Coral 3'], ...mp.box(432, 100, 143, 225) },
    { t: 'room', id: 'coral1', name: 'Coral 1', label: ['Coral 1'], ...mp.box(327, 100, 105, 112) },
    { t: 'room', id: 'coral2', name: 'Coral 2', label: ['Coral 2'], ...mp.box(327, 212, 105, 113) },
    {
      t: 'space',
      id: 'coralLounge',
      name: 'Coral Lounge',
      label: ['Coral Lounge · exhibits & coffee'],
      tone: 'lounge',
      vertical: true,
      ...mp.box(282, 330, 465, 80),
    },
    { t: 'poi', kind: 'registration', ...mp.pt(372, 372) },
    { t: 'poi', kind: 'coffee', ...mp.pt(560, 392) },
    { t: 'poi', kind: 'restroom', ...mp.pt(380, 45) },
    // Lobby and elevators
    { t: 'space', id: 'coralLobby', name: 'Coral Lobby', label: ['Coral Lobby'], tone: 'lobby', ...mp.box(272, 100, 55, 225) },
    { t: 'poi', kind: 'elevator', ...mp.pt(292, 62) },
    { t: 'poi', kind: 'elevator', ...mp.pt(292, 372) },
    // South Pacific and Sea Pearl
    { t: 'room', id: 'sp1', name: 'South Pacific 1', label: ['1'], ...mp.box(196, 128, 60, 80) },
    { t: 'room', id: 'sp2', name: 'South Pacific 2', label: ['2'], ...mp.box(136, 128, 60, 80) },
    { t: 'room', id: 'sp3', name: 'South Pacific 3', label: ['3'], ...mp.box(76, 128, 60, 80) },
    { t: 'room', id: 'sp4', name: 'South Pacific 4', label: ['4'], ...mp.box(14, 128, 62, 80) },
    { t: 'caption', text: ['South', 'Pacific'], ...mp.pt(135, 60) },
    {
      t: 'space',
      id: 'spLounge',
      name: 'South Pacific Lounge',
      label: ['Lounge'],
      tone: 'lounge',
      vertical: true,
      ...mp.box(14, 208, 242, 42),
    },
    { t: 'room', id: 'pearl1', name: 'Sea Pearl 1', label: ['1'], ...mp.box(214, 252, 42, 48) },
    { t: 'room', id: 'pearl2', name: 'Sea Pearl 2', label: ['2'], ...mp.box(172, 252, 42, 48) },
    { t: 'room', id: 'pearl3', name: 'Sea Pearl 3', label: ['3'], ...mp.box(130, 252, 42, 48) },
    { t: 'room', id: 'pearl4', name: 'Sea Pearl 4', label: ['4'], ...mp.box(88, 252, 42, 48) },
    { t: 'poi', kind: 'restroom', ...mp.pt(50, 276) },
    { t: 'caption', text: ['Sea', 'Pearl'], ...mp.pt(150, 345) },
  ],
};

/* ------------------------------------------------------ Tapa (2nd floor) */

const tp = projector({ W: 1085, sx: 0.332, sy: 0.56, oy: -18 });

const TAPA: Plan = {
  id: 'tapa',
  title: 'Tapa Conference Center',
  short: 'Tapa',
  where: 'Tapa Tower · 2nd floor',
  how: 'From Rainbow Drive, take the escalator up to the Tapa ballrooms. About a 5-minute walk from the Mid-Pacific Conference Center. Afternoon coffee is also served in the Palace Lounge.',
  width: 360,
  height: 500,
  outline: tp.path([
    [150, 80],
    [745, 80],
    [745, 170],
    [1080, 170],
    [1080, 905],
    [10, 905],
    [10, 165],
    [150, 165],
  ]),
  shapes: [
    { t: 'caption', text: ['ʻIolani Suite'], ...tp.pt(445, 66) },
    ...[155, 217, 282, 347, 467, 550, 643].map((x, i) => {
      const w = [62, 65, 65, 58, 83, 93, 92][i];
      return { t: 'room' as const, id: `iolani${i + 1}`, name: `Iolani Suite ${i + 1}`, label: [String(i + 1)], ...tp.box(x, 90, w, 85) };
    }),
    { t: 'poi', kind: 'escalator', ...tp.pt(1040, 190) },
    { t: 'space', id: 'palaceLobby', name: 'Palace Lobby', label: ['Palace Lobby'], tone: 'lobby', ...tp.box(480, 175, 595, 138) },
    { t: 'room', id: 'tapa1', name: 'Tapa 1', label: ['Tapa 1'], ...tp.box(515, 315, 360, 187) },
    { t: 'room', id: 'tapa2', name: 'Tapa 2', label: ['Tapa 2'], ...tp.box(515, 502, 360, 193) },
    { t: 'room', id: 'tapa3', name: 'Tapa 3', label: ['Tapa 3'], ...tp.box(515, 695, 360, 170) },
    { t: 'space', id: 'palaceLounge', name: 'Palace Lounge', label: ['Palace', 'Lounge'], tone: 'lounge', ...tp.box(885, 315, 190, 285) },
    { t: 'poi', kind: 'coffee', ...tp.pt(980, 545) },
    {
      t: 'space',
      id: 'honoluluPrefunction',
      name: 'Honolulu Pre-function',
      label: ['Pre-function'],
      tone: 'lobby',
      vertical: true,
      ...tp.box(14, 170, 100, 275),
    },
    { t: 'poi', kind: 'elevator', ...tp.pt(235, 300) },
    { t: 'room', id: 'hon1', name: 'Honolulu 1', label: ['Honolulu', '1'], ...tp.box(195, 515, 165, 110) },
    { t: 'room', id: 'hon2', name: 'Honolulu 2', label: ['Honolulu', '2'], ...tp.box(195, 625, 165, 115) },
    { t: 'room', id: 'hon3', name: 'Honolulu 3', label: ['Honolulu', '3'], ...tp.box(195, 740, 165, 110) },
    {
      t: 'space',
      id: 'honoluluLanai',
      name: 'Honolulu Lanai',
      label: ['Honolulu Lanai'],
      tone: 'outdoor',
      vertical: true,
      ...tp.box(110, 480, 75, 420),
    },
  ],
};

/* ---------------------------------------------- Kalia Executive (Kalia Tower) */

const kl = projector({ W: 1180, sx: 0.305, sy: 0.52, oy: -24 });

const KALIA: Plan = {
  id: 'kalia',
  title: 'Kalia Executive Conference Center',
  short: 'Kalia',
  where: 'Kalia Tower',
  how: 'Connected to the Mid-Pacific Conference Center: walk past the Nautilus rooms into the Kalia Tower.',
  width: 360,
  height: 310,
  outline: kl.path([
    [20, 170],
    [330, 170],
    [330, 110],
    [1050, 110],
    [1050, 170],
    [1165, 170],
    [1165, 520],
    [985, 520],
    [985, 600],
    [180, 600],
    [180, 420],
    [20, 420],
  ]),
  shapes: [
    { t: 'link', text: 'Mid-Pacific Conference Center', ...kl.pt(750, 78), to: 'midpac' },
    { t: 'room', id: 'tiare', name: 'Tiare Suite', label: ['Tiare'], ...kl.box(612, 122, 80, 95) },
    { t: 'room', id: 'lehua', name: 'Lehua Suite', label: ['Lehua Suite'], ...kl.box(45, 180, 280, 140) },
    { t: 'room', id: 'kahili2', name: 'Kahili 2', label: ['Kahili', '2'], ...kl.box(190, 380, 145, 200) },
    { t: 'room', id: 'kahili1', name: 'Kahili 1', label: ['Kahili', '1'], ...kl.box(335, 380, 150, 200) },
    { t: 'room', id: 'hibiscus1', name: 'Hibiscus 1', label: ['Hibiscus', '1'], ...kl.box(685, 380, 150, 200) },
    { t: 'room', id: 'hibiscus2', name: 'Hibiscus 2', label: ['Hibiscus', '2'], ...kl.box(835, 380, 145, 200) },
    { t: 'room', id: 'ilima', name: 'Ilima Boardroom', label: ['Ilima'], ...kl.box(1030, 180, 125, 190) },
    { t: 'poi', kind: 'elevator', ...kl.pt(410, 300) },
    { t: 'poi', kind: 'elevator', ...kl.pt(590, 470) },
  ],
};

/* -------------------------------------------- Exhibits (Coral Lounge) */

const EXHIBITS: Plan = {
  id: 'exhibits',
  title: 'Exhibits & registration',
  short: 'Exhibits',
  where: 'Coral Lounge · Mid-Pacific, 6th floor',
  how: 'The Coral Lounge runs along Coral 2, 3 and 4. Registration is at the Coral 2 end; the exhibitor booths line both walls.',
  width: 360,
  height: 620,
  outline: 'M8 24 L352 24 L352 608 L8 608 Z',
  shapes: [
    { t: 'link', text: 'Pre-function · Nautilus Lounge', x: 180, y: 12, to: 'midpac' },
    { t: 'room', id: 'coral4', name: 'Coral 4', label: ['Coral 4'], x: 14, y: 30, w: 110, h: 180 },
    { t: 'room', id: 'coral3', name: 'Coral 3', label: ['Coral 3'], x: 14, y: 210, w: 110, h: 200 },
    { t: 'room', id: 'coral2', name: 'Coral 2', label: ['Coral 2'], x: 14, y: 410, w: 110, h: 192 },
    { t: 'space', id: 'coralLounge', name: 'Coral Lounge', label: ['Coral', 'Lounge'], tone: 'lounge', x: 130, y: 30, w: 216, h: 572 },
    { t: 'booth', id: 'b104', label: ['104', 'ZJU'], x: 140, y: 180, w: 66, h: 40 },
    { t: 'booth', id: 'b103', label: ['103', 'SIAM'], x: 140, y: 240, w: 66, h: 40 },
    { t: 'booth', id: 'b101', label: ['101–102', 'RTRC'], x: 140, y: 296, w: 66, h: 56 },
    { t: 'booth', id: 'reg', label: ['Registration'], tone: 'registration', x: 140, y: 490, w: 66, h: 90 },
    { t: 'booth', id: 'b109', label: ['109–111', 'Student', 'Demo'], x: 274, y: 190, w: 66, h: 84 },
    { t: 'booth', id: 'b107', label: ['107–108', 'MERL'], x: 274, y: 296, w: 66, h: 56 },
    { t: 'booth', id: 'b105', label: ['105–106', 'MathWorks'], x: 274, y: 370, w: 66, h: 60 },
    { t: 'poi', kind: 'coffee', x: 240, y: 140 },
    { t: 'caption', text: ['Stairs ·', 'entrance'], x: 306, y: 520, size: 9, muted: true },
  ],
};

/* ---------------------------------------------------------- Resort map */

const RESORT: Plan = {
  id: 'resort',
  title: 'Hilton Hawaiian Village',
  short: 'Resort',
  where: 'Waikīkī Beach',
  how: 'CDC uses three conference centers in the resort, plus the Rainbow Tower and the Great Lawn by the lagoon. Tap a building to see its rooms.',
  width: 360,
  height: 600,
  shapes: [
    { t: 'scenery', kind: 'ocean', d: 'M196 600 L196 572 C232 530 290 508 360 492 L360 600 Z' },
    { t: 'scenery', kind: 'beach', d: 'M196 572 C232 530 290 508 360 492 L360 474 C286 490 224 512 182 560 Z' },
    { t: 'scenery', kind: 'lagoon', d: 'M0 600 L0 470 C36 456 104 458 128 492 C146 520 140 566 124 600 Z' },
    { t: 'scenery', kind: 'road', d: 'M0 44 L360 44' },
    { t: 'scenery', kind: 'road', d: 'M182 44 L182 352' },
    { t: 'scenery', kind: 'road', d: 'M0 352 L150 352' },
    { t: 'scenery', kind: 'road', d: 'M352 44 L352 330' },
    { t: 'caption', text: ['Kalia Road'], x: 52, y: 36, size: 9, muted: true },
    { t: 'caption', text: ['Rainbow Drive'], x: 174, y: 300, size: 9, muted: true, vertical: true },
    { t: 'caption', text: ['Lagoon Drive'], x: 40, y: 345, size: 8, muted: true },
    { t: 'scenery', kind: 'lawn', d: 'M44 362 L124 362 L128 452 L48 452 Z' },
    { t: 'scenery', kind: 'pool', d: 'M226 436 C238 426 262 428 266 442 C270 458 246 466 232 460 C222 456 220 444 226 436 Z' },
    { t: 'scenery', kind: 'pool', d: 'M252 236 C262 230 276 236 274 250 C272 262 256 264 250 256 C246 250 246 240 252 236 Z' },
    { t: 'caption', text: ['Pacific Ocean'], x: 292, y: 566, size: 10, muted: true },
    { t: 'caption', text: ['Duke Kahanamoku', 'Lagoon'], x: 62, y: 540, size: 9, muted: true },
    { t: 'caption', text: ['Super Pool'], x: 246, y: 480, size: 8, muted: true },
    {
      t: 'building',
      id: 'b-midpac',
      name: 'Mid-Pacific Conference Center',
      label: ['Mid-Pacific', 'Conference', 'Center', '6th floor'],
      pin: 1,
      to: 'midpac',
      x: 14,
      y: 146,
      w: 140,
      h: 196,
    },
    { t: 'building', id: 'b-tapa', name: 'Tapa Tower', label: ['Tapa Tower', 'Conference', 'Center', '2nd floor'], pin: 2, to: 'tapa', x: 196, y: 70, w: 96, h: 150 },
    { t: 'building', id: 'b-kalia', name: 'Kalia Tower', label: ['Kalia Tower'], pin: 3, to: 'kalia', x: 24, y: 64, w: 130, h: 72 },
    { t: 'building', id: 'rainbow', name: 'Rainbow Tower', label: ['Rainbow', 'Tower'], pin: 4, x: 134, y: 440, w: 68, h: 92 },
    { t: 'building', id: 'lawn', name: 'Great Lawn', label: ['Great', 'Lawn'], pin: 5, x: 44, y: 362, w: 84, h: 90 },
    { t: 'building', id: 'b-lobby', name: 'Main Lobby', label: ['Main', 'Lobby'], x: 192, y: 316, w: 70, h: 96 },
    { t: 'building', id: 'b-dh', name: 'Diamond Head Tower', label: ['Diamond Head'], vertical: true, x: 300, y: 196, w: 32, h: 118 },
    { t: 'building', id: 'b-alii', name: 'Aliʻi Tower', label: ['Aliʻi', 'Tower'], x: 278, y: 352, w: 64, h: 80 },
    { t: 'building', id: 'b-lagoon', name: 'Lagoon Tower', label: ['Lagoon', 'Tower'], vertical: false, x: 0, y: 380, w: 40, h: 64 },
    { t: 'poi', kind: 'coffee', x: 168, y: 106 },
    { t: 'poi', kind: 'coffee', x: 334, y: 340 },
    { t: 'poi', kind: 'escalator', x: 192, y: 160 },
  ],
};

export const PLANS: Record<PlanId, Plan> = { resort: RESORT, midpac: MIDPAC, tapa: TAPA, kalia: KALIA, exhibits: EXHIBITS };
export const PLAN_ORDER: PlanId[] = ['midpac', 'tapa', 'exhibits', 'kalia', 'resort'];

/** Numbered venues on the resort map, with what CDC uses each one for. */
export const RESORT_LEGEND: { pin: number; id: string; title: string; detail: string; to?: PlanId }[] = [
  { pin: 1, id: 'b-midpac', title: 'Mid-Pacific Conference Center · 6th floor', detail: 'Coral, South Pacific, Sea Pearl, Nautilus · registration, exhibits, coffee', to: 'midpac' },
  { pin: 2, id: 'b-tapa', title: 'Tapa Conference Center · Tapa Tower, 2nd floor', detail: 'Tapa, Honolulu and ʻIolani rooms · Palace Lounge', to: 'tapa' },
  { pin: 3, id: 'b-kalia', title: 'Kalia Executive Conference Center', detail: 'Kahili and Lehua · next to the Mid-Pacific center', to: 'kalia' },
  { pin: 4, id: 'rainbow', title: 'Rainbow Suite & Patio · Rainbow Tower', detail: 'Women in Control lunch, NextCom/TC lunch' },
  { pin: 5, id: 'lawn', title: 'Great Lawn', detail: 'Welcome, Newcomers and Farewell receptions' },
];

/* ------------------------------------------------- location → rooms */

export type Resolved = { plan: PlanId; ids: string[] };

const NUM = String.raw`(?:\d+|i{1,3}\b)`;
const LIST = new RegExp(String.raw`^\s*(?:suites?\s*)?(${NUM}(?:\s*(?:[-–,&]|and)\s*${NUM})*)`, 'i');

const FAMILIES: { re: RegExp; plan: PlanId; id: string }[] = [
  { re: /south\s*pacific(?!\s*(?:lounge|boardroom))/i, plan: 'midpac', id: 'sp' },
  { re: /sea\s*pearl/i, plan: 'midpac', id: 'pearl' },
  { re: /nautilus(?!\s*lounge)/i, plan: 'midpac', id: 'naut' },
  { re: /coral(?!\s*(?:lounge|lobby|ballroom))/i, plan: 'midpac', id: 'coral' },
  { re: /tapa(?!\s*(?:ballroom|tower|pool|bar))/i, plan: 'tapa', id: 'tapa' },
  { re: /honolulu(?!\s*(?:lanai|pre))/i, plan: 'tapa', id: 'hon' },
  { re: /[ʻ'‘]?iolani(?:\s*suite)?/i, plan: 'tapa', id: 'iolani' },
  { re: /kahili/i, plan: 'kalia', id: 'kahili' },
  { re: /hibiscus/i, plan: 'kalia', id: 'hibiscus' },
];

const NAMED: { re: RegExp; plan: PlanId; ids: string[]; unless?: string }[] = [
  { re: /coral\s*lounge|exhibit|registration/i, plan: 'midpac', ids: ['coralLounge'] },
  { re: /coral\s*lobby/i, plan: 'midpac', ids: ['coralLobby'] },
  { re: /coral\s*ballroom/i, plan: 'midpac', ids: ['coral1', 'coral2', 'coral3', 'coral4', 'coral5'], unless: 'coral' },
  { re: /nautilus\s*lounge/i, plan: 'midpac', ids: ['nautilusLounge'] },
  { re: /south\s*pacific\s*lounge/i, plan: 'midpac', ids: ['spLounge'] },
  { re: /palace\s*lounge/i, plan: 'tapa', ids: ['palaceLounge'] },
  { re: /palace\s*lobby/i, plan: 'tapa', ids: ['palaceLobby'] },
  { re: /tapa\s*ballroom/i, plan: 'tapa', ids: ['tapa1', 'tapa2', 'tapa3'], unless: 'tapa' },
  { re: /honolulu\s*lanai/i, plan: 'tapa', ids: ['honoluluLanai'] },
  { re: /lehua/i, plan: 'kalia', ids: ['lehua'] },
  { re: /tiare/i, plan: 'kalia', ids: ['tiare'] },
  { re: /ilima/i, plan: 'kalia', ids: ['ilima'] },
  { re: /rainbow/i, plan: 'resort', ids: ['rainbow'] },
  { re: /great\s*lawn/i, plan: 'resort', ids: ['lawn'] },
];

function toNumber(s: string): number {
  const r = s.toLowerCase();
  if (/^i{1,3}$/.test(r)) return r.length;
  return parseInt(r, 10);
}

/** Parse "1", "1-2", "1–3 & 5", "II" into numbers. */
function parseNumbers(s: string): number[] {
  const out: number[] = [];
  const tokens = s.split(/\s*(?:,|&|and)\s*/i);
  for (const t of tokens) {
    const m = t.split(/\s*[-–]\s*/);
    if (m.length === 2) {
      const a = toNumber(m[0]);
      const b = toNumber(m[1]);
      for (let n = Math.min(a, b); n <= Math.max(a, b) && n - a < 10; n++) out.push(n);
    } else if (m[0]) out.push(toNumber(m[0]));
  }
  return out.filter((n) => Number.isFinite(n));
}

const knownIds = new Map<PlanId, Set<string>>(
  (Object.values({ resort: RESORT, midpac: MIDPAC, tapa: TAPA, kalia: KALIA }) as Plan[]).map((p) => [
    p.id,
    new Set(p.shapes.flatMap((s) => ('id' in s ? [s.id] : []))),
  ]),
);

/**
 * Where is "Coral 3-5" / "South Pacific 1–3 & Coral 1" / "Tapa 2 (Tapa Ballroom)"?
 * Returns the matching room ids grouped by plan, in the order they are mentioned.
 */
export function resolveLocation(location: string): Resolved[] {
  const hits: { at: number; plan: PlanId; id: string }[] = [];
  const families = new Set<string>();
  for (const f of FAMILIES) {
    const re = new RegExp(f.re.source, 'gi');
    let m: RegExpExecArray | null;
    while ((m = re.exec(location))) {
      const rest = location.slice(m.index + m[0].length);
      const list = LIST.exec(rest);
      if (!list) continue;
      for (const n of parseNumbers(list[1])) {
        const id = `${f.id}${n}`;
        if (knownIds.get(f.plan)?.has(id)) {
          hits.push({ at: m.index, plan: f.plan, id });
          families.add(f.id);
        }
      }
    }
  }
  for (const n of NAMED) {
    if (n.unless && families.has(n.unless)) continue;
    const m = n.re.exec(location);
    if (m) for (const id of n.ids) hits.push({ at: m.index, plan: n.plan, id });
  }
  hits.sort((a, b) => a.at - b.at);
  const out: Resolved[] = [];
  for (const h of hits) {
    let g = out.find((r) => r.plan === h.plan);
    if (!g) out.push((g = { plan: h.plan, ids: [] }));
    if (!g.ids.includes(h.id)) g.ids.push(h.id);
  }
  return out;
}

/** Display name for a shape id on a plan ("sp1" → "South Pacific 1"). */
export function shapeName(plan: PlanId, id: string): string | undefined {
  for (const s of PLANS[plan].shapes) if ('id' in s && s.id === id) return 'name' in s ? s.name : s.label.join(' ');
  return undefined;
}
