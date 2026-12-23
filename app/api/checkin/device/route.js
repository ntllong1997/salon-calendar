import { NextResponse } from 'next/server';
import { CHECKIN_COOKIE, hostForKey } from '@/lib/server/checkin';
import { problem, setKeyCookie } from '@/lib/server/session';

/** Trade the key from a check-in link for this tablet's cookie. */
export async function POST(request) {
    try {
        const { token } = await request.json().catch(() => ({}));
        const host = await hostForKey(typeof token === 'string' ? token : '');
        if (!host) return problem("This check-in link doesn't work anymore. Copy a new one from the board's Menu.", 401);
        await setKeyCookie(CHECKIN_COOKIE, token);
        return NextResponse.json({ ok: true });
    } catch (error) {
        console.error('[checkin device]', error?.message ?? error);
        return problem("Couldn't set up this tablet. Try again in a moment.", 500);
    }
}
