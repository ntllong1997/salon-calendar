import { useEffect, useRef } from 'react';
import { clockText } from '@/lib/time';
import { useSalonContext } from '../SalonContext';
import TechColumn from './TechColumn';
import TechHead from './TechHead';

const PX_PER_MIN = 2;
const COLUMN_PX = 144; // the w-36 on each column

/** The hours to draw: opening hours, stretched to fit any booking outside them. */
const hoursShown = (plan, { openMin, closeMin }) => {
    const all = Object.values(plan.blocks).flat().filter((b) => b.kind !== 'phone');
    const first = Math.min(openMin, ...all.map((b) => b.start));
    const last = Math.max(closeMin, ...all.map((b) => b.end));
    return { first: Math.floor(first / 60) * 60, last: Math.ceil(last / 60) * 60 };
};

const DayCalendar = () => {
    const { data, plan } = useSalonContext();
    const box = useRef(null);
    const { first, last } = hoursShown(plan, data.salon);
    const y = (min) => (min - first) * PX_PER_MIN;
    const hours = Array.from({ length: (last - first) / 60 - 1 }, (_, i) => first + 60 * (i + 1));
    const isNowShown = plan.isToday && plan.now >= first && plan.now <= last;

    // Open at the current hour, far enough up to read who is in each chair.
    // Only when the day changes, so it never jumps while in use.
    const hasTechs = plan.techs.length > 0;
    useEffect(() => {
        const { openMin, closeMin } = data.salon;
        const inChair = Object.values(plan.blocks).flat().filter((b) => b.kind === 'now').map((b) => b.start);
        const soon = Math.max(plan.now - 90, Math.min(plan.now - 15, ...inChair));
        const at = plan.isToday && plan.now >= openMin && plan.now < closeMin ? soon - 5 : openMin;
        // Techs see their own column first.
        const mine = Math.max(0, plan.techs.findIndex((t) => t.id === data.me.id));
        box.current?.scrollTo({ top: Math.max(0, y(at)), left: mine * COLUMN_PX });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [plan.day, hasTechs]);

    if (!hasTechs) {
        return (
            <div className='max-w-lg p-8'>
                <p className='text-title font-semibold'>No techs yet</p>
                <p className='mt-2'>The owner adds them in Menu, under People. Each tech gets a column here.</p>
            </div>
        );
    }
    return (
        <div className='flex min-w-0 flex-1 flex-col'>
            {plan.warnings.slice(0, 2).map((text) => (
                <p key={text} className='bg-blush px-4 py-2 text-deep'>
                    {text}
                </p>
            ))}
            <div ref={box} tabIndex={0} aria-label='Day calendar' className='relative h-[72svh] min-h-96 overflow-auto overscroll-x-contain md:h-auto md:min-h-0 md:flex-1'>
                <div className='sticky top-0 z-10 flex min-w-max border-b-2 border-ink bg-paper'>
                    <div className='sticky left-0 z-10 w-14 flex-none bg-paper' />
                    {plan.techs.map((tech) => (
                        <TechHead key={tech.id} tech={tech} />
                    ))}
                </div>
                {/* Heights and positions follow the clock, so they can't be fixed Tailwind classes. */}
                <div className='relative flex min-w-max' style={{ height: y(last) }}>
                    {isNowShown && <div className='absolute inset-x-0 h-0.5 bg-hot' style={{ top: y(plan.now) }} />}
                    <div className='sticky left-0 z-[5] w-14 flex-none bg-paper text-small text-soft'>
                        {hours.map((min) => (
                            <span key={min} className='absolute right-2 -translate-y-1/2 whitespace-nowrap' style={{ top: y(min) }}>
                                {clockText(min).replace(':00', '')}
                            </span>
                        ))}
                        {isNowShown && (
                            <span className='absolute right-1 -translate-y-1/2 rounded bg-rose px-1 font-semibold text-white' style={{ top: y(plan.now) }}>
                                {clockText(plan.now, false)}
                            </span>
                        )}
                    </div>
                    {plan.techs.map((tech) => (
                        <TechColumn key={tech.id} tech={tech} y={y} first={first} last={last} />
                    ))}
                </div>
            </div>
        </div>
    );
};

export default DayCalendar;
