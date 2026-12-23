// The salon's rules: who is free, who is next, and how long a walk-in waits.
// Pure functions over the data from /api/state, so they can be tested alone.
//
// data = { salon, people, services, jobs, shifts, busy }. All but salon and
// busy (an array) are objects keyed by id.
//
// Nobody taps Start or Finish: a booking runs from its start time for its
// minutes. If one runs long, someone adds time and the next ones move back.
//
// Relative imports only, so `node --test` can load this file.
import { clockText, durationText } from './time.js';

const SHORT_VISIT = 30; // minutes; used for "who is next" before a service is picked

/** Techs work every day unless marked off. A shift row with outMin = off. */
export const shiftKey = (day, personId) => `${day}_${personId}`;
export const isOff = (data, personId, day) => data.shifts[shiftKey(day, personId)]?.outMin != null;

/** Techs with a column. Anyone off that day goes last. */
export const techsOn = (data, day) =>
    Object.values(data.people)
        .filter((p) => p.isTech && p.active)
        .sort((a, b) => isOff(data, a.id, day) - isOff(data, b.id, day) || a.sort - b.sort);

export const activeServices = (data) =>
    Object.values(data.services)
        .filter((s) => s.active)
        .sort((a, b) => a.sort - b.sort);

/** Services -> the label, minutes and turn a job is saved with. */
export function servicesInfo(data, ids) {
    const list = activeServices(data).filter((s) => ids.includes(s.id));
    return {
        serviceIds: list.map((s) => s.id),
        label: list.map((s) => s.name).join(' + '),
        mins: list.reduce((n, s) => n + s.mins, 0),
        turn: list.reduce((n, s) => n + s.turn, 0),
    };
}

const jobsOn = (data, day) => Object.values(data.jobs).filter((j) => j.day === day && j.status !== 'gone');

/** Walk-ins still waiting, first come first. */
export const waitingOn = (data, day) =>
    jobsOn(data, day)
        .filter((j) => j.status === 'waiting')
        .sort((a, b) => a.arrivedMin - b.arrivedMin || a.id.localeCompare(b.id));

/** Turns used so far: walk-ins once given, bookings once their time comes. */
export const turnsOf = (data, personId, { day, min }) =>
    jobsOn(data, day)
        .filter((j) => j.personId === personId && j.status === 'booked' && (j.kind === 'walk' || j.startMin <= min))
        .reduce((n, j) => n + j.turn, 0);

export const turnsText = (n) => `${Number(n.toFixed(1))} turn${n === 1 ? '' : 's'}`;

const stageOf = (start, end, now, isPast) => {
    if (isPast || (now != null && end <= now)) return 'done';
    return now != null && start <= now ? 'now' : 'booked';
};

/**
 * One day, laid out. `clock` is { day, min } now at the salon.
 * `skipId` leaves one job out (the one being changed).
 */
export function planDay(data, day, clock, skipId) {
    const isToday = day === clock.day;
    const now = isToday ? clock.min : null;
    const { openMin, closeMin } = data.salon;
    const techs = techsOn(data, day);
    const working = techs.filter((t) => !isOff(data, t.id, day));
    const jobs = jobsOn(data, day).filter((j) => j.id !== skipId);
    const blocks = {}; // techId -> [{ job, start, end, kind, late }]
    const taken = {}; // techId -> [{ start, end, isGuess }]; a guess is someone still waiting
    const turns = {};
    const spots = {}; // waiting job id -> { tech, start }
    const warnings = [];

    for (const tech of techs) {
        const personal = data.busy
            .filter((b) => b.personId === tech.id && b.day === day)
            .map((b) => ({ job: { id: b.id, name: 'Personal time', label: '' }, start: b.start, end: b.end, kind: 'phone' }));
        const mine = jobs.filter((j) => j.personId === tech.id && j.status === 'booked').sort((a, b) => a.startMin - b.startMin);
        blocks[tech.id] = [...personal];
        let busyUntil = 0;
        for (const job of mine) {
            const start = Math.max(job.startMin, busyUntil);
            const end = start + job.mins;
            busyUntil = end;
            blocks[tech.id].push({ job, start, end, kind: stageOf(start, end, now, day < clock.day), late: start - job.startMin });
            if (personal.some((p) => p.start < end && p.end > start) && (now == null || end > now)) {
                warnings.push(`${job.name} at ${clockText(start)} overlaps ${tech.name}'s personal time.`);
            }
        }
        taken[tech.id] = blocks[tech.id].map(({ start, end }) => ({ start, end }));
        turns[tech.id] = isToday ? turnsOf(data, tech.id, clock) : 0;
    }

    /** The first opening of `mins` at or after `from`, or null. `realOnly` ignores people still waiting. */
    const firstGap = (techId, mins, from = now ?? openMin, realOnly = false) => {
        let at = Math.max(from, openMin);
        const list = taken[techId].filter((b) => !(realOnly && b.isGuess)).sort((a, b) => a.start - b.start);
        for (const b of list) {
            if (b.end <= at) continue;
            if (b.start - at >= mins) break;
            at = Math.max(at, b.end);
        }
        return at + mins <= closeMin ? at : null;
    };

    /** Earliest start wins. If several techs can start then, fewest turns wins. */
    const bestSpot = (mins, realOnly = false) => {
        const options = working.map((tech) => ({ tech, start: firstGap(tech.id, mins, undefined, realOnly) })).filter((o) => o.start != null);
        return options.sort((a, b) => a.start - b.start || turns[a.tech.id] - turns[b.tech.id] || a.tech.sort - b.tech.sort)[0] ?? null;
    };

    const next = isToday ? bestSpot(SHORT_VISIT) : null;
    for (const job of isToday ? waitingOn(data, day).filter((j) => j.id !== skipId) : []) {
        const spot = bestSpot(job.mins);
        if (!spot) continue;
        spots[job.id] = spot;
        taken[spot.tech.id].push({ start: spot.start, end: spot.start + job.mins, isGuess: true });
        turns[spot.tech.id] += job.turn;
    }
    return { day, isToday, now, techs, working, blocks, spots, warnings, next, firstGap, bestSpot };
}

/** Open stretches of a tech's day, at least 15 minutes long. */
export function openGaps(plan, techId, from, closeMin) {
    const gaps = [];
    let at = from;
    for (const b of [...plan.blocks[techId]].sort((a, b) => a.start - b.start)) {
        if (b.end <= at) continue;
        if (b.start - at >= 15) gaps.push({ start: at, end: b.start });
        at = Math.max(at, b.end);
    }
    if (closeMin - at >= 15) gaps.push({ start: at, end: closeMin });
    return gaps;
}

/** 'Busy to 1:50' or 'Free to 2:15', for the top of a tech's column. */
export function techStatus(data, plan, tech) {
    if (isOff(data, tech.id, plan.day)) return 'Off';
    const list = [...plan.blocks[tech.id]].sort((a, b) => a.start - b.start);
    if (!plan.isToday) return `${list.filter((b) => b.kind !== 'phone').length} booked`;
    let until = plan.now;
    for (const b of list) if (b.start <= until && b.end > until) until = b.end;
    if (until > plan.now) return `Busy to ${clockText(until, false)}`;
    const next = list.find((b) => b.start > plan.now);
    return next ? `Free to ${clockText(next.start, false)}` : 'Free';
}

/** A spot -> what to tell the client: { wait: '25 min', when: 'Mai at 1:45 PM', isNow }. */
export function describeSpot(spot, now) {
    if (!spot) return { wait: 'No opening left today', when: '', isNow: false };
    const mins = Math.ceil((spot.start - now) / 5) * 5; // round up: better early than late
    if (mins <= 0) return { wait: 'No wait', when: `${spot.tech.name} is free now`, isNow: true };
    return { wait: `About ${durationText(mins)}`, when: `${spot.tech.name} at ${clockText(spot.start)}`, isNow: false };
}

/** Is this booking time any good? { text, suggestion? } */
export function checkBooking(data, clock, { day, personId, startMin, mins }, id) {
    const { openMin, closeMin } = data.salon;
    if (!personId || !day || !(mins >= 5)) return { text: '' };
    if (day < clock.day) return { text: 'That day has already passed.' };
    if (startMin < openMin || startMin + mins > closeMin) {
        return { text: `That's outside your hours, ${clockText(openMin)} to ${clockText(closeMin)}.` };
    }
    const plan = planDay(data, day, clock, id);
    const tech = plan.techs.find((t) => t.id === personId);
    if (!tech) return { text: '' };
    if (isOff(data, personId, day)) return { text: `${tech.name} is off that day.` };
    const clash = plan.blocks[personId].find((b) => b.start < startMin + mins && b.end > startMin);
    if (!clash) return { text: '' };
    const suggestion = plan.firstGap(personId, mins, startMin, true);
    return {
        text: `${tech.name} is taken ${clockText(clash.start, false)} to ${clockText(clash.end)}.`,
        suggestion: suggestion == null ? null : Math.ceil(suggestion / 5) * 5,
    };
}
