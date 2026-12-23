# Salon calendar

Front desk calendar for a nail salon: one column per tech, walk-in waits, turns, and
iPhone calendar sync. Next.js on Vercel, data in Supabase.

## Put it online

1. In Vercel, choose **Add New > Project** and import this repo.
2. Add three environment variables (see `.env.example`):
   - `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`: the same values the Moon Tea site uses
     (its Vercel project has them as `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`).
   - `SETUP_CODE`: 12 or more characters you make up.
3. Deploy, open `https://<your-site>/setup`, and create the salon. Save the private link it shows.
4. In the calendar, go to **Menu > People and links**. Add each person and send them their link.

If Vercel's Deployment Protection is on for production, turn it off, or iPhones can't read the feeds.

## Who can do what

| Role | Can |
|---|---|
| Owner | Everything, plus people, links, hours, services and turn rules |
| Can edit | Bookings, clock-in, breaks, turn adjustments |
| View only | See the calendar and turns. Client phone numbers and notes are never sent to them |

"Does nails" gives someone a column. It's separate from the role, so a tech can also edit and a
front desk person can have no column. Every save is checked on the server
(`lib/server/changes.js`), not just hidden on the page.

**Links:** `/#k=<token>`. The page trades the token for an httpOnly cookie and removes it from the
address bar. The database keeps only its SHA-256 hash, so a lost link can't be looked up, only replaced.

## iPhone sync

- **Website to iPhone:** `/calendar/<token>.ics`, one per tech, opened with `webcal://`. Shows time,
  client first name and service for the last 14 days and next 180. Walk-ins are left out. iPhones
  re-read it on their own schedule.
- **iPhone to website:** the tech makes an iCloud calendar public and pastes its link. While anyone has
  the site open, the server re-reads it about every 10 minutes (`lib/server/phoneSync.js`) and stores
  only start and end times. Only `*.icloud.com/published/` and Google Calendar addresses are allowed.
- A client booking can't be moved from the iPhone Calendar app. That's done on the website by someone who can edit.

## The rules

`lib/schedule.js`, with tests in `lib/schedule.test.js`:

- The earliest opening wins. If several techs can start then, the fewest turns wins, then who clocked in first.
- A tech is skipped if they're busy, on break, don't do the service, or have a booking too soon.
- Late work pushes that tech's later bookings, and the wait updates.
- "Any tech" bookings hold a spot without using a turn yet.

## Database

`supabase/migrations/20261223060000_salon_calendar.sql` is already applied to the Moon Tea project.
All tables start with `salon_`, reference no Moon Tea table, and have RLS on with no policies, so
only this site's server can read them. To move to its own project later: run the migration there,
copy the seven tables, and change the two Supabase variables.

## Develop

```bash
npm install
npm test
npm run dev   # needs .env.local
```
