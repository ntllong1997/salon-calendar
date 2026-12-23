import { Pencil } from 'lucide-react';
import { durationText } from '@/lib/time';
import { useSalonContext } from '../SalonContext';

/** Tap to pick a time on the board, or drag it there. */
const WaitingCard = ({ job }) => {
    const { clock, board, open, goTo, placing, startPlacing, stopPlacing, dragProps } = useSalonContext();
    const isPicked = placing?.id === job.id;
    const waited = Math.max(0, clock.min - job.arrivedMin);

    const handlePick = () => {
        if (isPicked) return stopPlacing();
        if (board.isPast) goTo(clock.day);
        return startPlacing(job.id);
    };
    return (
        <li className={`flex w-64 flex-none rounded-lg border-2 lg:w-auto ${isPicked ? 'gold-edge' : 'border-line bg-panel'}`}>
            <button type='button' aria-pressed={isPicked} className='min-w-0 flex-1 cursor-grab rounded-lg px-4 py-2 text-left' onClick={handlePick} {...dragProps(job.id)}>
                <strong className='block truncate font-semibold'>{job.name || 'Guest'}</strong>
                <span className='block truncate text-small'>{job.label}</span>
                <span className='block text-small text-soft'>{waited ? `Waiting ${durationText(waited)}` : 'Just checked in'}</span>
            </button>
            <button type='button' aria-label={`Edit ${job.name || 'Guest'}`} className='flex w-11 flex-none items-center justify-center rounded-lg text-soft hover:text-ink' onClick={() => open('customer', job.id)}>
                <Pencil aria-hidden size={20} />
            </button>
        </li>
    );
};

export default WaitingCard;
