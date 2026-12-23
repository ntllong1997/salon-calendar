import 'server-only';
import { VISIT_MINS } from '../board';
import { createAdminClient } from './admin';
import { TABLES, toSnake } from './rows';
import { hasRole, newToken } from './session';

const ROLE_FOR = { jobs: 'editor', shifts: 'editor', people: 'owner', services: 'owner', salon: 'owner' };
const CAN_DELETE = ['jobs', 'shifts', 'people', 'services']; // used by Undo

// The table still has a length and turn per service. The site plans every visit as an hour instead.
export const SERVICE_DEFAULTS = { mins: VISIT_MINS, turn: 1 };

/** Why these changes aren't allowed, or null. */
export function refusal(person, changes) {
    for (const change of changes) {
        if (!hasRole(person, ROLE_FOR[change.table])) return "You don't have permission to do that.";
        if (change.op === 'delete' && !CAN_DELETE.includes(change.table)) return "That can't be deleted.";
        if (change.table === 'salon' && (change.op !== 'edit' || change.id !== person.salon_id)) return 'Not allowed.';
        // The signed-in owner can't lock themselves out, so there is always an owner.
        const isMe = change.table === 'people' && change.id === person.id;
        if (isMe && (change.op === 'delete' || change.values.active === false || (change.values.role ?? 'owner') !== 'owner')) {
            return "You can't remove yourself or change your own role.";
        }
    }
    return null;
}

const matchId = (query, { table, id }) => {
    if (table !== 'shifts') return query.eq('id', id);
    const [day, personId] = id.split('_');
    return query.eq('day', day).eq('person_id', personId);
};

function rowFor(change, person) {
    const row = toSnake(change.values);
    if (change.table === 'jobs') Object.assign(row, { updated_by: person.id, updated_at: new Date().toISOString() });
    if (change.table === 'services' && change.op === 'add') Object.assign(row, SERVICE_DEFAULTS);
    if (change.table === 'people' && row.active === false) Object.assign(row, { link_hash: null, phone_calendar_url: null });
    return row;
}

async function applyOne(db, change, person) {
    const table = db.from(TABLES[change.table]);
    const scope = (query) => matchId(change.table === 'salon' ? query : query.eq('salon_id', person.salon_id), change);
    if (change.op === 'delete') return scope(table.delete());
    const row = rowFor(change, person);
    if (change.op === 'edit') return scope(table.update(row));
    if (change.table === 'people') row.calendar_token = newToken();
    if (change.table !== 'shifts') row.id = change.id;
    return table.insert({ ...row, salon_id: person.salon_id });
}

export async function applyChanges(person, changes) {
    const db = createAdminClient();
    for (const change of changes) {
        const { error } = await applyOne(db, change, person);
        if (error) throw error;
    }
    // Someone who left shouldn't keep blocking time from their phone.
    const left = changes.filter((c) => c.table === 'people' && c.values?.active === false).map((c) => c.id);
    if (!left.length) return;
    const { error } = await db.from('salon_phone_busy').delete().eq('salon_id', person.salon_id).in('person_id', left);
    if (error) throw error;
}
