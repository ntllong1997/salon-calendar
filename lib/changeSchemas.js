// What a page may send to /api/changes. Every field is checked here; who may
// change which table is decided in lib/server/changes.js.
import { z } from 'zod';

const id = z.uuid();
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const minute = z.number().int().min(0).max(1440);
const turn = z.union([z.literal(0), z.literal(0.5), z.literal(1)]);
const text = (max, min = 0) => z.string().trim().min(min).max(max);

const fields = {
    jobs: z.strictObject({
        day,
        kind: z.enum(['appt', 'walk', 'block']),
        status: z.enum(['booked', 'waiting', 'working', 'done', 'gone']),
        name: text(60),
        phone: text(24),
        note: text(200),
        serviceIds: z.array(id).max(20),
        label: text(400),
        mins: z.number().int().min(1).max(720),
        turn: z.number().min(0).max(20),
        personId: id.nullable(),
        requested: z.boolean(),
        startMin: minute.nullable(),
        beganMin: minute.nullable(),
        endedMin: minute.nullable(),
        arrivedMin: minute.nullable(),
        toldMin: minute.nullable(),
    }),
    shifts: z.strictObject({ day, personId: id, inMin: minute, outMin: minute.nullable(), onBreak: z.boolean() }),
    adjustments: z.strictObject({ day, personId: id, amount: z.number().min(-5).max(5), reason: text(80, 1), atMin: minute }),
    people: z.strictObject({
        name: text(40, 1),
        role: z.enum(['owner', 'editor', 'viewer']),
        isTech: z.boolean(),
        color: z.number().int().min(0).max(50),
        sort: z.number().int().min(0).max(10000),
        cant: z.array(id).max(100),
        active: z.boolean(),
    }),
    services: z.strictObject({
        name: text(40, 1),
        mins: z.number().int().min(5).max(480),
        turn,
        sort: z.number().int().min(0).max(10000),
        active: z.boolean(),
    }),
    salon: z.strictObject({ name: text(60, 1), openMin: minute, closeMin: minute, requestTurn: turn }),
};

const shiftId = z.string().regex(/^\d{4}-\d{2}-\d{2}_[0-9a-f-]{36}$/);

/** op: 'add' needs the fields, 'edit' only the changed ones, 'delete' none. */
const change = (table) => {
    const base = { table: z.literal(table), id: table === 'shifts' ? shiftId : id };
    return [
        z.strictObject({ ...base, op: z.literal('add'), values: table === 'jobs' ? fields.jobs.partial().required({ day: true, kind: true, status: true, mins: true }) : fields[table] }),
        z.strictObject({ ...base, op: z.literal('edit'), values: fields[table].partial() }),
        z.strictObject({ ...base, op: z.literal('delete') }),
    ];
};

export const changesSchema = z.strictObject({
    changes: z.array(z.union(Object.keys(fields).flatMap(change))).min(1).max(60),
});
