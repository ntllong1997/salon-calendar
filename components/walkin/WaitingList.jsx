import { clockText } from '@/lib/time';
import { useSalonContext } from '../SalonContext';
import Button from '../ui/Button';

const placeText = (job, spot, now) => {
    if (!spot) return 'No opening today';
    if (spot.start <= now) return `${spot.tech.name} is free now`;
    const isOff = job.toldMin != null && Math.abs(spot.start - job.toldMin) >= 10;
    return `${spot.tech.name} at ${clockText(spot.start)}${isOff ? `, told ${clockText(job.toldMin)}` : ''}`;
};

const WaitingList = ({ waiting, spots }) => {
    const { clock, open } = useSalonContext();
    return (
        <section className='mt-4'>
            <h2 className='font-semibold'>{waiting.length ? `Waiting: ${waiting.length}` : 'Nobody waiting'}</h2>
            <ul className='mt-2'>
                {waiting.map((job) => {
                    const spot = spots[job.id];
                    const isReady = Boolean(spot) && spot.start <= clock.min;
                    return (
                        <li key={job.id} className='flex items-center gap-2 border-t border-[#8b3c58] py-2'>
                            <p className='min-w-0 flex-1'>
                                <strong className='font-semibold'>{job.name}</strong> {job.label}
                                <span className='block text-small text-[#f6cbd7]'>{placeText(job, spot, clock.min)}</span>
                            </p>
                            <Button tone={isReady ? 'blush' : 'plain'} onClick={() => open('job', job.id)}>
                                {isReady ? 'Start' : 'Details'}
                            </Button>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
};

export default WaitingList;
