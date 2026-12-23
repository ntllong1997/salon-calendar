import { MIN_SEEN } from '@/lib/board';
import { clockText } from '@/lib/time';
import { useSalonContext } from '../SalonContext';

const LOOKS = {
    now: 'gold-edge',
    next: 'border-line bg-raised',
    done: 'border-raised bg-black text-soft',
    block: 'border-dotted border-line bg-panel text-soft',
    phone: 'border-dotted border-line bg-panel text-soft',
};

const timeOf = ({ kind, start, end }) => {
    if (kind === 'now') return `Until ${clockText(end)}`;
    if (kind === 'phone' && end - start >= 1440) return 'All day';
    return `${clockText(start, false)} to ${clockText(end)}`;
};

/** One customer, or time off, on the board. Tap to edit; drag to move. */
const JobBlock = ({ block, y }) => {
    const { board, open, canEdit, placing, dragProps } = useSalonContext();
    const { job, kind, start, end, lane, lanes } = block;
    const top = Math.max(0, y(start));
    const height = y(Math.max(end, start + MIN_SEEN)) - top - 2;
    if (y(end) <= 0) return null;
    const isTiny = height < 40;
    const hasLabel = job.label && height >= 54;
    const name = job.name || 'Guest';
    const time = timeOf(block);
    const className = `absolute flex overflow-hidden rounded-lg border-2 px-2 py-0.5 text-left text-small ${isTiny ? 'gap-1' : 'flex-col'} ${LOOKS[kind]} ${placing?.id === job.id ? 'opacity-50' : ''}`;
    const style = { top: top + 1, height, left: `calc(${(100 / lanes) * lane}% + 4px)`, width: `calc(${100 / lanes}% - 8px)` };
    const content = (
        <>
            <strong className={`truncate font-semibold ${isTiny ? 'max-w-[60%] flex-none' : ''}`}>{name}</strong>
            {hasLabel && <span className='truncate'>{job.label}</span>}
            {(!hasLabel || height >= 62) && <span className='truncate'>{time}</span>}
        </>
    );
    if (kind === 'phone') {
        return (
            <div className={className} style={style}>
                {content}
            </div>
        );
    }
    const handleTap = (event) => {
        if (placing) return; // the column answers instead
        event.stopPropagation();
        open(canEdit ? 'customer' : 'details', job.id);
    };
    return (
        <button type='button' className={className} style={style} aria-label={`${name}, ${job.label}, ${time}`} onClick={handleTap} {...(canEdit && !board.isPast ? dragProps(job.id) : {})}>
            {content}
        </button>
    );
};

export default JobBlock;
