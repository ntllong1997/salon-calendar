import { NextResponse } from 'next/server';
import { changesSchema } from '@/lib/changeSchemas';
import { applyChanges, refusal } from '@/lib/server/changes';
import { problem, withPerson } from '@/lib/server/session';
import { loadState, markChanged } from '@/lib/server/state';

/** Save one or more changes, then answer with the fresh schedule. */
export const POST = withPerson('editor', async (request, { person }) => {
    const parsed = changesSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return problem('Something in that form is not right. Check it and try again.');
    const { changes } = parsed.data;
    const denied = refusal(person, changes);
    if (denied) return problem(denied, 403);
    await applyChanges(person, changes);
    const salon = await markChanged(person.salon_id);
    return NextResponse.json(await loadState({ ...person, salon }));
});
