import { shadeOf } from '@/lib/shades';
import { clockText } from '@/lib/time';
import { useSalonContext } from '../SalonContext';

const lookOf = (kind, shade) =>
    ({
        working: `${shade.solid} shadow-[inset_0_6px_0_rgb(255_255_255/0.28)] pt-2`,
        booked: shade.tint,
        hold: `${shade.outline} border-dashed bg-paper`,
        waiting: `${shade.outline} border-dashed bg-paper`,
        new: 'border-hot bg-blush text-deep',
        done: 'border-transparent bg-shade text-soft',
        block: 'border-transparent bg-shade',
        phone: 'border-dotted border-soft bg-shade',
    })[kind];

const timeOf = ({ kind, start, end, over, late, job }) => {
    if (kind === 'working') return over ? `${over} min over` : `Done ${clockText(end)}`;
    if (kind === 'done') return `Done ${clockText(end)}`;
    if (kind === 'hold') return `Any tech, ${clockText(start, false)}`;
    if (kind === 'waiting') return `Waiting, ${clockText(start, false)}`;
    if (kind === 'new') return `New, ${clockText(start)}`;
    if (kind === 'booked' && late >= 5) return `${clockText(start, false)}, was ${clockText(job.startMin, false)}`;
    if (kind === 'phone' && end - start >= 1440) return 'All day';
    return `${clockText(start, false)} to ${clockText(end)}`;
};

const JobBlock = ({ block, tech, top, bottom }) => {
    const { open } = useSalonContext();
    const { job, kind } = block;
    const height = Math.max(bottom - top - 2, 20);
    if (bottom <= top) return null;
    const isTiny = height < 40;
    const hasLabel = job.label && height >= 54;
    const name = job.name || 'Guest';
    const time = timeOf(block);
    const className = `absolute inset-x-1 flex overflow-hidden rounded-lg border-2 px-2 py-0.5 text-left text-small ${isTiny ? 'gap-1' : 'flex-col'} ${lookOf(kind, shadeOf(tech))}`;
    const style = { top: top + 1, height };
    const content = (
        <>
            <strong className={`truncate font-semibold ${isTiny ? 'max-w-[60%] flex-none' : ''}`}>{name}</strong>
            {hasLabel && <span className='truncate'>{job.label}</span>}
            {(!hasLabel || height >= 62) && <span className='truncate'>{time}</span>}
        </>
    );
    if (kind === 'new' || kind === 'phone') {
        return (
            <div className={className} style={style}>
                {content}
            </div>
        );
    }
    return (
        <button type='button' className={className} style={style} aria-label={`${name}, ${job.label}, ${time}`} onClick={() => open('job', job.id)}>
            {content}
        </button>
    );
};

export default JobBlock;
