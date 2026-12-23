import { techStatus } from '@/lib/board';
import { useSalonContext } from '../SalonContext';

/** The top of a tech's column: name, when they're free, and how many customers. */
const TechHead = ({ tech }) => {
    const { board, open } = useSalonContext();
    const status = techStatus(board, tech);
    const count = board.blocks[tech.id].filter((b) => ['now', 'next', 'done'].includes(b.kind)).length;
    return (
        <button type='button' onClick={() => open('tech', tech.id)} className={`w-[136px] flex-1 border-l border-raised px-2 py-2 text-left hover:bg-panel ${tech.isOff ? 'text-soft' : ''}`}>
            <strong className='block truncate font-semibold'>{tech.name}</strong>
            <span className={`block truncate text-small ${status.startsWith('Free') ? 'text-gold' : 'text-soft'}`}>{status}</span>
            {board.isToday && !tech.isOff && <span className='block truncate text-small text-soft'>{count === 1 ? '1 customer' : `${count} customers`}</span>}
        </button>
    );
};

export default TechHead;
