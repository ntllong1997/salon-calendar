import { dayBoard, waitingOn, waitText } from '@/lib/board';
import { useSalonContext } from '../SalonContext';
import WaitingCard from './WaitingCard';

/** Everyone who checked in and has no tech yet. Always today's, whatever day the board shows. */
const WaitingPanel = () => {
    const { data, clock, board } = useSalonContext();
    const waiting = waitingOn(data, clock.day);
    const today = board.isToday ? board : dayBoard(data, clock.day, clock);
    return (
        <aside aria-label='Waiting customers' className='flex-none border-b border-line py-2 lg:overflow-auto lg:border-b-0 lg:border-r lg:py-4'>
            <div className='flex flex-wrap items-baseline justify-between gap-x-4 px-4'>
                <h2 className='font-semibold lg:text-title'>Waiting: {waiting.length}</h2>
                <p className='text-small text-soft'>{waitText(today, waiting.length)}</p>
            </div>
            {waiting.length ? (
                <ol className='mt-2 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mt-4 lg:flex-col lg:overflow-visible'>
                    {waiting.map((job) => (
                        <WaitingCard key={job.id} job={job} />
                    ))}
                </ol>
            ) : (
                <p className='mt-2 px-4 text-soft lg:mt-4'>Customers show up here when they check in.</p>
            )}
        </aside>
    );
};

export default WaitingPanel;
