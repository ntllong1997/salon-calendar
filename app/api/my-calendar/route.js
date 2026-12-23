import { NextResponse } from 'next/server';
import { z } from 'zod';
import { calendarAddress } from '@/lib/phoneCalendar';
import { createAdminClient } from '@/lib/server/admin';
import { syncPhone } from '@/lib/server/phoneSync';
import { problem, withPerson } from '@/lib/server/session';
import { markChanged } from '@/lib/server/state';

const schema = z.strictObject({ url: z.string().max(2000) });

/** Each tech links (or, with an empty url, unlinks) their own phone's calendar. */
export const POST = withPerson('viewer', async (request, { person }) => {
    if (!person.is_tech) return problem('Only techs can link a calendar.', 403);
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return problem('Paste the calendar link.');
    const pasted = parsed.data.url.trim();
    const url = pasted ? calendarAddress(pasted) : null;
    if (pasted && !url) return problem('That is not an iPhone calendar link. It should start with webcal:// and have icloud.com in it.');

    const db = createAdminClient();
    const saved = await db
        .from('salon_people')
        .update({ phone_calendar_url: url, phone_calendar_error: null, phone_calendar_checked_at: null })
        .eq('id', person.id);
    if (saved.error) throw saved.error;
    let count = 0;
    if (url) {
        const result = await syncPhone({ ...person, phone_calendar_url: url }, person.salon.time_zone);
        if (!result.ok) return problem("Couldn't read that calendar. Check that Public Calendar is on, then try again.");
        count = result.count;
    } else {
        const cleared = await db.from('salon_phone_busy').delete().eq('person_id', person.id);
        if (cleared.error) throw cleared.error;
    }
    await markChanged(person.salon_id);
    return NextResponse.json({ count });
});
