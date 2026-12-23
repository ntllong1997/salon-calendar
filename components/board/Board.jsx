import { useEffect, useRef } from 'react';
import { firstOpening } from '@/lib/board';
import { clockText } from '@/lib/time';
import { useSalonContext } from '../SalonContext';
import TechColumn from './TechColumn';
import TechHead from './TechHead';

const PX_PER_MIN = 1.6;
const COLUMN_PX = 136; // the w-[136px] on each column

/** The hours to draw: opening hours, stretched to fit anyone booked outside them. */
const hoursShown = ({ blocks, openMin, closeMin }) => {
    const all = Object.values(blocks).flat().filter((b) => b.kind !== 'phone');
    const first = Math.min(openMin, ...all.map((b) => b.start));
    const last = Math.max(closeMin, ...all.map((b) => b.end));
    return { first: Math.floor(first / 60) * 60, last: Math.ceil(last / 60) * 60 };
};

const Board = () => {
    const { data, board, placing } = useSalonContext();
    const box = useRef(null);
    const { first, last } = hoursShown(board);
    const y = (min) => (min - first) * PX_PER_MIN;
    const minAt = (event) => first + (event.clientY - event.currentTarget.getBoundingClientRect().top) / PX_PER_MIN;
    const hours = Array.from({ length: (last - first) / 60 - 1 }, (_, i) => first + 60 * (i + 1));
    const isNowShown = board.isToday && board.now >= first && board.now <= last;

    // Start the day at the current hour. Only when the day changes, so it never jumps while in use.
    useEffect(() => {
        const at = board.isToday ? Math.min(Math.max(board.now, board.openMin), board.closeMin) - 45 : board.openMin;
        // Techs see their own column first.
        const mine = Math.max(0, board.techs.findIndex((t) => t.id === data.me.id));
        box.current?.scrollTo({ top: Math.max(0, y(at)), left: mine * COLUMN_PX });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [board.day]);

    // Picked a customer: bring the first opening into view.
    useEffect(() => {
        if (!placing || !box.current) return;
        const options = { mins: placing.mins, skipId: placing.id };
        const starts = board.techs.filter((t) => !t.isOff).map((t) => firstOpening(board, board.blocks[t.id], options)).filter((s) => s != null);
        if (!starts.length) return;
        const top = y(Math.min(...starts));
        const { scrollTop, clientHeight } = box.current;
        const isSeen = top >= scrollTop && top + placing.mins * PX_PER_MIN <= scrollTop + clientHeight - 160;
        if (!isSeen) box.current.scrollTo({ top: Math.max(0, top - 48), behavior: 'smooth' });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [placing?.id]);

    if (!board.techs.length) {
        return (
            <div className='max-w-lg p-8'>
                <p className='text-title font-semibold'>No techs yet</p>
                <p className='mt-2'>The owner adds them in Menu, under People and links. Each tech gets a column here.</p>
            </div>
        );
    }
    return (
        <div ref={box} tabIndex={0} aria-label='Board' className='relative min-h-0 flex-1 overflow-auto overscroll-contain'>
            <div className='sticky top-0 z-10 flex min-w-max border-b border-line bg-black'>
                <div className='sticky left-0 z-10 w-14 flex-none bg-black' />
                {board.techs.map((tech) => (
                    <TechHead key={tech.id} tech={tech} />
                ))}
            </div>
            {/* Heights and positions follow the clock, so they can't be fixed Tailwind classes. */}
            <div className='relative mb-32 flex min-w-max' style={{ height: y(last) }}>
                {isNowShown && <div className='gold pointer-events-none absolute inset-x-0 h-0.5' style={{ top: y(board.now) }} />}
                <div className='sticky left-0 z-[5] w-14 flex-none bg-black text-small text-soft'>
                    {hours.map((min) => (
                        <span key={min} className='absolute right-2 -translate-y-1/2 whitespace-nowrap' style={{ top: y(min) }}>
                            {clockText(min).replace(':00', '')}
                        </span>
                    ))}
                    {isNowShown && (
                        <span className='gold absolute right-1 -translate-y-1/2 rounded px-1 font-semibold text-black' style={{ top: y(board.now) }}>
                            {clockText(board.now, false)}
                        </span>
                    )}
                </div>
                {board.techs.map((tech) => (
                    <TechColumn key={tech.id} tech={tech} y={y} minAt={minAt} />
                ))}
            </div>
        </div>
    );
};

export default Board;
