import 'server-only';
import { createHmac } from 'node:crypto';
import { cookies } from 'next/headers';
import { createAdminClient, fetchAll } from './admin';
import { hasRole, isSameSecret } from './session';

// The check-in tablet has its own key. It can only add someone to today's
// waiting list, never open the board. The key is a person's id plus a
// signature made from their private link's hash, so replacing that person's
// link, or removing them, also stops the tablets set up with it.

export const CHECKIN_COOKIE = 'salon_checkin';
const KEY = /^[A-Za-z0-9_-]{43}$/;

const signature = (linkHash) => createHmac('sha256', linkHash).update('checkin').digest().subarray(0, 16);

export function checkinKeyFor(person) {
    const id = Buffer.from(person.id.replaceAll('-', ''), 'hex');
    return Buffer.concat([id, signature(person.link_hash)]).toString('base64url');
}

const uuidFrom = (bytes) => bytes.toString('hex').replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');

/** The person whose check-in link this is, with their salon, or null. */
export async function hostForKey(key) {
    if (!KEY.test(key ?? '')) return null;
    const { data, error } = await createAdminClient()
        .from('salon_people')
        .select('id, role, salon_id, link_hash, salon:salon_salons!salon_people_salon_id_fkey(id, name, time_zone)')
        .eq('id', uuidFrom(Buffer.from(key, 'base64url').subarray(0, 16)))
        .eq('active', true)
        .maybeSingle();
    if (error) throw error;
    const isReal = data?.link_hash && hasRole(data, 'editor') && isSameSecret(key, checkinKeyFor(data));
    return isReal ? data : null;
}

export const currentHost = async () => hostForKey((await cookies()).get(CHECKIN_COOKIE)?.value);

/** The services a customer can pick, in the salon's order. */
export const checkinServices = (salonId) =>
    fetchAll(() => createAdminClient().from('salon_services').select('id, name').eq('salon_id', salonId).eq('active', true), ['sort', 'id']);
