import { useState } from 'react';
import { activeServices, waitingOn } from '@/lib/schedule';
import { useSalonContext } from '../SalonContext';
import Button from '../ui/Button';
import Choice, { ChoiceRow } from './Choice';
import WaitingList from './WaitingList';
import WalkInDetails from './WalkInDetails';

/** "If someone walks in now": the wait first, then what it depends on. */
const WalkInPanel = ({ picks, setPicks, quote, noPicks }) => {
    const { data, clock } = useSalonContext();
    const [isOpen, setIsOpen] = useState(false); // phones only; always open on wide screens
    const waiting = waitingOn(data, clock.day);

    const toggleService = (id) => {
        const serviceIds = picks.serviceIds.includes(id) ? picks.serviceIds.filter((x) => x !== id) : [...picks.serviceIds, id];
        setPicks({ ...picks, serviceIds });
    };
    const moreLabel = waiting.length ? `Pick a tech or add to the list (${waiting.length} waiting)` : 'Pick a tech or add to the list';

    return (
        <aside className='bg-berry p-4 pt-2 text-white lg:overflow-auto' aria-label='Walk-in wait'>
            <h2 className='font-semibold'>If someone walks in now</h2>
            <p className='text-big font-semibold' aria-live='polite'>
                {quote.title}
            </p>
            <p>{quote.detail}</p>
            <ChoiceRow label='What do they want?'>
                {activeServices(data).map((s) => (
                    <Choice key={s.id} label={s.name} note={`${s.mins} min`} isOn={picks.serviceIds.includes(s.id)} onClick={() => toggleService(s.id)} />
                ))}
            </ChoiceRow>
            <Button className='mt-4 w-full lg:hidden' aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
                {isOpen ? 'Hide walk-in details' : moreLabel}
            </Button>
            <div className={isOpen ? '' : 'hidden lg:block'}>
                <WalkInDetails picks={picks} setPicks={setPicks} quote={quote} onAdded={() => setPicks({ ...noPicks, serviceIds: picks.serviceIds })} />
                <WaitingList waiting={waiting} spots={quote.plan.spots} />
            </div>
        </aside>
    );
};

export default WalkInPanel;
