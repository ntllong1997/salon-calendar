import { clockText } from '@/lib/time';
import { useSalonContext } from '../SalonContext';

const stop = (event) => event.stopPropagation();

/** Where the picked customer would go. With onTake it's a button; without, a preview under the mouse. */
const OpenSlot = ({ tech, slot, y, onTake, onEnter }) => {
    const { placing } = useSalonContext();
    const name = placing.name || 'Guest';
    const time = clockText(slot.start);
    const className = 'absolute inset-x-1 z-[3] flex flex-col overflow-hidden rounded-lg border-2 border-dashed border-gold bg-black/80 px-2 py-0.5 text-left text-small';
    const style = { top: y(slot.start) + 1, height: slot.mins * (y(1) - y(0)) - 2 };
    const content = (
        <>
            <strong className='truncate font-semibold text-gold'>{time}</strong>
            <span className='truncate'>{name}</span>
        </>
    );
    if (!onTake) {
        return (
            <div aria-hidden className={`${className} pointer-events-none`} style={style}>
                {content}
            </div>
        );
    }
    const handleTake = (event) => {
        event.preventDefault();
        event.stopPropagation();
        onTake();
    };
    const handleDragOver = (event) => {
        event.preventDefault();
        event.stopPropagation();
        onEnter();
    };
    return (
        <button type='button' aria-label={`Give ${name} to ${tech.name} at ${time}`} className={className} style={style} onClick={handleTake} onMouseMove={stop} onMouseEnter={onEnter} onDragOver={handleDragOver} onDrop={handleTake}>
            {content}
        </button>
    );
};

export default OpenSlot;
