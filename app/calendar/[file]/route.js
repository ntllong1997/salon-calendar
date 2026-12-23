import { buildFeed } from '@/lib/ical';
import { createAdminClient, fetchAll } from '@/lib/server/admin';
import { addDays, toSalonTime } from '@/lib/time';

// One tech's bookings as a calendar feed: /calendar/<token>.ics. iPhones can't
// sign in to a feed, so the link itself is the secret. It shows that tech's
// times, client first names and services, and nothing can be changed with it.
export const dynamic = 'force-dynamic';

const PAST_DAYS = 14;
const AHEAD_DAYS = 180;
const TOKEN = /^[A-Za-z0-9_-]{32}$/;

const notFound = () => new Response('This calendar link is no longer valid. Ask for a new one.', { status: 404 });

export async function GET(request, { params }) {
    const { file } = await params;
    const token = file.replace(/\.ics$/, '');
    if (!TOKEN.test(token)) return notFound();
    try {
        const db = createAdminClient();
        const { data: person, error } = await db
            .from('salon_people')
            .select('id, name, active, salon_id, salon:salon_salons!salon_people_salon_id_fkey(name, time_zone)')
            .eq('calendar_token', token)
            .maybeSingle();
        if (error) throw error;
        if (!person) return notFound();

        const timeZone = person.salon.time_zone;
        const { day: today } = toSalonTime(new Date(), timeZone);
        // Walk-ins are left out: they're over before a phone checks again.
        // Someone who left the salon gets an empty calendar, which clears their phone.
        const jobs = !person.active
            ? []
            : await fetchAll(
                  () =>
                      db
                          .from('salon_jobs')
                          .select('id, day, kind, name, label, start_min, mins')
                          .eq('person_id', person.id)
                          .in('kind', ['appt', 'block'])
                          .in('status', ['booked', 'working', 'done'])
                          .gte('day', addDays(today, -PAST_DAYS))
                          .lte('day', addDays(today, AHEAD_DAYS)),
                  ['id']
              );
        const body = buildFeed({
            name: `${person.salon.name}: ${person.name}`,
            timeZone,
            jobs: jobs.filter((j) => j.start_min != null).map((j) => ({ ...j, startMin: j.start_min })),
        });
        return new Response(body, {
            headers: {
                'Content-Type': 'text/calendar; charset=utf-8',
                'Content-Disposition': 'inline; filename="appointments.ics"',
                'Cache-Control': 'private, no-cache',
                'X-Robots-Tag': 'noindex',
            },
        });
    } catch (error) {
        // An error (not an empty calendar) keeps the phone's last copy.
        console.error('[calendar feed]', error?.message ?? error);
        return new Response('The calendar is unavailable right now.', { status: 503, headers: { 'Retry-After': '600' } });
    }
}
