import assert from 'node:assert/strict';
import test from 'node:test';
import { newId } from './newId.js';
import { checkSlot, dayBoard, extendVisit, firstOpening, fitAt, newArrivals, newWalkInWait, placePatch, shiftKey, techStatus, waitingOn, waitPatch, waitText } from './board.js';

const DAY = '2026-12-23';
const index = (list) => Object.fromEntries(list.map((x) => [x.id, x]));
const tech = (id, sort) => ({ id, name: id, isTech: true, active: true, sort });
const job = (id, personId, startMin, mins = 60, extra = {}) => ({ id, day: DAY, kind: 'walk', status: 'booked', name: id, label: 'Gel', personId, startMin, mins, ...extra });
const waiting = (id, arrivedMin) => job(id, null, null, 60, { status: 'waiting', arrivedMin });
const world = ({ jobs = [], busy = [], off = [] } = {}) => ({
    salon: { openMin: 540, closeMin: 1140 },
    people: index([tech('Kim', 0), tech('Mai', 1), { ...tech('Desk', 2), isTech: false }]),
    services: {},
    jobs: index(jobs),
    shifts: Object.fromEntries(off.map((id) => [shiftKey(DAY, id), { day: DAY, personId: id, inMin: 0, outMin: 0 }])),
    busy,
});
const at = (min) => ({ day: DAY, min });
const boardAt = (options, min) => dayBoard(world(options), DAY, at(min));
const kinds = (board, id) => board.blocks[id].map((b) => b.kind);

test('blocks turn from next to now to done as the clock moves', () => {
    const jobs = [job('a', 'Kim', 600)];
    assert.deepEqual(kinds(boardAt({ jobs }, 590), 'Kim'), ['next']);
    assert.deepEqual(kinds(boardAt({ jobs }, 600), 'Kim'), ['now']);
    assert.deepEqual(kinds(boardAt({ jobs }, 660), 'Kim'), ['done']);
    assert.deepEqual(kinds(dayBoard(world({ jobs }), DAY, { day: '2026-12-24', min: 0 }), 'Kim'), ['done']);
});

test('the column header says when a tech is busy or free', () => {
    const jobs = [job('a', 'Kim', 600), job('b', 'Kim', 660), job('c', 'Mai', 720)];
    const board = boardAt({ jobs }, 610);
    const [kim, mai] = board.techs;
    assert.equal(techStatus(board, kim), 'Busy to 12:00');
    assert.equal(techStatus(board, mai), 'Free to 12:00');
    assert.equal(techStatus(boardAt({}, 610), mai), 'Free');
});

test('only techs get a column, and techs who are off go last', () => {
    const board = boardAt({ off: ['Kim'] }, 600);
    assert.deepEqual(board.techs.map((t) => [t.id, t.isOff]), [['Mai', false], ['Kim', true]]);
    assert.equal(techStatus(board, board.techs[1]), 'Off');
});

test('first opening: now if free, else the first full hour', () => {
    const jobs = [job('a', 'Kim', 600), job('b', 'Kim', 690)];
    const board = boardAt({ jobs }, 602);
    assert.equal(firstOpening(board, board.blocks.Mai), 600);
    assert.equal(firstOpening(board, board.blocks.Kim), 750); // the 30 minutes at 11:00 are too short
    assert.equal(firstOpening(board, board.blocks.Kim, { mins: 30 }), 660);
    assert.equal(firstOpening(board, board.blocks.Kim, { skipId: 'b' }), 660);
    const late = boardAt({}, 1100);
    assert.equal(firstOpening(late, late.blocks.Kim), null);
});

test('a tap lands on the quarter hour and never on top of someone', () => {
    const jobs = [job('a', 'Kim', 660)];
    const board = boardAt({ jobs }, 545);
    const { Kim } = board.blocks;
    assert.deepEqual(fitAt(board, Kim, 800), { start: 795, mins: 60 });
    assert.deepEqual(fitAt(board, Kim, 640), { start: 600, mins: 60 }); // slides up to fit the hour
    assert.equal(fitAt(board, Kim, 670), null);
    assert.deepEqual(fitAt(board, Kim, 670, { skipId: 'a' }), { start: 660, mins: 60 });
    // Between "now" and the next customer there may be less than an hour.
    const soon = boardAt({ jobs }, 622);
    assert.deepEqual(fitAt(soon, soon.blocks.Kim, 625), { start: 620, mins: 40 });
    // Above the "now" line fixes a late entry.
    assert.deepEqual(fitAt(soon, soon.blocks.Mai, 602), { start: 600, mins: 60 });
    // Past closing is allowed when tapped on purpose.
    assert.deepEqual(fitAt(board, Kim, 1125), { start: 1125, mins: 60 });
});

test('double bookings and personal time sit side by side', () => {
    const jobs = [job('a', 'Kim', 600), job('b', 'Kim', 630), job('c', 'Kim', 700)];
    const busy = [{ id: 'p', personId: 'Mai', day: DAY, start: 600, end: 720 }];
    const board = boardAt({ jobs, busy }, 545);
    assert.deepEqual(board.blocks.Kim.map((b) => [b.job.id, b.lane, b.lanes]), [['a', 0, 2], ['b', 1, 2], ['c', 0, 1]]);
    assert.equal(firstOpening(board, board.blocks.Mai, { from: 600 }), 720);
    // A visit that ended early is too short to stack above the next one.
    const short = boardAt({ jobs: [job('a', 'Kim', 600, 5), job('b', 'Kim', 605)] }, 545);
    assert.deepEqual(short.blocks.Kim.map((b) => b.lanes), [2, 2]);
});

test('a new walk-in waits behind everyone already waiting', () => {
    const jobs = [job('a', 'Kim', 600), job('b', 'Mai', 615)];
    const board = boardAt({ jobs }, 635);
    assert.equal(newWalkInWait(board, 0), 25); // Kim at 11:00
    assert.equal(newWalkInWait(board, 1), 40); // Mai at 11:15
    assert.equal(newWalkInWait(board, 2), 85); // Kim again at 12:00
    assert.equal(waitText(board, 0), 'A new walk-in waits about 25 min');
    assert.equal(waitText(boardAt({}, 603), 0), 'A new walk-in can start now');
    assert.equal(waitText(boardAt({}, 1130), 0), 'No openings left today');
    assert.equal(waitText(boardAt({ off: ['Kim', 'Mai'] }, 600), 0), 'No techs are working today');
});

test('waiting list: today only, first come first', () => {
    const data = world({ jobs: [waiting('late', 620), waiting('early', 600), { ...waiting('old', 500), day: '2026-12-22' }, job('a', 'Kim', 600)] });
    assert.deepEqual(waitingOn(data, DAY).map((j) => j.id), ['early', 'late']);
});

test('check-ins in the same minute keep their order', () => {
    const ids = [3, 1, 2].map((ms) => newId(1790000000000 + ms));
    const data = world({ jobs: ids.map((id) => waiting(id, 600)) });
    assert.deepEqual(waitingOn(data, DAY).map((j) => j.id), [ids[1], ids[2], ids[0]]);
    assert.match(ids[0], /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});

test('giving a customer to a tech and back', () => {
    const customer = waiting('w', 600);
    const placed = { ...customer, ...placePatch(customer, { day: DAY, personId: 'Kim', start: 615, mins: 60 }) };
    assert.deepEqual([placed.status, placed.kind, placed.personId, placed.startMin], ['booked', 'walk', 'Kim', 615]);
    assert.equal(placePatch(customer, { day: '2026-12-24', personId: 'Kim', start: 615, mins: 60 }).kind, 'appt');
    assert.equal(placePatch({ kind: 'block', day: DAY }, { day: '2026-12-24', personId: 'Kim', start: 615, mins: 60 }).kind, 'block');
    const back = { ...placed, ...waitPatch(placed, at(700)) };
    assert.deepEqual([back.status, back.personId, back.startMin, back.arrivedMin], ['waiting', null, null, 600]);
});

test('the form warns about busy times and suggests the next one', () => {
    const data = world({ jobs: [job('a', 'Kim', 600)], off: ['Mai'] });
    const slot = { day: DAY, personId: 'Kim', startMin: 630, mins: 60 };
    assert.deepEqual(checkSlot(data, at(545), slot), { text: 'Kim is busy 10:00 to 11:00 AM.', suggestion: 660 });
    assert.equal(checkSlot(data, at(545), slot, 'a').text, 'Kim is free then.');
    assert.equal(checkSlot(data, at(545), { ...slot, personId: 'Mai' }).text, 'Mai is off that day.');
    assert.match(checkSlot(data, at(545), { ...slot, startMin: 1100 }).text, /outside your hours/);
});

test('running long moves the next customers back, only as far as needed', () => {
    const jobs = [job('a', 'Kim', 600), job('b', 'Kim', 660), job('c', 'Kim', 730), job('d', 'Kim', 900)];
    const { blocks } = boardAt({ jobs }, 650);
    const { edits, moved } = extendVisit(blocks.Kim, jobs[0], 75);
    assert.deepEqual(edits.map((e) => [e.id, e.patch]), [['a', { mins: 75 }], ['b', { startMin: 675 }], ['c', { startMin: 735 }]]);
    assert.deepEqual(moved.map((j) => j.id), ['b', 'c']);
    assert.equal(extendVisit(blocks.Kim, jobs[3], 75).moved.length, 0);
});

test('new check-ins are noticed once', () => {
    const before = world({ jobs: [waiting('a', 600)] });
    const after = world({ jobs: [waiting('a', 600), waiting('b', 610), job('c', 'Kim', 600)] });
    assert.deepEqual(newArrivals(before, after).map((j) => j.id), ['b']);
    assert.equal(newArrivals(after, after).length, 0);
});
