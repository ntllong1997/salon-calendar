import { useEffect, useState } from 'react';
import { toSalonTime } from '@/lib/time';

/** { day, min } on the salon's clock. Null until the page is in a browser. */
export const useClock = (timeZone) => {
    const [clock, setClock] = useState(null);
    useEffect(() => {
        const tick = () => {
            const next = toSalonTime(new Date(), timeZone);
            setClock((old) => (old?.day === next.day && old?.min === next.min ? old : next));
        };
        tick();
        const timer = setInterval(tick, 5000);
        return () => clearInterval(timer);
    }, [timeZone]);
    return clock;
};
