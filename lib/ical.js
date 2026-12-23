// A tech's bookings as an iCalendar (.ics) feed their iPhone subscribes to.
// Same format as the Moon Tea staff feed. Times are written in UTC, so every
// phone shows them correctly in its own time zone.
//
// Relative imports only, so `node --test` can load this file.
import { fromSalonTime } from './time.js';

const encoder = new TextEncoder();

/** Text values escape \ ; , and newlines (RFC 5545 §3.3.11). */
const escapeText = (value) =>
    String(value ?? '')
        .replace(/\\/g, '\\\\')
        .replace(/;/g, '\\;')
        .replace(/,/g, '\\,')
        .replace(/\r\n|\r|\n/g, '\\n');

/** Lines longer than 75 bytes continue on the next line after a space (§3.1). */
function fold(line) {
    const parts = [''];
    let size = 0;
    for (const char of line) {
        const charSize = encoder.encode(char).length;
        if (size + charSize > (parts.length > 1 ? 74 : 75)) {
            parts.push('');
            size = 0;
        }
        parts[parts.length - 1] += char;
        size += charSize;
    }
    return parts.join('\r\n ');
}

const utcStamp = (date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

/** First name only: phone calendars show on lock screens. */
const firstName = (name) => name.trim().split(/\s+/)[0] || 'Guest';

/**
 * @param {{ name: string, timeZone: string, now?: Date, jobs: Array<{ id: string, day: string,
 *           kind: string, name: string, label: string, startMin: number, mins: number }> }} calendar
 */
export function buildFeed({ name, timeZone, jobs, now = new Date() }) {
    const lines = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Salon Calendar//EN',
        'CALSCALE:GREGORIAN',
        'METHOD:PUBLISH',
        `X-WR-CALNAME:${escapeText(name)}`,
        `X-WR-TIMEZONE:${timeZone}`,
        'REFRESH-INTERVAL;VALUE=DURATION:PT15M',
        'X-PUBLISHED-TTL:PT15M',
    ];
    for (const job of jobs) {
        const summary = job.kind === 'block' ? job.name || 'Blocked' : [firstName(job.name), job.label].filter(Boolean).join(', ');
        lines.push(
            'BEGIN:VEVENT',
            `UID:job-${job.id}@salon-calendar`,
            `DTSTAMP:${utcStamp(now)}`,
            `DTSTART:${utcStamp(fromSalonTime(job.day, job.startMin, timeZone))}`,
            `DTEND:${utcStamp(fromSalonTime(job.day, job.startMin + job.mins, timeZone))}`,
            `SUMMARY:${escapeText(summary)}`,
            'END:VEVENT'
        );
    }
    lines.push('END:VCALENDAR');
    return `${lines.map(fold).join('\r\n')}\r\n`;
}
