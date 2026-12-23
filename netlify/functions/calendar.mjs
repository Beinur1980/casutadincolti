// Citește calendarele iCal de la Airbnb și Booking și întoarce zilele ocupate.
// Linkurile se pun în Netlify la: Project configuration → Environment variables
//   AIRBNB_ICAL  = linkul „Export calendar” din Airbnb
//   BOOKING_ICAL = linkul „Export calendar” din Booking
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;

function parseDate(v) {
  const m = v.match(/(\d{4})(\d{2})(\d{2})/);
  return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null;
}

function busyDays(ics) {
  const out = new Set();
  const text = ics.replace(/\r?\n[ \t]/g, '');            // linii continuate
  for (const ev of text.split('BEGIN:VEVENT').slice(1)) {
    const s = ev.match(/\nDTSTART[^:\n]*:([^\r\n]+)/);
    const e = ev.match(/\nDTEND[^:\n]*:([^\r\n]+)/);
    if (!s) continue;
    const start = parseDate(s[1]);
    let end = e ? parseDate(e[1]) : null;
    if (!start) continue;
    if (!end || end <= start) end = new Date(start.getTime() + 864e5);
    // DTEND e ziua plecării: nu e ocupată (alt oaspete poate sosi atunci)
    for (let d = new Date(start); d < end; d.setUTCDate(d.getUTCDate() + 1)) out.add(iso(d));
  }
  return out;
}

// Uneori Airbnb sau Booking nu răspund la timp: încearcă de 3 ori, cu pauză scurtă.
async function getIcal(u) {
  let last;
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(u, { headers: { 'User-Agent': 'CasutaDinColti-Calendar/1.0' }, signal: AbortSignal.timeout(6000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const t = await r.text();
      if (!t.includes('BEGIN:VCALENDAR')) throw new Error('nu e iCal');
      return t;
    } catch (e) { last = e; await new Promise(res => setTimeout(res, 700 * (i + 1))); }
  }
  throw last;
}

export default async () => {
  const urls = [process.env.AIRBNB_ICAL, process.env.BOOKING_ICAL].filter(Boolean);
  const all = new Set();
  const sources = [];
  for (const u of urls) {
    try {
      busyDays(await getIcal(u)).forEach(d => all.add(d));
      sources.push({ ok: true });
    } catch (e) {
      sources.push({ ok: false });
    }
  }
  const today = iso(new Date());
  const busy = [...all].filter(d => d >= today).sort();
  return new Response(JSON.stringify({ busy, sources: sources.length, ok: sources.every(s => s.ok), updated: new Date().toISOString() }), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'public, max-age=0, s-maxage=900, stale-while-revalidate=3600'
    }
  });
};

export const config = { path: '/api/calendar' };
