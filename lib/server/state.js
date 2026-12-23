import 'server-only';
import { addDays, fromSalonTime, toSalonTime } from '../time';
import { createAdminClient, fetchAll } from './admin';
import { toCamel } from './rows';
import { hasRole } from './session';

const PAST_DAYS = 7;
const BUSY_DAYS = 60;

const JOB_COLUMNS =
    'id, day, kind, status, name, phone, note, service_ids, label, mins, turn, person_id, requested, start_min, began_min, ended_min, arrived_min, told_min';
const PEOPLE_COLUMNS = 'id, name, role, is_tech, color, sort, cant, active, link_hash';

const byId = (rows) => Object.fromEntries(rows.map((row) => [row.id, row]));

/** Client phone numbers and notes are for people who can edit bookings. */
const hideContact = (job) => ({ ...job, phone: '', note: '' });

/** One busy time -> a piece per salon day it touches. */
function busyByDay(row, timeZone) {
    const start = toSalonTime(new Date(row.starts_at), timeZone);
    const end = toSalonTime(new Date(row.ends_at), timeZone);
    const pieces = [];
    for (let day = start.day; day <= end.day; day = addDays(day, 1)) {
        const from = day === start.day ? start.min : 0;
        const to = day === end.day ? end.min : 1440;
        if (to > from) pieces.push({ id: `${row.id}-${day}`, personId: row.person_id, day, start: from, end: to });
    }
    return pieces;
}

/** Everything one signed-in person's page needs. */
export async function loadState(me) {
    const db = createAdminClient();
    const { salon } = me;
    const today = toSalonTime(new Date(), salon.time_zone).day;
    const from = addDays(today, -PAST_DAYS);
    const mine = (table, columns) => db.from(table).select(columns).eq('salon_id', salon.id);

    const [people, services, jobs, shifts, adjustments, busy] = await Promise.all([
        fetchAll(() => mine('salon_people', PEOPLE_COLUMNS), ['id']),
        fetchAll(() => mine('salon_services', 'id, name, mins, turn, sort, active'), ['id']),
        fetchAll(() => mine('salon_jobs', JOB_COLUMNS).gte('day', from), ['id']),
        fetchAll(() => mine('salon_shifts', 'day, person_id, in_min, out_min, on_break').gte('day', from), ['day', 'person_id']),
        fetchAll(() => mine('salon_turn_adjustments', 'id, day, person_id, amount, reason, at_min').gte('day', from), ['id']),
        fetchAll(
            () =>
                mine('salon_phone_busy', 'id, person_id, starts_at, ends_at')
                    .gt('ends_at', fromSalonTime(today, 0, salon.time_zone).toISOString())
                    .lt('starts_at', fromSalonTime(addDays(today, BUSY_DAYS), 0, salon.time_zone).toISOString()),
            ['id']
        ),
    ]);

    const isOwner = hasRole(me, 'owner');
    const showJob = hasRole(me, 'editor') ? (job) => job : hideContact;
    return {
        me: {
            id: me.id,
            role: me.role,
            isTech: me.is_tech,
            calendarToken: me.is_tech ? me.calendar_token : null,
            phoneCalendarUrl: me.phone_calendar_url,
            phoneCalendarError: me.phone_calendar_error,
        },
        salon: {
            id: salon.id,
            name: salon.name,
            openMin: salon.open_min,
            closeMin: salon.close_min,
            requestTurn: salon.request_turn,
            timeZone: salon.time_zone,
        },
        people: byId(people.map(({ link_hash, ...p }) => ({ ...toCamel(p), ...(isOwner ? { hasLink: Boolean(link_hash) } : {}) }))),
        services: byId(services.map(toCamel)),
        jobs: byId(jobs.map(toCamel).map(showJob)),
        shifts: Object.fromEntries(shifts.map((s) => [`${s.day}_${s.person_id}`, toCamel(s)])),
        adjustments: byId(adjustments.map(toCamel)),
        busy: busy.flatMap((row) => busyByDay(row, salon.time_zone)),
        changedAt: salon.changed_at,
    };
}

/** Tell every open page there is something new. */
export async function markChanged(salonId) {
    const { data, error } = await createAdminClient()
        .from('salon_salons')
        .update({ changed_at: new Date().toISOString() })
        .eq('id', salonId)
        .select('*')
        .single();
    if (error) throw error;
    return data;
}
