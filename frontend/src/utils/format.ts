export const CITIES = [
  'Dakar', 'Thiès', 'Mbour', 'Saly', 'Saint-Louis', 'Kaolack', 'Touba', 'Diourbel',
  'Louga', 'Ziguinchor', 'Tambacounda', 'Kolda', 'Fatick', 'Kaffrine', 'Kédougou',
  'Matam', 'Sédhiou', 'Rufisque', 'Tivaouane', 'Richard-Toll', 'Podor', 'Joal-Fadiouth',
];

const DAYS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

const pad = (n: number) => String(n).padStart(2, '0');

/** Le backend (LocalDateTime) renvoie des dates sans fuseau : on les lit en heure locale. */
export function parseLocalDate(s: string): Date {
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/);
  if (!m) return new Date(s);
  return new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] ?? 0));
}

/** Date -> "2026-10-28T14:00:00" (format LocalDateTime attendu par le backend) */
export function toLocalDateTime(d: Date): string {
  return `${toApiDate(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
}

/** 3000 -> "3 000 FCFA" */
export function formatPrice(amount: number): string {
  return `${Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} FCFA`;
}

/** Date -> "25/04/2026" */
export function formatDate(d: Date): string {
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

/** Date -> "2026-04-25" (format envoyé à l'API) */
export function toApiDate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** ISO -> "08:00" */
export function formatTime(iso: string): string {
  const d = parseLocalDate(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** ISO -> "Aujourd'hui" / "Demain" / "mar. 28 oct." */
export function formatDay(iso: string): string {
  const d = parseLocalDate(iso);
  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);
  const same = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  if (same(d, today)) return "Aujourd'hui";
  if (same(d, tomorrow)) return 'Demain';
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

/** 3000 -> "3 000" (sans devise) */
export function formatAmount(amount: number): string {
  return Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

/** ISO -> "Demain, 09:30" / "Aujourd'hui, 14:00" / "28 avr., 14:00" */
export function formatDeparture(iso: string): string {
  const d = parseLocalDate(iso);
  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);
  const same = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  const time = formatTime(iso);
  if (same(d, today)) return `Aujourd'hui, ${time}`;
  if (same(d, tomorrow)) return `Demain, ${time}`;
  return `${d.getDate()} ${MONTHS[d.getMonth()]}, ${time}`;
}

/** Garde 9 chiffres et renvoie "+221XXXXXXXXX", ou null si invalide */
export function normalizeSenegalPhone(input: string): string | null {
  let digits = input.replace(/\D/g, '');
  if (digits.startsWith('00221')) digits = digits.slice(5);
  else if (digits.startsWith('221') && digits.length === 12) digits = digits.slice(3);
  if (!/^[37]\d{8}$/.test(digits)) return null;
  return `+221${digits}`;
}

/** "+221771234567" -> "+221 77 123 45 67" */
export function formatPhone(phone: string): string {
  const m = phone.match(/^\+221(\d{2})(\d{3})(\d{2})(\d{2})$/);
  return m ? `+221 ${m[1]} ${m[2]} ${m[3]} ${m[4]}` : phone;
}

export function seatsLabel(n: number): string {
  return `${n} place${n > 1 ? 's' : ''}`;
}
