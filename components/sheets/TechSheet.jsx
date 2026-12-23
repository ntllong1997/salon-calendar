import { isOff, shiftKey } from '@/lib/schedule';
import { dayLabel } from '@/lib/time';
import { useSalonContext } from '../SalonContext';
import Button from '../ui/Button';
import Sheet from '../ui/Sheet';

/** Tap a tech's name: mark them off, or add a booking for them. */
const TechSheet = ({ id }) => {
    const { data, plan, act, close, open } = useSalonContext();
    const { name } = data.people[id];
    const { day } = plan;
    const isAway = isOff(data, id, day);
    const when = plan.isToday ? 'today' : dayLabel(day);

    const handleOff = () => {
        act(isAway ? `${name} is working ${when}` : `${name} is off ${when}`, [
            { table: 'shifts', id: shiftKey(day, id), patch: { day, personId: id, inMin: 0, outMin: isAway ? null : 0 } },
        ]);
        close();
    };
    return (
        <Sheet title={name} onClose={close}>
            <div className='grid gap-2'>
                {!isAway && (
                    <Button tone='go' onClick={() => open('booking', null, { personId: id })}>
                        Add booking for {name}
                    </Button>
                )}
                <Button onClick={handleOff}>{isAway ? `Working ${when}` : `Off ${when}`}</Button>
            </div>
            {!isAway && <p>Marking them off stops walk-ins from going to them. Their bookings stay, so move those to someone else.</p>}
        </Sheet>
    );
};

export default TechSheet;
