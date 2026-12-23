import { isIn, nextUp, techStatus, turnsOf, turnsText } from '@/lib/schedule';
import { shadeOf } from '@/lib/shades';
import { useSalonContext } from '../SalonContext';

const PolishBottle = ({ className }) => (
    <svg viewBox='0 0 20 40' className='h-10 w-5 flex-none' aria-hidden='true'>
        <rect x='6' width='8' height='19' rx='2' className='fill-ink' />
        <path d='M4 19h12q3 1 3 5v11q0 5-5 5H6q-5 0-5-5V24q0-4 3-5z' className={className} />
        <path d='M4.5 25v9' stroke='#fff' strokeOpacity='.6' strokeWidth='2' strokeLinecap='round' />
    </svg>
);

/** The top of a tech's column: name, turns, and when they're free. */
const TechHead = ({ tech }) => {
    const { data, plan, open } = useSalonContext();
    const isAway = plan.isToday && !isIn(data, tech.id, plan.day);
    const isNext = nextUp(data, plan)?.id === tech.id;
    return (
        <button
            type='button'
            onClick={() => open('tech', tech.id)}
            className={`flex w-[136px] flex-1 items-center gap-2 border-l border-line p-2 text-left ${isAway ? 'opacity-60' : ''}`}
        >
            <PolishBottle className={shadeOf(tech).bottle} />
            <span className='min-w-0 flex-1 text-small text-soft'>
                <span className='flex items-center gap-1'>
                    <strong className='truncate text-body font-semibold text-ink'>{tech.name}</strong>
                    {isNext && <strong className='flex-none rounded bg-rose px-1 font-semibold text-white'>Next</strong>}
                </span>
                {plan.isToday && <span className='block truncate'>{turnsText(turnsOf(data, tech.id, plan.day))}</span>}
                <span className='block truncate'>{techStatus(data, plan, tech)}</span>
            </span>
        </button>
    );
};

export default TechHead;
