import { useCallback, useEffect, useState } from 'react';
import { placePatch } from '@/lib/board';
import { clockText } from '@/lib/time';

/** Giving a customer a time: pick them, then pick a spot on the board. */
export const usePlacing = ({ data, day, act, clearToast }) => {
    const [jobId, setJobId] = useState(null);
    const job = data.jobs[jobId];
    const placing = job && job.status !== 'gone' ? job : null; // someone else may have removed them

    const stopPlacing = useCallback(() => setJobId(null), []);
    const startPlacing = (id) => {
        clearToast();
        setJobId(id);
    };

    /** slot = { start, mins } */
    const placeJob = (customer, tech, slot) => {
        const times = `${clockText(slot.start, false)} to ${clockText(slot.start + slot.mins)}`;
        act(`${customer.name || 'Guest'}: ${tech.name}, ${times}`, [{ table: 'jobs', id: customer.id, patch: placePatch(customer, { day, personId: tech.id, ...slot }) }]);
        setJobId(null);
    };

    useEffect(() => {
        if (!placing) return undefined;
        const handleKey = (event) => event.key === 'Escape' && stopPlacing();
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [placing, stopPlacing]);

    /** Props that let a card or block be dragged onto the board. */
    const dragProps = (id) => ({
        draggable: true,
        onDragStart: (event) => {
            event.dataTransfer.effectAllowed = 'move';
            event.dataTransfer.setData('text/plain', id);
            // Changing the page during dragstart makes Chrome cancel the drag.
            setTimeout(() => startPlacing(id));
        },
        onDragEnd: stopPlacing,
    });

    return { placing, startPlacing, stopPlacing, placeJob, dragProps };
};
