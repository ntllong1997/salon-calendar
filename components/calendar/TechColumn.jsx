import { openGaps, shiftOf } from '@/lib/schedule';
import { durationText } from '@/lib/time';
import { useSalonContext } from '../SalonContext';
import JobBlock from './JobBlock';

const TechColumn = ({ tech, y, first, last }) => {
    const { data, clock, plan, open, canEdit } = useSalonContext();
    const blocks = [...plan.blocks[tech.id]].sort((a, b) => (b.kind === 'phone') - (a.kind === 'phone') || a.start - b.start);
    const isGone = plan.isToday && shiftOf(data, tech.id, plan.day)?.outMin != null;
    const from = Math.max(plan.now ?? 0, data.salon.openMin);
    const gaps = plan.day >= clock.day && !isGone ? openGaps(plan, tech.id, from, data.salon.closeMin) : [];
    const Gap = canEdit ? 'button' : 'div';
    return (
        <div className='relative w-[136px] flex-1 border-l border-line bg-[repeating-linear-gradient(var(--line)_0_1px,transparent_1px_96px)]'>
            {plan.isToday && plan.now > first && (
                <div className='absolute inset-x-0 top-0 bg-[color-mix(in_srgb,var(--ink)_5%,transparent)]' style={{ height: Math.min(y(plan.now), y(last)) }} />
            )}
            {gaps.map((gap) => (
                <Gap
                    key={gap.start}
                    className='absolute inset-x-1 flex items-center justify-center rounded-lg text-small text-soft enabled:hover:bg-hot/10'
                    style={{ top: y(gap.start), height: y(gap.end) - y(gap.start) }}
                    {...(canEdit ? { type: 'button', onClick: () => open('booking', null, { personId: tech.id, startMin: Math.ceil(gap.start / 5) * 5 }) } : {})}
                >
                    {durationText(gap.end - gap.start)} open
                </Gap>
            ))}
            {blocks.map((block) => (
                <JobBlock key={`${block.kind}-${block.job.id}`} block={block} tech={tech} top={Math.max(0, y(block.start))} bottom={Math.min(y(block.end), y(last))} />
            ))}
        </div>
    );
};

export default TechColumn;
