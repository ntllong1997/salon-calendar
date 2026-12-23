import assert from 'node:assert/strict';
import test from 'node:test';
import { quoteWalkIn } from './walkIn.js';
import { nextUp, openGaps, planDay, shiftKey, techStatus, turnsOf } from './schedule.js';

const DAY = '2026-12-22';
const index = (list) => Object.fromEntries(list.map((x) => [x.id, x]));
const tech = (id, sort, extra = {}) => ({ id, name: id, isTech: true, active: true, cant: [], sort, color: sort, ...extra });
const job = (id, personId, startMin, mins, extra = {}) => ({
    id, day: DAY, kind: 'appt', status: 'booked', name: id, label: 'x', serviceIds: ['gel'], personId, startMin, mins, turn: 1, requested: Boolean(personId), ...extra,
});
const world = ({ jobs = [], people = [tech('Kim', 0), tech('Mai', 1)], shifts = [['Kim', 540], ['Mai', 550]], busy = [], requestTurn = 0.5 } = {}) => ({
    salon: { openMin: 540, closeMin: 1140, requestTurn },
    people: index(people),
    services: { gel: { id: 'gel', name: 'Gel', mins: 45, turn: 1, active: true } },
    jobs: index(jobs),
    shifts: Object.fromEntries(shifts.map(([p, inMin, x]) => [shiftKey(DAY, p), { day: DAY, personId: p, inMin, outMin: null, onBreak: false, ...x }])),
    adjustments: {},
    busy,
});
const at = (min) => ({ day: DAY, min });
const walkIn = { id: 'new', serviceIds: ['gel'], mins: 45, turn: 1, personId: null };

test('everyone free: fewest turns, then who came in first', () => {
    const data = world();
    assert.equal(planDay(data, DAY, at(600)).place(walkIn, 'new').tech.id, 'Kim');
    data.jobs.a = job('a', 'Kim', 540, 30, { status: 'done', requested: false, beganMin: 540, endedMin: 570 });
    assert.equal(planDay(data, DAY, at(600)).place(walkIn, 'new').tech.id, 'Mai');
});

test('skips a tech whose next booking is too soon', () => {
    const data = world({ jobs: [job('a', 'Kim', 630, 60)] });
    const spot = planDay(data, DAY, at(600)).place(walkIn, 'new');
    assert.deepEqual([spot.tech.id, spot.start], ['Mai', 600]);
});

test('late work pushes the next booking and the wait', () => {
    const data = world({
        people: [tech('Kim', 0)],
        shifts: [['Kim', 540]],
        jobs: [job('a', 'Kim', 560, 30, { status: 'working', beganMin: 560 }), job('b', 'Kim', 600, 60)],
    });
    const plan = planDay(data, DAY, at(620)); // 30 min over
    assert.equal(plan.blocks.Kim.find((b) => b.job.id === 'b').start, 625);
    assert.equal(plan.place(walkIn, 'new').start, 685);
    assert.match(plan.warnings[0], /b's 10:00 AM booking can start about 10:25 AM/);
});

test('people already waiting go first', () => {
    const wait = job('w', null, null, 45, { status: 'waiting', arrivedMin: 590, kind: 'walk', requested: false });
    const data = world({ people: [tech('Kim', 0)], shifts: [['Kim', 540]], jobs: [wait] });
    assert.equal(planDay(data, DAY, at(600)).place(walkIn, 'new').start, 645);
});

test('an "any tech" booking holds a spot so walk-ins cannot take the last one', () => {
    const data = world({ people: [tech('Kim', 0)], shifts: [['Kim', 540]], jobs: [job('h', null, 630, 60)] });
    const plan = planDay(data, DAY, at(600));
    assert.equal(plan.spots.h.tech.id, 'Kim');
    assert.equal(plan.place(walkIn, 'new').start, 690);
});

test('personal time from a phone blocks walk-ins and warns about clashes', () => {
    const busy = [{ id: 'p', personId: 'Kim', day: DAY, start: 600, end: 720 }];
    const data = world({ busy, jobs: [job('a', 'Kim', 660, 30)] });
    const plan = planDay(data, DAY, at(600));
    assert.equal(plan.place(walkIn, 'new').tech.id, 'Mai');
    assert.match(plan.warnings[0], /overlaps Kim's personal time/);
    assert.equal(techStatus(data, plan, data.people.Kim), 'Busy to 12:00');
});

test('techs who are on break, gone, or not trained are not offered', () => {
    const data = world({ people: [tech('Kim', 0), tech('Mai', 1, { cant: ['gel'] })], shifts: [['Kim', 540, { onBreak: true }], ['Mai', 550]] });
    assert.equal(planDay(data, DAY, at(600)).place(walkIn, 'new'), null);
});

test('split services go to different techs', () => {
    const plan = planDay(world(), DAY, at(600));
    const first = plan.place(walkIn, 'new');
    const second = plan.place({ ...walkIn, id: 'new2' }, 'new', [first.tech.id]);
    assert.notEqual(first.tech.id, second.tech.id);
});

test('a requested client uses the turn the salon chose', () => {
    const jobs = [job('a', 'Kim', 540, 45, { status: 'done', beganMin: 540, endedMin: 585 })];
    assert.equal(turnsOf(world({ jobs, requestTurn: 0 }), 'Kim', DAY), 0);
    assert.equal(turnsOf(world({ jobs, requestTurn: 0.5 }), 'Kim', DAY), 0.5);
    assert.equal(turnsOf(world({ jobs, requestTurn: 1 }), 'Kim', DAY), 1);
});

test('nothing left before closing', () => {
    assert.equal(planDay(world(), DAY, at(1120)).place(walkIn, 'new'), null);
});

test('open gaps and next up', () => {
    const data = world({ jobs: [job('a', 'Kim', 630, 60)] });
    const plan = planDay(data, DAY, at(600));
    assert.deepEqual(openGaps(plan, 'Kim', 600, 1140), [{ start: 600, end: 630 }, { start: 690, end: 1140 }]);
    assert.equal(nextUp(data, plan).id, 'Kim');
});

test('a held booking later does not cost a tech the walk-in now', () => {
    const data = world({ jobs: [job('h', null, 700, 45, { requested: false })] });
    const plan = planDay(data, DAY, at(600));
    assert.equal(plan.spots.h.tech.id, 'Kim');
    assert.equal(nextUp(data, plan).id, 'Kim');
    assert.equal(plan.place(walkIn, 'new').tech.id, 'Kim');
});

test('several held bookings spread across techs', () => {
    const jobs = [700, 800].map((min, i) => job(`h${i}`, null, min, 45, { requested: false }));
    const plan = planDay(world({ jobs }), DAY, at(600));
    assert.notEqual(plan.spots.h0.tech.id, plan.spots.h1.tech.id);
});

test('the wait readout: with and without a service picked', () => {
    const jobs = ['Kim', 'Mai'].map((p) => job(p + 1, p, 590, 33, { status: 'working', beganMin: 590 }));
    const none = { serviceIds: [], isSplit: false, personId: null, name: '' };
    assert.deepEqual([quoteWalkIn(world({ jobs }), at(600), none).title], ['25 min']);
    const quote = quoteWalkIn(world({ jobs }), at(600), { ...none, serviceIds: ['gel'] });
    assert.deepEqual([quote.title, quote.detail, quote.canStart], ['25 min', 'Kim at 10:23 AM, done about 11:08 AM', false]);
});
