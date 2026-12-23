import { dayBoard } from '@/lib/board';
import { clockText } from '@/lib/time';
import { useSalonContext } from './SalonContext';
import Button from './ui/Button';

/** For techs who can only look: who they have now or next. */
const MyDay = () => {
    const { data, clock, board, open } = useSalonContext();
    const today = board.isToday ? board : dayBoard(data, clock.day, clock);
    const mine = (today.blocks[data.me.id] ?? []).filter((b) => b.kind === 'now' || b.kind === 'next');
    const [next, ...later] = mine;
    return (
        <aside className='flex flex-wrap items-end justify-between gap-4 border-b border-line p-4 lg:flex-col lg:flex-nowrap lg:items-start lg:justify-start lg:border-b-0 lg:border-r'>
            <div>
                <h2 className='font-semibold'>{next?.kind === 'now' ? 'With you now' : 'Your next customer'}</h2>
                <p className='text-title font-semibold'>{next ? `${clockText(next.start)}, ${next.job.name}` : 'Nobody yet'}</p>
                <p className='text-soft'>{next ? next.job.label : 'New customers show up here.'}</p>
                {later.length > 0 && <p className='text-soft'>{later.length} more after that</p>}
            </div>
            <Button onClick={() => open('phone')}>{data.me.phoneCalendarUrl ? 'My iPhone calendar' : 'Add to my iPhone'}</Button>
        </aside>
    );
};

export default MyDay;
