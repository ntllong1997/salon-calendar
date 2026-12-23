import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient } from '@/lib/server/admin';
import { hashToken, newToken, problem, setSessionCookie, withPerson } from '@/lib/server/session';
import { markChanged } from '@/lib/server/state';

const schema = z.strictObject({ resetCalendar: z.boolean() });

/** A new private link for someone. Their old one stops working right away. */
export const POST = withPerson('owner', async (request, { person, params }) => {
    const { id } = await params;
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success || !z.uuid().safeParse(id).success) return problem('Not found.', 404);

    const token = newToken();
    const { data, error } = await createAdminClient()
        .from('salon_people')
        .update({ link_hash: hashToken(token), ...(parsed.data.resetCalendar ? { calendar_token: newToken() } : {}) })
        .eq('salon_id', person.salon_id)
        .eq('id', id)
        .eq('active', true)
        .select('id');
    if (error) throw error;
    if (!data.length) return problem('That person is no longer on the list.', 404);
    if (id === person.id) await setSessionCookie(token); // keep the owner signed in here
    await markChanged(person.salon_id);
    return NextResponse.json({ token });
});
