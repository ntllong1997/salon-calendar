import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient } from '@/lib/server/admin';
import { SERVICE_DEFAULTS } from '@/lib/server/changes';
import { hashToken, isSameSecret, newToken, problem, setSessionCookie } from '@/lib/server/session';
import { STARTER_SERVICES } from '@/lib/starterServices';

const schema = z.strictObject({
    code: z.string().max(200),
    salonName: z.string().trim().min(1).max(60),
    ownerName: z.string().trim().min(1).max(40),
});

/** Create a salon and its owner. Needs SETUP_CODE, which only you know. */
export async function POST(request) {
    try {
        const expected = process.env.SETUP_CODE ?? '';
        if (expected.length < 12) return problem('Set SETUP_CODE (12 characters or more) in your hosting settings first.', 503);
        const parsed = schema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return problem('Fill in every box.');
        const { code, salonName, ownerName } = parsed.data;
        if (!isSameSecret(code, expected)) {
            await new Promise((resolve) => setTimeout(resolve, 1000)); // slows down guessing
            return problem('That setup code is not right.', 403);
        }

        const db = createAdminClient();
        const salon = await db.from('salon_salons').insert({ name: salonName }).select('id').single();
        if (salon.error) throw salon.error;
        const token = newToken();
        const owner = await db.from('salon_people').insert({
            salon_id: salon.data.id,
            name: ownerName,
            role: 'owner',
            is_tech: false,
            link_hash: hashToken(token),
            calendar_token: newToken(),
        });
        if (owner.error) throw owner.error;
        const services = await db.from('salon_services').insert(STARTER_SERVICES.map((name, sort) => ({ ...SERVICE_DEFAULTS, name, sort, salon_id: salon.data.id })));
        if (services.error) throw services.error;
        await setSessionCookie(token);
        return NextResponse.json({ token });
    } catch (error) {
        console.error('[setup]', error?.message ?? error);
        return problem("Couldn't set up the salon. Try again in a moment.", 500);
    }
}
