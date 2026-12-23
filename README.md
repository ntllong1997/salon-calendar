# Salon board

Check-in and a day board for a nail salon. Next.js on Vercel, data in Supabase.

1. A customer types their name on the tablet, picks services, and waits.
2. They show up on the board's waiting list within about 10 seconds.
3. The owner taps them, then taps a time in a tech's column (or drags them there). Every visit is
   planned as 1 hour.
4. For bookings, tap an open time and type them in. "Save and add the next one" keeps the same tech and
   starts where the last one ended.
5. Tap anyone on the board to edit, move, finish or remove them. Every change has an Undo.

## Put it online

1. In Vercel, choose **Add New > Project** and import this repo.
2. Add three environment variables (see `.env.example`):
   - `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`: the same values the Moon Tea site uses
     (its Vercel project has them as `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`).
   - `SETUP_CODE`: 12 or more characters you make up.
3. Deploy, open `https://<your-site>/setup`, and create the salon. Save the private link it shows.
4. On the board, go to **Menu > People**. Add each tech. Send a link to anyone who needs to see the board.
5. Go to **Menu > Check-in tablet** and open that link on the tablet customers use.

If Vercel's Deployment Protection is on for production, turn it off, or iPhones can't read the feeds.

## Who can do what

| Role | Can |
|---|---|
| Owner | Everything, plus people, links, hours and services |
| Can add and change bookings | Everything on the board, and set up the check-in tablet |
| Everyone else | See the board |
| Check-in tablet | Add someone to today's waiting list. Nothing else |

"Does nails" gives someone a column. It's separate from the role, so a tech can also edit and a
front desk person can have no column. Every save is checked on the server
(`lib/server/changes.js`), not just hidden on the page.

**Private links:** `/#k=<token>`. The page trades the token for an httpOnly cookie and removes it from the
address bar. The database keeps only its SHA-256 hash, so a lost link can't be looked up, only replaced.

**Check-in link:** `/checkin#c=<key>` (`lib/server/checkin.js`). The key is signed with the hash of the
private link of whoever shared it, so replacing that person's link, or removing them, also stops the tablet.

## iPhone sync

- **Website to iPhone:** `/calendar/<token>.ics`, one per tech, opened with `webcal://`. Shows time,
  client first name and service for the last 14 days and next 180. Walk-ins are left out. iPhones
  re-read it on their own schedule.
- **iPhone to website:** the tech makes an iCloud calendar public and pastes its link. While anyone has
  the site open, the server re-reads it about every 10 minutes (`lib/server/phoneSync.js`) and stores
  only start and end times. Only `*.icloud.com/published/` and Google Calendar addresses are allowed.
- A client booking can't be moved from the iPhone Calendar app. That's done on the website by someone who can edit.

## The rules

`lib/board.js`, with tests in `lib/board.test.js`:

- A block is "now", "next" or "done" by the clock. Nobody has to press start.
- Picking a customer shows each tech's first opening. "Now" starts on the 5 minutes just gone.
- A tap lands on the quarter hour, and never on top of someone. In a gap shorter than an hour, the visit is
  shortened to fit.
- "Add 15 min" moves that tech's next customers back, only as far as needed.
- Double bookings are allowed from the edit form, with a warning, and show side by side.
- Techs work every day unless marked off: tap their name.
- The wait shown is for a new walk-in, after everyone already waiting has had the first opening.

## Database

`supabase/migrations/20261223060000_salon_calendar.sql` is already applied to the Moon Tea project.
All tables start with `salon_`, reference no Moon Tea table, and have RLS on with no policies, so
only this site's server can read them. To move to its own project later: run the migration there,
copy the seven tables, and change the two Supabase variables.

Some columns are left from the first version and not used: the turn columns, `salon_turn_adjustments`,
service minutes, tech colors, client phone and note, and the `working` and `done` statuses.

## Develop

```bash
npm install
npm test
npm run dev   # needs .env.local
```
