import { useState } from 'react';
import { firstOpening, fitAt } from '@/lib/board';
import { useSalonContext } from '../SalonContext';
import JobBlock from './JobBlock';
import OpenSlot from './OpenSlot';

/** One tech's day. Tapping free time gives it to the picked customer, or adds a new one. */
const TechColumn = ({ tech, y, minAt }) => {
    const { board, canEdit, open, say, placing, placeJob } = useSalonContext();
    const [hover, setHover] = useState(null); // where the mouse or a drag would put them
    const blocks = board.blocks[tech.id];
    const isUsable = canEdit && !board.isPast && !tech.isOff;
    const options = placing ? { mins: placing.mins, skipId: placing.id } : {};
    const isPlacingHere = Boolean(placing) && isUsable;
    const firstStart = isPlacingHere ? firstOpening(board, blocks, options) : null;
    const suggested = firstStart == null ? null : { start: firstStart, mins: placing.mins };

    const take = (slot) => {
        setHover(null);
        if (placing) placeJob(placing, tech, slot);
        else open('customer', null, { personId: tech.id, startMin: slot.start, mins: slot.mins });
    };
    const handleTap = (event) => {
        if (!canEdit) return;
        const slot = isUsable && fitAt(board, blocks, minAt(event), options);
        if (slot) take(slot);
        else if (tech.isOff) say(`${tech.name} is off that day.`);
        else if (board.isPast) say('That day has passed.');
        else if (placing) say(`${tech.name} is busy then. Tap an open time.`);
    };
    const showHover = (event) => setHover(fitAt(board, blocks, minAt(event), options));
    const handleDragOver = (event) => {
        event.preventDefault();
        showHover(event);
    };
    const handleDrop = (event) => {
        event.preventDefault();
        handleTap(event);
    };
    const pointerProps = isPlacingHere
        ? { onMouseMove: showHover, onMouseLeave: () => setHover(null), onDragOver: handleDragOver, onDragLeave: () => setHover(null), onDrop: handleDrop }
        : {};

    return (
        // Keyboard users have the same choices in the Add and Edit forms, and the suggested time is a real button.
        <div
            className={`relative w-[136px] flex-1 border-l border-raised bg-[repeating-linear-gradient(#292929_0_1px,transparent_1px_96px)] ${tech.isOff ? 'opacity-50' : ''} ${isUsable ? 'cursor-pointer' : ''}`}
            onClick={handleTap}
            {...pointerProps}
        >
            {blocks.map((block) => (
                <JobBlock key={`${block.kind}-${block.job.id}`} block={block} y={y} />
            ))}
            {suggested && <OpenSlot tech={tech} slot={suggested} y={y} onTake={() => take(suggested)} onEnter={() => setHover(null)} />}
            {isPlacingHere && hover && <OpenSlot tech={tech} slot={hover} y={y} />}
        </div>
    );
};

export default TechColumn;
