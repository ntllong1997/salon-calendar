import 'server-only';
import { busyTimes, calendarAddress } from '../phoneCalendar';
import { createAdminClient } from './admin';
import { markChanged } from './state';

const EVERY_MS = 10 * 60 * 1000;
const PAST_MS = 24 * 60 * 60 * 1000;
const AHEAD_MS = 60 * 24 * 60 * 60 * 1000;
const MAX_BYTES = 2_000_000;
const TIMEOUT_MS = 8000;

/** Reads a calendar link, following redirects only to allowed addresses. */
async function readCalendar(address) {
    let url = calendarAddress(address);
    for (let hop = 0; url && hop < 4; hop++) {
        const response = await fetch(url, { redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT_MS) });
        if (response.status >= 300 && response.status < 400) {
            url = calendarAddress(new URL(response.headers.get('location') ?? '', url).href);
            continue;
        }
        if (!response.ok) throw new Error(`Calendar answered ${response.status}`);
        const chunks = [];
        let size = 0;
        for await (const chunk of response.body) {
            size += chunk.length;
            if (size > MAX_BYTES) throw new Error('Calendar is too big');
            chunks.push(chunk);
        }
        return Buffer.concat(chunks).toString('utf8');
    }
    throw new Error('Calendar link is not allowed');
}

/** Copies one person's busy times in. Keeps the old ones if the read fails. */
export async function syncPhone(person, timeZone) {
    const db = createAdminClient();
    const now = Date.now();
    const save = async (values) => {
        const { error } = await db.from('salon_people').update({ phone_calendar_checked_at: new Date(now).toISOString(), ...values }).eq('id', person.id);
        if (error) throw error;
    };
    let times;
    try {
        const text = await readCalendar(person.phone_calendar_url);
        times = busyTimes(text, { from: new Date(now - PAST_MS), to: new Date(now + AHEAD_MS), timeZone });
    } catch (error) {
        console.error('[phone calendar]', error?.message ?? error);
        await save({ phone_calendar_error: "Couldn't read this calendar. Check that Public Calendar is still on." });
        return { ok: false, count: 0, changed: false };
    }

    const key = (start, end) => `${new Date(start).getTime()}-${new Date(end).getTime()}`;
    const { data: old, error } = await db.from('salon_phone_busy').select('id, starts_at, ends_at').eq('person_id', person.id);
    if (error) throw error;
    const wanted = new Map(times.map((t) => [key(t.start, t.end), t]));
    const have = new Set(old.map((r) => key(r.starts_at, r.ends_at)));
    const gone = old.filter((r) => !wanted.has(key(r.starts_at, r.ends_at))).map((r) => r.id);
    const fresh = times.filter((t) => !have.has(key(t.start, t.end)));
    if (fresh.length) {
        const rows = fresh.map((t) => ({ salon_id: person.salon_id, person_id: person.id, starts_at: t.start.toISOString(), ends_at: t.end.toISOString() }));
        const added = await db.from('salon_phone_busy').insert(rows);
        if (added.error) throw added.error;
    }
    if (gone.length) {
        const removed = await db.from('salon_phone_busy').delete().in('id', gone);
        if (removed.error) throw removed.error;
    }
    await save({ phone_calendar_error: null });
    return { ok: true, count: times.length, changed: Boolean(fresh.length || gone.length) };
}

/** Take this check, unless another open page just did. */
async function claim(db, person) {
    const old = person.phone_calendar_checked_at;
    const query = db.from('salon_people').update({ phone_calendar_checked_at: new Date().toISOString() }).eq('id', person.id);
    const matched = old ? query.eq('phone_calendar_checked_at', old) : query.is('phone_calendar_checked_at', null);
    const { data, error } = await matched.select('id, phone_calendar_checked_at');
    if (error) throw error;
    return data.length > 0;
}

/** Checks every linked phone calendar not read in the last 10 minutes. */
export async function syncDuePhones(salon) {
    const db = createAdminClient();
    const { data: linked, error } = await db
        .from('salon_people')
        .select('id, salon_id, phone_calendar_url, phone_calendar_checked_at')
        .eq('salon_id', salon.id)
        .eq('active', true)
        .not('phone_calendar_url', 'is', null);
    if (error) throw error;
    const cutoff = Date.now() - EVERY_MS;
    const due = linked.filter((p) => !p.phone_calendar_checked_at || new Date(p.phone_calendar_checked_at) < cutoff);
    const results = await Promise.all(
        due.map(async (person) => ((await claim(db, person)) ? syncPhone(person, salon.time_zone) : { changed: false }))
    );
    if (results.some((r) => r.changed)) await markChanged(salon.id);
}
