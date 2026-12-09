import type { Closure, DayHours, Reservation, WeekHours } from './types';

export const WEEKDAYS = [
  'Domenica',
  'Lunedì',
  'Martedì',
  'Mercoledì',
  'Giovedì',
  'Venerdì',
  'Sabato',
];

export const WEEKDAYS_SHORT = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'];

export const MONTHS = [
  'gennaio',
  'febbraio',
  'marzo',
  'aprile',
  'maggio',
  'giugno',
  'luglio',
  'agosto',
  'settembre',
  'ottobre',
  'novembre',
  'dicembre',
];

export const pad = (n: number) => String(n).padStart(2, '0');

/** Local date -> "YYYY-MM-DD" (no UTC shifting). */
export const toISODate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const parseISODate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const todayISO = () => toISODate(new Date());

export const addDays = (d: Date, days: number) => {
  const copy = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  copy.setDate(copy.getDate() + days);
  return copy;
};

export const money = (value: number) =>
  new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(value);

export const longDate = (iso: string) => {
  const d = parseISODate(iso);
  return `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

export const shortDate = (iso: string) => {
  const d = parseISODate(iso);
  return `${WEEKDAYS_SHORT[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
};

export const isClosure = (iso: string, closures: Closure[]) =>
  closures.some((c) => iso >= c.from && iso <= c.to);

export const closureFor = (iso: string, closures: Closure[]) =>
  closures.find((c) => iso >= c.from && iso <= c.to);

const toMinutes = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};

const fromMinutes = (mins: number) => `${pad(Math.floor(mins / 60))}:${pad(mins % 60)}`;

export const dayHoursFor = (iso: string, hours: WeekHours): DayHours | undefined =>
  hours[String(parseISODate(iso).getDay())];

export const isClosedDay = (iso: string, hours: WeekHours, closures: Closure[]) => {
  const dh = dayHoursFor(iso, hours);
  if (!dh || dh.closed) return true;
  return isClosure(iso, closures);
};

/** Pickup slots (30 min steps) that end at least 30 minutes before closing. */
export const slotsForDate = (iso: string, hours: WeekHours, closures: Closure[]): string[] => {
  if (isClosedDay(iso, hours, closures)) return [];
  const dh = dayHoursFor(iso, hours);
  if (!dh) return [];
  const slots: string[] = [];
  for (const w of dh.windows) {
    if (!w.from || !w.to) continue;
    const end = toMinutes(w.to);
    let t = toMinutes(w.from);
    while (t + 30 <= end) {
      slots.push(fromMinutes(t));
      t += 30;
    }
  }
  const now = new Date();
  if (iso === todayISO()) {
    const limit = now.getHours() * 60 + now.getMinutes() + 30;
    return slots.filter((s) => toMinutes(s) >= limit);
  }
  return slots;
};

export const formatHoursWindow = (from: string, to: string) => `${from}\u2013${to}`;

export const hoursSummary = (hours: WeekHours) =>
  [1, 2, 3, 4, 5, 6, 0].map((day) => {
    const dh = hours[String(day)];
    return {
      day,
      label: WEEKDAYS[day],
      closed: dh?.closed ?? true,
      windows: dh?.windows ?? [],
    };
  });

/** Build a calendar file (ICS) so the booking opens in the phone's calendar app. */
export const buildCalendarFile = (reservation: Reservation, shopName: string, address: string) => {
  // Senza ora (ritiro) l'evento occupa tutta la giornata.
  const day = new Date(`${reservation.date}T12:00:00`);
  const start = reservation.time ? new Date(`${reservation.date}T${reservation.time}:00`) : day;
  const end = reservation.time ? new Date(start.getTime() + 30 * 60 * 1000) : new Date(day.getTime() + 24 * 60 * 60 * 1000);
  const stamp = (d: Date) => `${d.toISOString().replace(/[-:]/g, '').split('.')[0]}Z`;
  const dayStamp = (d: Date) =>
    `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const when = reservation.time
    ? [`DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`]
    : [`DTSTART;VALUE=DATE:${dayStamp(start)}`, `DTEND;VALUE=DATE:${dayStamp(end)}`];
  const escape = (value: string) => value.replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');
  const description = [
    `Prenotazione ${reservation.code}`,
    ...reservation.items.map((item) => `${item.qty} x ${item.name}`),
    `Totale ${money(reservation.total)}`,
  ].join('\n');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Dolci D Angelo//Prenotazioni//IT',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${reservation.id}@dolcidangelo.it`,
    `DTSTAMP:${stamp(new Date())}`,
    ...when,
    `SUMMARY:${escape(`Prenotazione ${shopName}`)}`,
    `DESCRIPTION:${escape(description)}`,
    `LOCATION:${escape(address)}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT2H',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escape(`Ritiro ordine ${shopName}`)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return lines.join('\r\n');
};

export const downloadCalendarFile = (content: string, filename: string) => {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
};
