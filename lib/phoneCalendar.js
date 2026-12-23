// Reads personal time out of a tech's public iPhone (iCloud) calendar.
// Only start and end times leave this file: titles are never kept.
//
// Relative imports only, so `node --test` can load this file.
import ICAL from 'ical.js';
import { fromSalonTime } from './time.js';

const MAX_TIMES = 500;
const MAX_STEPS = 20000; // of one repeating event

/**
 * A pasted calendar link -> the https address to read, or null. Only Apple
 * and Google calendar hosts are allowed, so the server can't be pointed at
 * anything else.
 */
export function calendarAddress(text) {
    let url;
    try {
        url = new URL(String(text).trim().replace(/^webcals?:/i, 'https:'));
    } catch {
        return null;
    }
    const isApple = /^p\d+-[a-z]+\.icloud\.com$/.test(url.hostname) && url.pathname.startsWith('/published/');
    const isGoogle = url.hostname === 'calendar.google.com' && url.pathname.startsWith('/calendar/ical/');
    if (url.protocol !== 'https:' || url.port || url.username || !(isApple || isGoogle)) return null;
    return url.href;
}

// All-day and "floating" times have no zone of their own: use the salon's.
function toInstant(time, timeZone) {
    if (time.isDate || time.zone === ICAL.Timezone.localTimezone) {
        const day = [String(time.year).padStart(4, '0'), String(time.month).padStart(2, '0'), String(time.day).padStart(2, '0')].join('-');
        return fromSalonTime(day, time.isDate ? 0 : time.hour * 60 + time.minute, timeZone);
    }
    return time.toJSDate();
}

const isFree = (component) =>
    component.getFirstPropertyValue('transp') === 'TRANSPARENT' || component.getFirstPropertyValue('status') === 'CANCELLED';

/** The text of an .ics file -> merged [{ start, end }] Dates between from and to. */
export function busyTimes(text, { from, to, timeZone }) {
    const root = new ICAL.Component(ICAL.parse(text));
    for (const zone of root.getAllSubcomponents('vtimezone')) ICAL.TimezoneService.register(new ICAL.Timezone(zone));
    const times = [];
    const add = (start, end) => {
        const range = { start: toInstant(start, timeZone), end: toInstant(end, timeZone) };
        if (range.end > from && range.start < to && range.end > range.start) times.push(range);
        return range.start < to;
    };

    const events = root.getAllSubcomponents('vevent').map((component) => new ICAL.Event(component));
    for (const event of events.filter((e) => !e.isRecurrenceException())) {
        if (event.isRecurring()) {
            const changed = events.filter((e) => e.isRecurrenceException() && e.uid === event.uid);
            for (const e of changed) event.relateException(e);
            const steps = event.iterator();
            for (let i = 0; i < MAX_STEPS && times.length < MAX_TIMES; i++) {
                const next = steps.next();
                if (!next) break;
                const occurrence = event.getOccurrenceDetails(next);
                if (toInstant(next, timeZone) >= to) break;
                if (!isFree(occurrence.item.component)) add(occurrence.startDate, occurrence.endDate);
            }
        } else if (!isFree(event.component)) {
            add(event.startDate, event.endDate);
        }
    }
    return mergeTimes(times).slice(0, MAX_TIMES);
}

function mergeTimes(times) {
    const merged = [];
    for (const t of times.sort((a, b) => a.start - b.start)) {
        const last = merged.at(-1);
        if (last && t.start <= last.end) last.end = new Date(Math.max(last.end, t.end));
        else merged.push({ ...t });
    }
    return merged;
}
