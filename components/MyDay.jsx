import { jobsOn, planDay, turnsOf, turnsText } from '@/lib/schedule';
import { clockText } from '@/lib/time';
import { useSalonContext } from './SalonContext';
import Button from './ui/Button';

/** For techs who can only look: their next client and their turns. */
const MyDay = () => {
    const { data, clock, plan, open } = useSalonContext();
    const today = plan.isToday ? plan : planDay(data, clock.day, clock);
    const mine = (today.blocks[data.me.id] ?? []).filter((b) => b.kind === 'working' || b.kind === 'booked').sort((a, b) => a.start - b.start);
    const [next, ...later] = mine;
    const hasPhone = Boolean(data.me.phoneCalendarUrl);
    const isInChair = next?.kind === 'working';
    const left = jobsOn(data, clock.day).filter((j) => j.personId === data.me.id && j.status === 'done').length;
    return (
        <aside className='bg-berry p-4 pt-2 text-white lg:overflow-auto'>
            <h2 className='font-semibold'>{isInChair ? 'With you now' : 'Your next client'}</h2>
            <p className='text-big font-semibold'>{next ? clockText(next.start) : 'Nobody yet'}</p>
            <p>{next ? `${next.job.name}, ${next.job.label}` : 'New bookings show up here.'}</p>
            <p className='mt-4'>
                {turnsText(turnsOf(data, data.me.id, clock.day))} today, {left} done, {later.length} more booked
            </p>
            <Button tone='blush' className='mt-4 w-full' onClick={() => open('phone')}>
                {hasPhone ? 'My iPhone calendar' : 'Add to my iPhone calendar'}
            </Button>
        </aside>
    );
};

export default MyDay;
