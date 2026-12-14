# Căsuța din Colți

Site de prezentare pentru Căsuța din Colți (Colți, jud. Buzău).

- `index.html` – pagina
- `img/`, `video/` – fotografii și filmulețe optimizate pentru web
- `netlify/functions/calendar.mjs` – citește zilele ocupate din Airbnb și Booking (iCal)

## Setări în Netlify
Project configuration → Environment variables:
- `AIRBNB_ICAL` – linkul „Export calendar” din Airbnb
- `BOOKING_ICAL` – linkul „Export calendar” din Booking actualizare
