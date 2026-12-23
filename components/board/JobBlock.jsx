import { shadeOf } from '@/lib/shades';
import { clockText } from '@/lib/time';
import { useSalonContext } from '../SalonContext';

const lookOf = (kind, shade) =>
    ({ now: shade.solid, booked: shade.tint, done: 'border-transparent bg-shade text-soft', phone: 'border-dotted border-soft bg-shade' })[kind];

const timeOf = ({ kind, start, end, late, job }) => {
    if (kind === 'phone' && end - start >= 1440) return 'All day';
    if (kind === 'booked' && late > 0) return `${clockText(start, false)}, was ${clockText(job.startMin, false)}`;
    return `${clockText(start, false)} to ${clockText(end)}`;
};

/** One client on the board. Solid = with the tech now, light = later, grey = done. */
const JobBlock = ({ block, tech, top, bottom }) => {
    const { open } = useSalonContext();
    const { job, kind } = block;
    if (bottom <= top) return null;
    const height = Math.max(bottom - top - 2, 24);
    const isShort = height < 40; // 15 minutes: one line
    const time = timeOf(block);
    const Block = kind === 'phone' ? 'div' : 'button';
    return (
        <Block
            className={`absolute inset-x-1 flex overflow-hidden rounded-lg border-2 px-2 text-left text-small ${isShort ? 'items-center gap-1' : 'flex-col'} ${lookOf(kind, shadeOf(tech))}`}
            style={{ top: top + 1, height }}
            {...(kind === 'phone' ? {} : { type: 'button', onClick: () => open('job', job.id), 'aria-label': `${job.name}, ${job.label}, ${time}` })}
        >
            <strong className='truncate text-body font-semibold'>{job.name}</strong>
            {isShort && <span className='flex-none'>{clockText(block.start, false)}</span>}
            {!isShort && <span className='truncate'>{time}</span>}
            {!isShort && height >= 56 && <span className='truncate'>{job.label}</span>}
        </Block>
    );
};

export default JobBlock;
