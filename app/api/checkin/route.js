import { NextResponse } from 'next/server';
import { VISIT_MINS } from '@/lib/board';
import { checkinSchema } from '@/lib/changeSchemas';
import { createAdminClient } from '@/lib/server/admin';
import { checkinServices, currentHost } from '@/lib/server/checkin';
import { isOtherSite, problem } from '@/lib/server/session';
import { markChanged } from '@/lib/server/state';
import { toSalonTime } from '@/lib/time';

const MAX_WAITING = 40; // no salon has this many: someone is playing with the tablet
const ALREADY_SAVED = '23505'; // the same check-in sent twice over bad wifi

/** A customer checks in: they go on today's waiting list. */
export async function POST(request) {
    try {
        if (isOtherSite(request)) return problem('Not allowed.', 403);
        const host = await currentHost();
        if (!host) return problem('This tablet needs to be set up again. Please see the front desk.', 401);
        const parsed = checkinSchema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return problem('Type your name and pick at least one service.');
        const { id, name, serviceIds } = parsed.data;

        const picked = (await checkinServices(host.salon_id)).filter((s) => serviceIds.includes(s.id));
        if (picked.length !== new Set(serviceIds).size) return problem('Our services just changed. Please pick again.', 409);

        const db = createAdminClient();
        const { day, min } = toSalonTime(new Date(), host.salon.time_zone);
        const ahead = await db
            .from('salon_jobs')
            .select('id', { count: 'exact', head: true })
            .eq('salon_id', host.salon_id)
            .eq('day', day)
            .eq('status', 'waiting')
            .neq('id', id);
        if (ahead.error) throw ahead.error;
        if (ahead.count >= MAX_WAITING) return problem('The waiting list is full. Please see the front desk.', 429);

        const { error } = await db.from('salon_jobs').insert({
            id,
            salon_id: host.salon_id,
            day,
            kind: 'walk',
            status: 'waiting',
            name,
            service_ids: picked.map((s) => s.id),
            label: picked.map((s) => s.name).join(' + '),
            mins: VISIT_MINS,
            arrived_min: min,
        });
        if (error && error.code !== ALREADY_SAVED) throw error;
        await markChanged(host.salon_id);
        return NextResponse.json({ ahead: ahead.count });
    } catch (error) {
        console.error('[checkin]', error?.message ?? error);
        return problem("That didn't go through. Try again, or see the front desk.", 500);
    }
}
