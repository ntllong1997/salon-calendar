import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { COOKIE, personForToken, problem, setSessionCookie } from '@/lib/server/session';

/** Trade the token from a private link for a sign-in cookie. */
export async function POST(request) {
    try {
        const { token } = await request.json().catch(() => ({}));
        const person = await personForToken(typeof token === 'string' ? token : '');
        if (!person) return problem("This link doesn't work anymore. Ask the salon owner for a new one.", 401);
        await setSessionCookie(token);
        return NextResponse.json({ ok: true });
    } catch (error) {
        console.error('[session]', error?.message ?? error);
        return problem("Couldn't sign in. Try again in a moment.", 500);
    }
}

export async function DELETE() {
    (await cookies()).delete(COOKIE);
    return NextResponse.json({ ok: true });
}
