import { after, NextResponse } from 'next/server';
import { syncDuePhones } from '@/lib/server/phoneSync';
import { withPerson } from '@/lib/server/session';
import { loadState } from '@/lib/server/state';

export const dynamic = 'force-dynamic';

/** Open pages ask this every few seconds. Nothing new = a tiny answer. */
export const GET = withPerson('viewer', async (request, { person }) => {
    after(() => syncDuePhones(person.salon).catch((error) => console.error('[phone sync]', error?.message ?? error)));
    const since = new URL(request.url).searchParams.get('since');
    if (since && since === person.salon.changed_at) return NextResponse.json({ same: true });
    return NextResponse.json(await loadState(person));
});
