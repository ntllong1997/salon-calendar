import 'server-only';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { createAdminClient } from './admin';

// Sign-in is a private link: https://<site>/#k=<token>. The part after # is
// never sent to servers or link previews. The page trades it once for a
// cookie, and the database keeps only the token's hash.

export const COOKIE = 'salon_link';
const TOKEN = /^[A-Za-z0-9_-]{32}$/;
const YEAR = 60 * 60 * 24 * 365;

export const newToken = () => randomBytes(24).toString('base64url');
export const hashToken = (token) => createHash('sha256').update(token).digest('hex');

export function isSameSecret(a, b) {
    const hash = (s) => createHash('sha256').update(String(s)).digest();
    return timingSafeEqual(hash(a), hash(b));
}

/** The active person a token belongs to, with their salon, or null. */
export async function personForToken(token) {
    if (!TOKEN.test(token ?? '')) return null;
    const { data, error } = await createAdminClient()
        .from('salon_people')
        .select('*, salon:salon_salons!salon_people_salon_id_fkey(*)')
        .eq('link_hash', hashToken(token))
        .eq('active', true)
        .maybeSingle();
    if (error) throw error;
    return data;
}

export async function currentPerson() {
    return personForToken((await cookies()).get(COOKIE)?.value);
}

/** A phone or tablet keeps its key in a cookie that page scripts can't read. */
export async function setKeyCookie(name, key) {
    (await cookies()).set(name, key, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: YEAR,
    });
}

export const setSessionCookie = (token) => setKeyCookie(COOKIE, token);

export const problem = (message, status = 400) => NextResponse.json({ error: message }, { status });

const LEVEL = { viewer: 0, editor: 1, owner: 2 };
export const hasRole = (person, role) => LEVEL[person.role] >= LEVEL[role];

/** True for a request some other website made a browser send. */
export function isOtherSite(request) {
    const origin = request.headers.get('origin');
    return Boolean(origin) && new URL(origin).host !== request.headers.get('host');
}

/**
 * Wraps an API route: signs the person in, checks their role, refuses requests
 * sent from other sites, and hides error details.
 */
export function withPerson(role, handler) {
    return async (request, context) => {
        try {
            if (request.method !== 'GET' && isOtherSite(request)) return problem('Not allowed.', 403);
            const person = await currentPerson();
            if (!person) return problem('Open your private link again to sign in.', 401);
            if (!hasRole(person, role)) return problem("You don't have permission to do that.", 403);
            return await handler(request, { person, ...context });
        } catch (error) {
            console.error('[salon]', error?.message ?? error);
            return problem("That didn't work. Try again in a moment.", 500);
        }
    };
}
