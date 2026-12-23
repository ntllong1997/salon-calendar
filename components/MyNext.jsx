import { planDay } from '@/lib/schedule';
import { clockText } from '@/lib/time';
import { useSalonContext } from './SalonContext';

/** One line for techs who only look: who's next for them. */
const MyNext = () => {
    const { data, clock, plan } = useSalonContext();
    const today = plan.isToday ? plan : planDay(data, clock.day, clock);
    const next = (today.blocks[data.me.id] ?? []).filter((b) => b.kind === 'now' || b.kind === 'booked').sort((a, b) => a.start - b.start)[0];
    const text = next ? `${next.kind === 'now' ? 'Now' : clockText(next.start)}: ${[next.job.name, next.job.label].filter(Boolean).join(', ')}` : 'Nobody booked yet';
    return (
        <p className='bg-blush px-4 py-2 text-deep'>
            <strong className='font-semibold'>Your next client</strong> {text}
        </p>
    );
};

export default MyNext;
