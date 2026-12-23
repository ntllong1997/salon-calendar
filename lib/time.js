// The salon's own clock. Times are minutes after midnight on the salon's
// calendar day, so every phone sees the same schedule whatever its settings.
// No imports: `node --test` can load this file.

const pad = (n) => String(n).padStart(2, '0');

/** Wall-clock parts of an instant in a zone. */
export function zonedParts(date, timeZone) {
    const parts = Object.fromEntries(
        new Intl.DateTimeFormat('en-US', {
            timeZone,
            hourCycle: 'h23',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
        })
            .formatToParts(date)
            .map((p) => [p.type, Number(p.value)])
    );
    return parts;
}

/** An instant -> { day: 'YYYY-MM-DD', min } on the salon's clock. */
export function toSalonTime(date, timeZone) {
    const p = zonedParts(date, timeZone);
    return { day: `${p.year}-${pad(p.month)}-${pad(p.day)}`, min: p.hour * 60 + p.minute };
}

/** A salon day + minutes -> the UTC instant. Two passes handle daylight saving. */
export function fromSalonTime(day, min, timeZone) {
    const [y, m, d] = day.split('-').map(Number);
    const asUtc = Date.UTC(y, m - 1, d, 0, min);
    let guess = asUtc;
    for (let i = 0; i < 2; i++) {
        const p = zonedParts(new Date(guess), timeZone);
        guess = asUtc - (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - guess);
    }
    return new Date(guess);
}

/** Calendar maths on 'YYYY-MM-DD', done in UTC so daylight saving can't shift it. */
export function addDays(day, n) {
    const [y, m, d] = day.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

export const dayLabel = (day) =>
    new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' });

/** 795 -> '1:15 PM', or '1:15' with ampm off. */
export function clockText(min, ampm = true) {
    const m = Math.round(min);
    const h = Math.floor(m / 60) % 24;
    const suffix = h < 12 ? ' AM' : ' PM';
    return `${h % 12 || 12}:${pad(m % 60)}${ampm ? suffix : ''}`;
}

export function durationText(mins) {
    if (mins < 60) return `${mins} min`;
    const rest = mins % 60;
    return `${Math.floor(mins / 60)} hr${rest ? ` ${rest} min` : ''}`;
}

/** Minutes <-> the value of an <input type="time">. */
export const toInputTime = (min) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
export function fromInputTime(value) {
    const [h, m] = (value || '0:0').split(':').map(Number);
    return h * 60 + m;
}
