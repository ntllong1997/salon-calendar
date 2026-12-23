// The salon's rules: who is free, who is next, and how long a walk-in waits.
// Pure functions over the data from /api/state, so they can be tested alone.
//
// data = { salon, people, services, jobs, shifts, adjustments, busy }
// where the last six are objects keyed by id (busy is an array).
//
// Relative imports only, so `node --test` can load this file.
import { clockText } from './time.js';

export const shiftKey = (day, personId) => `${day}_${personId}`;
const FAR = 99999;

export const shiftOf = (data, personId, day) => data.shifts[shiftKey(day, personId)];
export function isIn(data, personId, day) {
    const shift = shiftOf(data, personId, day);
    return Boolean(shift) && shift.outMin == null;
}

/** Techs with a column, in the order they clocked in. */
export function techsOn(data, day) {
    const cameIn = (t) => shiftOf(data, t.id, day)?.inMin ?? FAR;
    return Object.values(data.people)
        .filter((p) => p.isTech && p.active)
        .sort((a, b) => cameIn(a) - cameIn(b) || a.sort - b.sort);
}

export const activeServices = (data) =>
    Object.values(data.services)
        .filter((s) => s.active)
        .sort((a, b) => a.sort - b.sort);

export const jobsOn = (data, day) => Object.values(data.jobs).filter((j) => j.day === day && j.status !== 'gone');

/** Walk-ins still waiting, first come first. */
export const waitingOn = (data, day) =>
    jobsOn(data, day)
        .filter((j) => j.status === 'waiting')
        .sort((a, b) => a.arrivedMin - b.arrivedMin || a.id.localeCompare(b.id));

/** Services -> the label, minutes and turn a job is saved with. */
export function servicesInfo(data, ids) {
    const list = ids.map((id) => data.services[id]).filter(Boolean);
    return {
        serviceIds: list.map((s) => s.id),
        label: list.map((s) => s.name).join(' + '),
        mins: list.reduce((n, s) => n + s.mins, 0),
        turn: list.reduce((n, s) => n + s.turn, 0),
    };
}

export const canDo = (person, serviceIds) => !(person.cant ?? []).some((id) => serviceIds.includes(id));

/** Turns a job uses. A requested tech may use less, by the salon's setting. */
export function jobTurn(data, job) {
    if (job.kind === 'block') return 0;
    if (!job.requested || data.salon.requestTurn >= 1) return job.turn;
    return Math.min(job.turn, data.salon.requestTurn);
}

export const adjustmentsOf = (data, personId, day) =>
    Object.values(data.adjustments).filter((a) => a.personId === personId && a.day === day);

const usedTurn = (job) => job.status === 'working' || job.status === 'done';

export function turnsOf(data, personId, day) {
    const jobs = jobsOn(data, day).filter((j) => j.personId === personId && usedTurn(j));
    return (
        jobs.reduce((n, j) => n + jobTurn(data, j), 0) + adjustmentsOf(data, personId, day).reduce((n, a) => n + a.amount, 0)
    );
}

export const turnsText = (n) => `${Number(n.toFixed(1))} turn${n === 1 ? '' : 's'}`;

/** Everything that made up a tech's turn count, for settling "you skipped me". */
export function turnLog(data, personId, day) {
    const jobs = jobsOn(data, day)
        .filter((j) => j.personId === personId && usedTurn(j) && j.kind !== 'block')
        .map((j) => ({ id: j.id, at: j.beganMin, text: `${j.name}, ${j.label}${j.requested ? ' (asked for)' : ''}`, turn: jobTurn(data, j) }));
    const fixes = adjustmentsOf(data, personId, day).map((a) => ({ id: a.id, at: a.atMin, text: a.reason, turn: a.amount }));
    return [...jobs, ...fixes].sort((a, b) => a.at - b.at);
}

const byStart = (a, b) => a.startMin - b.startMin;

// One tech's real day. Late work pushes the bookings after it.
function layOutTech(jobs, now) {
    const blocks = [];
    let busyUntil = now ?? -1;
    for (const job of jobs) {
        if (job.status === 'done') blocks.push({ job, start: job.beganMin, end: job.endedMin, kind: 'done' });
        if (job.status !== 'working') continue;
        const planned = job.beganMin + job.mins;
        const isOver = now != null && now >= planned;
        const end = isOver ? now + 5 : planned; // running over: guess 5 more minutes
        blocks.push({ job, start: job.beganMin, end, kind: 'working', over: isOver ? now - planned : 0 });
        busyUntil = Math.max(busyUntil, end);
    }
    for (const job of jobs.filter((j) => j.status === 'booked').sort(byStart)) {
        const isUnderway = job.kind === 'block' && now != null && job.startMin <= now;
        const start = isUnderway ? job.startMin : Math.max(job.startMin, busyUntil);
        const end = start + job.mins;
        blocks.push({ job, start, end, kind: job.kind === 'block' ? 'block' : 'booked', late: start - job.startMin });
        busyUntil = Math.max(busyUntil, end);
    }
    return blocks;
}

/**
 * One day, laid out: real jobs and personal time first, then "any tech"
 * bookings, then the waiting list. `clock` is { day, min } now at the salon.
 * `skipId` leaves one job out (the one being edited).
 */
export function planDay(data, day, clock, skipId) {
    const isToday = day === clock.day;
    const now = isToday ? clock.min : null;
    const { openMin, closeMin } = data.salon;
    const techs = techsOn(data, day);
    const jobs = jobsOn(data, day).filter((j) => j.id !== skipId);
    const blocks = {};
    const taken = {}; // personId -> [{ start, end, soft }]; soft = could still move
    const turns = {};
    const held = {}; // "any tech" bookings given to each tech so far
    const spots = {}; // jobId -> where a waiting or "any tech" job landed
    const warnings = [];

    for (const tech of techs) {
        const mine = jobs.filter((j) => j.personId === tech.id && j.status !== 'waiting');
        const personal = data.busy
            .filter((b) => b.personId === tech.id && b.day === day)
            .map((b) => ({ job: { id: b.id, name: 'Personal time', label: '' }, start: b.start, end: b.end, kind: 'phone' }));
        blocks[tech.id] = [...personal, ...layOutTech(mine, now)];
        taken[tech.id] = blocks[tech.id].filter((b) => b.kind !== 'done' && b.end > (now ?? -1)).map((b) => ({ start: b.start, end: b.end }));
        turns[tech.id] = turnsOf(data, tech.id, day);
        held[tech.id] = 0;
        for (const p of personal) {
            const hit = blocks[tech.id].find((b) => b.kind === 'booked' && b.start < p.end && b.end > p.start);
            if (hit) warnings.push(`${hit.job.name} at ${clockText(hit.start)} overlaps ${tech.name}'s personal time.`);
        }
    }

    const cameIn = (t) => shiftOf(data, t.id, day)?.inMin ?? FAR;
    const working = techs.filter((t) => isIn(data, t.id, day) && !shiftOf(data, t.id, day).onBreak);
    const notYetIn = techs.filter((t) => !shiftOf(data, t.id, day));
    const pool = isToday ? working : techs; // can take a walk-in
    const bookable = isToday ? [...working, ...notYetIn] : techs; // can hold a booking

    const isTaken = (personId, start, end, hardOnly) =>
        taken[personId].some((b) => !(hardOnly && b.soft) && b.start < end && b.end > start);

    /** The first opening of `mins` at or after `from`, or null if none before closing. */
    const firstGap = (personId, mins, from = now ?? openMin, hardOnly = false) => {
        let at = Math.max(from, openMin);
        const list = taken[personId].filter((b) => !(hardOnly && b.soft)).sort((a, b) => a.start - b.start);
        for (const b of list) {
            if (b.end <= at) continue;
            if (b.start - at >= mins) break;
            at = Math.max(at, b.end);
        }
        return at + mins <= closeMin ? at : null;
    };

    const fewestTurns = (a, b) => turns[a.id] - turns[b.id] || cameIn(a) - cameIn(b) || a.sort - b.sort;

    /** Earliest start wins. If several techs can start then, fewest turns wins. */
    const bestSpot = (list, job, from) => {
        const options = list
            .filter((t) => canDo(t, job.serviceIds))
            .map((tech) => ({ tech, start: firstGap(tech.id, job.mins, from) }))
            .filter((o) => o.start != null);
        if (!options.length) return null;
        const start = Math.min(...options.map((o) => o.start));
        const [tech] = options.filter((o) => o.start === start).map((o) => o.tech).sort(fewestTurns);
        return { tech, start };
    };

    const put = (tech, job, start, kind, late = 0) => {
        const end = start + job.mins;
        blocks[tech.id].push({ job, start, end, kind, late });
        taken[tech.id].push({ start, end, soft: true });
        // A held booking hasn't used a turn yet, so it can't cost anyone a walk-in now.
        if (kind === 'hold') held[tech.id] += 1;
        else turns[tech.id] += jobTurn(data, job);
        spots[job.id] = { tech, start, end };
        return spots[job.id];
    };

    for (const job of jobs.filter((j) => j.status === 'booked' && !j.personId).sort(byStart)) {
        const start = Math.max(job.startMin, now ?? 0);
        const free = (list) =>
            list
                .filter((t) => canDo(t, job.serviceIds) && !isTaken(t.id, start, start + job.mins))
                .sort((a, b) => held[a.id] - held[b.id] || fewestTurns(a, b))[0];
        const tech = free(pool) ?? free(bookable);
        const next = tech ? { tech, start } : bestSpot(bookable, job, start);
        if (next) put(next.tech, job, next.start, 'hold', next.start - job.startMin);
        else warnings.push(`${job.name} at ${clockText(job.startMin)}: no tech has room for this booking.`);
    }

    /** Give a walk-in a spot. `avoid` keeps split services on different techs. */
    const place = (job, kind, avoid = []) => {
        const list = job.personId ? pool.filter((t) => t.id === job.personId) : pool.filter((t) => !avoid.includes(t.id));
        const spot = bestSpot(list, job) ?? (job.personId ? null : bestSpot(pool, job));
        return spot ? put(spot.tech, job, spot.start, kind) : null;
    };
    if (isToday) waitingOn(data, day).filter((j) => j.id !== skipId).forEach((j) => place(j, 'waiting'));

    for (const tech of techs) {
        for (const b of blocks[tech.id]) {
            const isLate = b.late >= 10 && (b.kind === 'booked' || b.kind === 'hold') && b.start > (now ?? -1);
            if (isLate) warnings.push(`${b.job.name}'s ${clockText(b.job.startMin)} booking can start about ${clockText(b.start)} with ${tech.name}.`);
        }
    }
    return { day, isToday, now, techs, blocks, turns, spots, warnings, pool, bookable, isTaken, firstGap, bestSpot, place };
}

/** Open stretches of a tech's day, at least 15 minutes long. */
export function openGaps(plan, personId, from, closeMin) {
    const gaps = [];
    let at = from;
    const list = plan.blocks[personId].filter((b) => b.kind !== 'done').sort((a, b) => a.start - b.start);
    for (const b of list) {
        if (b.end <= at) continue;
        if (b.start - at >= 15) gaps.push({ start: at, end: b.start });
        at = Math.max(at, b.end);
    }
    if (closeMin - at >= 15) gaps.push({ start: at, end: closeMin });
    return gaps;
}

/** 'Busy to 1:50', 'Free to 2:15'… for the top of a tech's column. */
export function techStatus(data, plan, tech) {
    const list = plan.blocks[tech.id].filter((b) => !['done', 'waiting', 'new'].includes(b.kind)).sort((a, b) => a.start - b.start);
    if (!plan.isToday) return `${list.filter((b) => b.kind === 'booked' || b.kind === 'hold').length} booked`;
    const shift = shiftOf(data, tech.id, plan.day);
    if (!shift) return 'Not in yet';
    if (shift.outMin != null) return 'Gone for today';
    if (shift.onBreak) return 'On break';
    let until = plan.now;
    for (const b of list) if (b.start <= until && b.end > until) until = b.end;
    if (until > plan.now) return `Busy to ${clockText(until, false)}`;
    const next = list.find((b) => b.start > plan.now);
    return next ? `Free to ${clockText(next.start, false)}` : 'Free';
}

/** The tech the front desk should call: free this minute, fewest turns. */
export function nextUp(data, plan) {
    if (!plan.isToday) return null;
    const free = plan.pool.filter((t) => techStatus(data, plan, t).startsWith('Free'));
    const cameIn = (t) => shiftOf(data, t.id, plan.day).inMin;
    return free.sort((a, b) => turnsOf(data, a.id, plan.day) - turnsOf(data, b.id, plan.day) || cameIn(a) - cameIn(b))[0] ?? null;
}
