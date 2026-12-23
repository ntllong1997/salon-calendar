import assert from 'node:assert/strict';
import test from 'node:test';
import { z } from 'zod';
import { newId } from './newId.js';
import { checkBooking, describeSpot, openGaps, planDay, shiftKey, techStatus, turnsOf, waitingOn } from './schedule.js';

const DAY = '2026-12-22';
const index = (list) => Object.fromEntries(list.map((x) => [x.id, x]));
const tech = (id, sort) => ({ id, name: id, isTech: true, active: true, sort, color: sort });
const job = (id, personId, startMin, mins, extra = {}) => ({
    id, day: DAY, kind: 'appt', status: 'booked', name: id, label: 'x', serviceIds: [], personId, startMin, mins, turn: 1, ...extra,
});
const waiting = (id, arrivedMin, mins = 45) => job(id, null, null, mins, { kind: 'walk', status: 'waiting', arrivedMin });
const world = ({ jobs = [], people = [tech('Kim', 0), tech('Mai', 1)], off = [], busy = [] } = {}) => ({
    salon: { openMin: 540, closeMin: 1140 },
    people: index(people),
    services: {},
    jobs: index(jobs),
    shifts: Object.fromEntries(off.map((p) => [shiftKey(DAY, p), { day: DAY, personId: p, inMin: 0, outMin: 0 }])),
    busy,
});
const at = (min) => ({ day: DAY, min });
const best = (data, min, mins = 45) => {
    const spot = planDay(data, DAY, at(min)).bestSpot(mins);
    return spot && [spot.tech.id, spot.start];
};

test('works with nobody clocked in: everyone counts unless marked off', () => {
    assert.deepEqual(best(world(), 600), ['Kim', 600]);
    assert.deepEqual(best(world({ off: ['Kim'] }), 600), ['Mai', 600]);
    assert.equal(best(world({ off: ['Kim', 'Mai'] }), 600), null);
});

test('fewest turns wins when several are free', () => {
    assert.deepEqual(best(world({ jobs: [job('a', 'Kim', 540, 30)] }), 600), ['Mai', 600]);
});

test('a walk-in uses a turn when given, a booking when its time comes', () => {
    const data = world({ jobs: [job('later', 'Kim', 900, 30), job('walk', 'Mai', 700, 30, { kind: 'walk' })] });
    assert.equal(turnsOf(data, 'Kim', at(600)), 0);
    assert.equal(turnsOf(data, 'Kim', at(900)), 1);
    assert.equal(turnsOf(data, 'Mai', at(600)), 1);
});

test('skips a tech whose next booking is too soon', () => {
    assert.deepEqual(best(world({ jobs: [job('a', 'Kim', 630, 60)] }), 600), ['Mai', 600]);
});

test('added time moves the next booking back', () => {
    const plan = planDay(world({ jobs: [job('a', 'Kim', 600, 70), job('b', 'Kim', 660, 30)] }), DAY, at(610));
    const b = plan.blocks.Kim.find((x) => x.job.id === 'b');
    assert.deepEqual([b.start, b.late, b.kind], [670, 10, 'booked']);
});

test('blocks are done, now or booked by the clock alone', () => {
    const plan = planDay(world({ jobs: [job('a', 'Kim', 540, 30), job('b', 'Kim', 590, 30), job('c', 'Kim', 700, 30)] }), DAY, at(600));
    assert.deepEqual(plan.blocks.Kim.map((b) => b.kind), ['done', 'now', 'booked']);
});

test('people already waiting go first, in order', () => {
    const data = world({ people: [tech('Kim', 0)], jobs: [waiting('w2', 595), waiting('w1', 590)] });
    const plan = planDay(data, DAY, at(600));
    assert.deepEqual([plan.spots.w1.start, plan.spots.w2.start], [600, 645]);
    assert.equal(plan.bestSpot(45).start, 690);
    assert.equal(plan.firstGap('Kim', 45, undefined, true), 600); // the desk can still pick someone out of order
});

test('personal time from a phone blocks walk-ins and warns about clashes', () => {
    const busy = [{ id: 'p', personId: 'Kim', day: DAY, start: 600, end: 720 }];
    const data = world({ busy, jobs: [job('a', 'Kim', 660, 30)] });
    const plan = planDay(data, DAY, at(600));
    assert.equal(plan.bestSpot(45).tech.id, 'Mai');
    assert.match(plan.warnings[0], /overlaps Kim's personal time/);
    assert.equal(techStatus(data, plan, data.people.Kim), 'Busy to 12:00');
});

test('what the client is told', () => {
    const spot = { tech: { name: 'Mai' }, start: 623 };
    assert.deepEqual(describeSpot(spot, 600), { wait: 'About 25 min', when: 'Mai at 10:23 AM', isNow: false });
    assert.equal(describeSpot(spot, 623).when, 'Mai is free now');
    assert.equal(describeSpot(null, 600).wait, 'No opening left today');
});

test('booking check: clash, suggestion, off, hours', () => {
    const data = world({ jobs: [job('a', 'Kim', 600, 60)], off: ['Mai'] });
    const form = { day: DAY, personId: 'Kim', startMin: 630, mins: 45 };
    assert.deepEqual(checkBooking(data, at(540), form), { text: 'Kim is taken 10:00 to 11:00 AM.', suggestion: 660 });
    assert.equal(checkBooking(data, at(540), form, 'a').text, ''); // changing the same booking
    assert.match(checkBooking(data, at(540), { ...form, personId: 'Mai' }).text, /off that day/);
    assert.match(checkBooking(data, at(540), { ...form, startMin: 1120 }).text, /outside your hours/);
});

test('open gaps', () => {
    const plan = planDay(world({ jobs: [job('a', 'Kim', 630, 60)] }), DAY, at(600));
    assert.deepEqual(openGaps(plan, 'Kim', 600, 1140), [{ start: 600, end: 630 }, { start: 690, end: 1140 }]);
});

test('two walk-ins in the same minute keep their place in line', () => {
    const [first, second] = [newId(1_800_000_000_000), newId(1_800_000_000_001)];
    const line = waitingOn(world({ jobs: [waiting(second, 600), waiting(first, 600)] }), DAY).map((j) => j.id);
    assert.deepEqual(line, [first, second]);
    assert.ok(z.uuid().safeParse(first).success);
});
