// The board's rules: who is busy when, where a customer fits, and how long a
// new walk-in waits. Pure functions over the data from /api/state.
//
// data = { salon, people, services, jobs, shifts, busy }: objects keyed by id,
// except salon (one row) and busy (an array).
//
// Relative imports only, so `node --test` can load this file.
import { clockText, durationText } from './time.js';

/** Every visit is planned as about an hour, whatever the service. */
export const VISIT_MINS = 60;
const SNAP = 15; // taps on the board land on quarter hours
const DAY_END = 1440;
export const MIN_SEEN = 15; // shorter blocks are still drawn this tall, so they can be read and tapped

export const shiftKey = (day, personId) => `${day}_${personId}`;

/** Techs work every day unless the salon marks them off. */
export const isOff = (data, personId, day) => data.shifts[shiftKey(day, personId)]?.outMin != null;

export const activeServices = (data) =>
    Object.values(data.services)
        .filter((s) => s.active)
        .sort((a, b) => a.sort - b.sort);

export const labelFor = (data, serviceIds) =>
    serviceIds
        .map((id) => data.services[id]?.name)
        .filter(Boolean)
        .join(' + ');

/** Everyone with a column. Techs who are off go last. */
export const techsOn = (data, day) =>
    Object.values(data.people)
        .filter((p) => p.isTech && p.active)
        .map((p) => ({ ...p, isOff: isOff(data, p.id, day) }))
        .sort((a, b) => a.isOff - b.isOff || a.sort - b.sort || a.name.localeCompare(b.name));

/** Customers checked in but not given to a tech, first come first. Ids start with the time (lib/newId.js). */
export const waitingOn = (data, day) =>
    Object.values(data.jobs)
        .filter((j) => j.day === day && j.status === 'waiting')
        .sort((a, b) => a.arrivedMin - b.arrivedMin || a.id.localeCompare(b.id));

/** Blocks at the same time sit side by side: each gets a lane out of `lanes`. */
function withLanes(blocks) {
    const sorted = [...blocks].sort((a, b) => a.start - b.start || b.end - a.end);
    const seenEnd = (b) => Math.max(b.end, b.start + MIN_SEEN);
    const groups = [];
    let groupEnd = -1;
    for (const block of sorted) {
        if (block.start >= groupEnd) groups.push([]);
        const group = groups.at(-1);
        const taken = group.filter((b) => seenEnd(b) > block.start).map((b) => b.lane);
        let lane = 0;
        while (taken.includes(lane)) lane += 1;
        group.push({ ...block, lane });
        groupEnd = Math.max(groupEnd, seenEnd(block));
    }
    return groups.flatMap((group) => {
        const lanes = Math.max(...group.map((b) => b.lane)) + 1;
        return group.map((b) => ({ ...b, lanes }));
    });
}

/**
 * One day, laid out. `clock` is { day, min }: now at the salon.
 * A block's kind is 'now', 'next', 'done', 'block' (time off) or 'phone'.
 */
export function dayBoard(data, day, clock) {
    const isToday = day === clock.day;
    const now = isToday ? clock.min : null;
    const kindOf = (job, end) => {
        if (job.kind === 'block') return 'block';
        if (day < clock.day || (isToday && end <= now)) return 'done';
        return isToday && job.startMin <= now ? 'now' : 'next';
    };
    const techs = techsOn(data, day);
    const booked = Object.values(data.jobs).filter((j) => j.day === day && j.status === 'booked');
    const blocks = {};
    for (const tech of techs) {
        const jobs = booked
            .filter((j) => j.personId === tech.id)
            .map((job) => ({ job, start: job.startMin, end: job.startMin + job.mins, kind: kindOf(job, job.startMin + job.mins) }));
        const personal = data.busy
            .filter((b) => b.personId === tech.id && b.day === day)
            .map((b) => ({ job: { id: b.id, name: 'Personal time', label: '' }, start: b.start, end: b.end, kind: 'phone' }));
        blocks[tech.id] = withLanes([...jobs, ...personal]);
    }
    const { openMin, closeMin } = data.salon;
    return { day, isToday, isPast: day < clock.day, now, techs, blocks, openMin, closeMin };
}

/** The free stretches between blocks. `skipId` leaves out the one being moved. */
function gapsBetween(blocks, from, to, skipId) {
    const gaps = [];
    let at = from;
    for (const b of [...blocks].sort((x, y) => x.start - y.start)) {
        if (b.job.id === skipId || b.end <= at) continue;
        if (b.start > at) gaps.push({ start: at, end: Math.min(b.start, to) });
        at = b.end;
    }
    if (to > at) gaps.push({ start: at, end: to });
    return gaps.filter((g) => g.end > g.start);
}

/** Someone who starts "now" shows as started, not as a few minutes away. */
const startNow = (min) => Math.floor(min / 5) * 5;

/** The first time a tech has `mins` free before closing, or null. */
export function firstOpening(board, blocks, { mins = VISIT_MINS, from = 0, skipId } = {}) {
    const start = Math.max(board.openMin, startNow(board.now ?? 0), from);
    return gapsBetween(blocks, start, board.closeMin, skipId).find((g) => g.end - g.start >= mins)?.start ?? null;
}

/**
 * Where a tap at `min` puts a customer: on the quarter hour, inside the free
 * stretch that was tapped. Null when the tech is busy then.
 */
export function fitAt(board, blocks, min, { mins = VISIT_MINS, skipId } = {}) {
    const gap = gapsBetween(blocks, 0, DAY_END, skipId).find((g) => min >= g.start && min < g.end);
    if (!gap) return null;
    // A tap below the "now" line never lands in the past. One above it may: that fixes a late entry.
    const earliest = board.now != null && min >= board.now ? Math.max(gap.start, startNow(board.now)) : gap.start;
    const wanted = Math.max(Math.floor(min / SNAP) * SNAP, earliest);
    const start = wanted + mins > gap.end ? Math.max(earliest, gap.end - mins) : wanted;
    const fits = Math.min(mins, gap.end - start);
    return fits >= SNAP ? { start, mins: fits } : null;
}

/** What a tech is already doing in that stretch, or undefined. */
export const clashAt = (blocks, start, mins, skipId) => blocks.find((b) => b.job.id !== skipId && b.start < start + mins && b.end > start);

/** 'Busy to 1:50', 'Free to 2:15'… for the top of a tech's column. */
export function techStatus(board, tech) {
    if (tech.isOff) return 'Off';
    const list = board.blocks[tech.id];
    if (!board.isToday) return `${list.filter((b) => b.kind !== 'phone' && b.kind !== 'block').length} booked`;
    const [gap] = gapsBetween(list, board.now, DAY_END);
    if (!gap) return 'Busy all day';
    if (gap.start > board.now) return `Busy to ${clockText(gap.start, false)}`;
    return gap.end < DAY_END ? `Free to ${clockText(gap.end, false)}` : 'Free';
}

/** Minutes a new walk-in waits once everyone already waiting has a tech, or null if there's no room. */
export function newWalkInWait(board, waitingCount) {
    const lists = board.techs.filter((t) => !t.isOff).map((t) => [...board.blocks[t.id]]);
    let start = null;
    for (let i = 0; i <= waitingCount; i++) {
        const options = lists.map((list) => ({ list, start: firstOpening(board, list) })).filter((o) => o.start != null);
        if (!options.length) return null;
        const best = options.reduce((a, b) => (b.start < a.start ? b : a));
        best.list.push({ job: { id: `wait-${i}` }, start: best.start, end: best.start + VISIT_MINS });
        start = best.start;
    }
    return Math.max(0, start - board.now);
}

export function waitText(board, waitingCount) {
    if (!board.techs.some((t) => !t.isOff)) return 'No techs are working today';
    const wait = newWalkInWait(board, waitingCount);
    if (wait == null) return 'No openings left today';
    return wait === 0 ? 'A new walk-in can start now' : `A new walk-in waits about ${durationText(Math.ceil(wait / 5) * 5)}`;
}

/** Is this time any good? { text, suggestion? } for the edit form. */
export function checkSlot(data, clock, { day, personId, startMin, mins }, skipId) {
    const board = dayBoard(data, day, clock);
    const tech = board.techs.find((t) => t.id === personId);
    if (!tech) return { text: '' };
    if (tech.isOff) return { text: `${tech.name} is off that day.` };
    const blocks = board.blocks[personId];
    const clash = clashAt(blocks, startMin, mins, skipId);
    if (clash) {
        return {
            text: `${tech.name} is busy ${clockText(clash.start, false)} to ${clockText(clash.end)}.`,
            suggestion: firstOpening(board, blocks, { mins, from: startMin, skipId }),
        };
    }
    const { openMin, closeMin } = data.salon;
    const isOutside = startMin < openMin || startMin + mins > closeMin;
    return { text: isOutside ? `That runs outside your hours, ${clockText(openMin)} to ${clockText(closeMin)}.` : `${tech.name} is free then.` };
}

/** The change that gives a customer to a tech. Moved to another day, a walk-in becomes a booking. */
export const placePatch = (job, { day, personId, start, mins }) => ({
    status: 'booked',
    kind: job.kind === 'walk' && day !== job.day ? 'appt' : job.kind,
    day,
    personId,
    startMin: start,
    mins,
});

/** The change that puts someone (back) on today's waiting list. */
export const waitPatch = (job, clock) => ({
    status: 'waiting',
    kind: 'walk',
    day: clock.day,
    personId: null,
    startMin: null,
    mins: VISIT_MINS,
    arrivedMin: job?.day === clock.day ? (job.arrivedMin ?? clock.min) : clock.min,
});

/**
 * Someone runs long: their visit gets `mins`, and whoever comes next with that
 * tech moves back just enough. Returns { edits, moved }, moved = those customers.
 */
export function extendVisit(blocks, job, mins) {
    const edits = [{ table: 'jobs', id: job.id, patch: { mins } }];
    const moved = [];
    let end = job.startMin + mins;
    const later = blocks.filter((b) => b.kind !== 'phone' && b.job.id !== job.id && b.start >= job.startMin + job.mins);
    for (const { job: next, start } of later.sort((a, b) => a.start - b.start)) {
        if (start >= end) break;
        edits.push({ table: 'jobs', id: next.id, patch: { startMin: end } });
        moved.push(next);
        end += next.mins;
    }
    return { edits, moved };
}

/** Customers who checked in since the last look, for a heads-up on the board. */
export const newArrivals = (before, after) => Object.values(after.jobs).filter((j) => j.status === 'waiting' && !before.jobs[j.id]);
