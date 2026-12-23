// What a page may send to /api/changes. Every field is checked here; who may
// change which table is decided in lib/server/changes.js.
import { z } from 'zod';

const id = z.uuid();
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const minute = z.number().int().min(0).max(1440);
const text = (max, min = 0) => z.string().trim().min(min).max(max);

const fields = {
    jobs: z.strictObject({
        day,
        kind: z.enum(['appt', 'walk', 'block']),
        status: z.enum(['booked', 'waiting', 'gone']),
        name: text(60),
        phone: text(24),
        note: text(200),
        serviceIds: z.array(id).max(20),
        label: text(400),
        mins: z.number().int().min(1).max(720),
        personId: id.nullable(),
        startMin: minute.nullable(),
        arrivedMin: minute.nullable(),
    }),
    // A shift row with an outMin means the tech is off that day.
    shifts: z.strictObject({ day, personId: id, inMin: minute, outMin: minute }),
    people: z.strictObject({
        name: text(40, 1),
        role: z.enum(['owner', 'editor', 'viewer']),
        isTech: z.boolean(),
        sort: z.number().int().min(0).max(10000),
        active: z.boolean(),
    }),
    services: z.strictObject({
        name: text(40, 1),
        sort: z.number().int().min(0).max(10000),
        active: z.boolean(),
    }),
    salon: z.strictObject({ name: text(60, 1), openMin: minute, closeMin: minute }),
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

/** What the check-in tablet may send. */
export const checkinSchema = z.strictObject({ id, name: text(40, 1), serviceIds: z.array(id).min(1).max(20) });
