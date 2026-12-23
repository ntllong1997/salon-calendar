import { useState } from 'react';
import { describeSpot, servicesInfo } from '@/lib/schedule';
import { newId } from '@/lib/newId';
import { useSalonContext } from '../SalonContext';
import Button from '../ui/Button';
import Sheet from '../ui/Sheet';
import { Field, Input } from '../ui/fields';
import ServicePicker from './ServicePicker';

/** Someone walks in: pick the service, tell them the wait, add them. */
const WalkInSheet = () => {
    const { data, clock, plan, act, close } = useSalonContext();
    const [name, setName] = useState('');
    const [serviceIds, setServiceIds] = useState([]);
    const [message, setMessage] = useState('');
    const info = servicesInfo(data, serviceIds);
    const spot = serviceIds.length ? plan.bestSpot(info.mins) : null;
    const { wait, when, isNow } = describeSpot(spot, clock.min);

    const add = (text, extra) => {
        const patch = { ...info, day: clock.day, kind: 'walk', name: name.trim() || 'Walk-in', arrivedMin: clock.min, ...extra };
        act(text, [{ table: 'jobs', id: newId(), patch }]);
        close();
    };
    const handleWait = () => {
        if (!serviceIds.length) return setMessage('Pick a service first.');
        return add('Added to Waiting', { status: 'waiting', personId: null, startMin: null });
    };
    const handleGive = () => add(`Given to ${spot.tech.name}`, { status: 'booked', personId: spot.tech.id, startMin: spot.start });

    return (
        <Sheet title='Walk-in' onClose={close} onSubmit={handleWait} submitLabel='Add to Waiting' message={message}>
            <ServicePicker
                picked={serviceIds}
                onChange={(ids) => {
                    setServiceIds(ids);
                    setMessage('');
                }}
            />
            {serviceIds.length > 0 && (
                <div className='rounded-lg bg-blush p-4 text-deep' aria-live='polite'>
                    <p className='text-title font-semibold'>{wait}</p>
                    <p>{when}</p>
                    {isNow && (
                        <Button tone='go' className='mt-2 w-full' onClick={handleGive}>
                            Give to {spot.tech.name} now
                        </Button>
                    )}
                </div>
            )}
            <Field label='Name (optional)'>
                <Input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
            </Field>
        </Sheet>
    );
};

export default WalkInSheet;
