import assert from 'node:assert/strict';
import test from 'node:test';
import { buildFeed } from './ical.js';
import { busyTimes, calendarAddress } from './phoneCalendar.js';
import { addDays, clockText, fromSalonTime, toSalonTime } from './time.js';

const timeZone = 'America/Chicago';

test('salon time survives daylight saving', () => {
    for (const day of ['2026-07-01', '2026-11-01', '2026-03-08', '2026-12-22']) {
        assert.deepEqual(toSalonTime(fromSalonTime(day, 795, timeZone), timeZone), { day, min: 795 });
    }
    assert.equal(addDays('2026-12-31', 1), '2027-01-01');
    assert.equal(clockText(0), '12:00 AM');
});

test('feed: UTC times, first name only, no phone or note, safe text', () => {
    const text = buildFeed({
        name: 'Kim, at the salon',
        timeZone,
        now: new Date('2026-12-22T00:00:00Z'),
        jobs: [
            { id: '1', day: '2026-12-23', kind: 'appt', name: 'Anna Lopez', phone: '956-555-0101', note: 'secret', label: 'Gel; long', startMin: 855, mins: 60 },
            { id: '2', day: '2026-12-23', kind: 'block', name: 'Lunch', label: 'x\nEND:VEVENT', startMin: 720, mins: 30 },
        ],
    });
    assert.match(text, /DTSTART:20261223T201500Z\r\nDTEND:20261223T211500Z\r\nSUMMARY:Anna\\, Gel\\; long/);
    assert.match(text, /X-WR-CALNAME:Kim\\, at the salon/);
    assert.doesNotMatch(text, /Lopez|555|secret/);
    assert.equal(text.match(/^END:VEVENT/gm).length, 2);
});

test('feed: long lines fold at 75 bytes', () => {
    const text = buildFeed({ name: 'Thảo '.repeat(40), timeZone, jobs: [] });
    for (const line of text.split('\r\n')) assert.ok(new TextEncoder().encode(line).length <= 75);
});

test('only Apple and Google calendar links are read', () => {
    assert.equal(calendarAddress(' webcal://p42-caldav.icloud.com/published/2/abc '), 'https://p42-caldav.icloud.com/published/2/abc');
    assert.ok(calendarAddress('https://calendar.google.com/calendar/ical/x/private-1/basic.ics'));
    for (const bad of [
        'http://p42-caldav.icloud.com/published/2/abc',
        'https://p42-caldav.icloud.com.evil.com/published/2/abc',
        'https://p42-caldav.icloud.com@evil.com/published/2/abc',
        'https://evil.com/#p42-caldav.icloud.com/published/',
        'https://p42-caldav.icloud.com:8080/published/2/abc',
        'https://169.254.169.254/latest',
        'file:///etc/passwd',
        'hello',
    ]) assert.equal(calendarAddress(bad), null, bad);
});

const ics = (...events) =>
    ['BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VTIMEZONE', 'TZID:America/Chicago', 'BEGIN:STANDARD', 'DTSTART:20071104T020000', 'RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU', 'TZOFFSETFROM:-0500', 'TZOFFSETTO:-0600', 'TZNAME:CST', 'END:STANDARD', 'BEGIN:DAYLIGHT', 'DTSTART:20070311T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU', 'TZOFFSETFROM:-0600', 'TZOFFSETTO:-0500', 'TZNAME:CDT', 'END:DAYLIGHT', 'END:VTIMEZONE', ...events.flatMap((e, i) => ['BEGIN:VEVENT', ...(e.some((l) => l.startsWith('UID')) ? [] : [`UID:${i}`]), 'DTSTAMP:20261201T000000Z', ...e, 'END:VEVENT']), 'END:VCALENDAR'].join('\r\n');
const range = { from: new Date('2026-12-21T06:00:00Z'), to: new Date('2027-01-20T06:00:00Z'), timeZone };
const local = (times) => times.map((t) => `${toSalonTime(t.start, timeZone).day} ${toSalonTime(t.start, timeZone).min}-${toSalonTime(t.end, timeZone).min}`);

test('phone: one event, all-day, free and cancelled events', () => {
    const times = busyTimes(
        ics(
            ['DTSTART;TZID=America/Chicago:20261223T100000', 'DTEND;TZID=America/Chicago:20261223T113000', 'SUMMARY:Doctor'],
            ['DTSTART;VALUE=DATE:20261225', 'DTEND;VALUE=DATE:20261226', 'SUMMARY:Off'],
            ['DTSTART;TZID=America/Chicago:20261224T100000', 'DTEND;TZID=America/Chicago:20261224T110000', 'TRANSP:TRANSPARENT'],
            ['DTSTART;TZID=America/Chicago:20261224T130000', 'DTEND;TZID=America/Chicago:20261224T140000', 'STATUS:CANCELLED']
        ),
        range
    );
    assert.deepEqual(local(times), ['2026-12-23 600-690', '2026-12-25 0-0']);
    assert.deepEqual(Object.keys(times[0]), ['start', 'end']);
});

test('phone: weekly event with a skipped day and a moved day', () => {
    const times = busyTimes(
        ics(
            ['UID:w', 'DTSTART;TZID=America/Chicago:20261201T150000', 'DTEND;TZID=America/Chicago:20261201T160000', 'RRULE:FREQ=WEEKLY', 'EXDATE;TZID=America/Chicago:20261229T150000'],
            ['UID:w', 'RECURRENCE-ID;TZID=America/Chicago:20270105T150000', 'DTSTART;TZID=America/Chicago:20270105T090000', 'DTEND;TZID=America/Chicago:20270105T093000']
        ),
        range
    );
    assert.deepEqual(local(times), ['2026-12-22 900-960', '2027-01-05 540-570', '2027-01-12 900-960', '2027-01-19 900-960']);
});

test('phone: overlapping events merge, and a huge repeat ends', () => {
    const times = busyTimes(
        ics(
            ['DTSTART:20261223T160000Z', 'DTEND:20261223T170000Z'],
            ['DTSTART:20261223T163000Z', 'DTEND:20261223T180000Z'],
            ['DTSTART:20200101T000000Z', 'DTEND:20200101T000001Z', 'RRULE:FREQ=SECONDLY']
        ),
        range
    );
    assert.deepEqual(local(times), ['2026-12-23 600-720']);
});
