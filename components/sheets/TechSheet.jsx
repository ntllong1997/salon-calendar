import { useState } from 'react';
import { shiftKey, shiftOf, turnLog, turnsOf, turnsText } from '@/lib/schedule';
import { clockText } from '@/lib/time';
import { useSalonContext } from '../SalonContext';
import Button from '../ui/Button';
import Sheet from '../ui/Sheet';
import { Group, Input, Select } from '../ui/fields';

const AMOUNTS = [
    ['1', 'Add 1'],
    ['0.5', 'Add half'],
    ['-0.5', 'Take off half'],
    ['-1', 'Take off 1'],
];

/** Clock in, breaks, and the turn log everyone can check. */
const TechSheet = ({ id }) => {
    const { data, clock, act, close, open, canEdit, isOwner } = useSalonContext();
    const [amount, setAmount] = useState('1');
    const [reason, setReason] = useState('');
    const [message, setMessage] = useState('');
    const tech = data.people[id];
    const shift = shiftOf(data, id, clock.day);
    const log = turnLog(data, id, clock.day);

    const setShift = (text, patch) => {
        const base = shift ? {} : { day: clock.day, personId: id, inMin: clock.min, outMin: null, onBreak: false };
        act(text, [{ table: 'shifts', id: shiftKey(clock.day, id), patch: { ...base, ...patch } }]);
        close();
    };
    const handleAdjust = () => {
        if (!reason.trim()) return setMessage('Type a reason so everyone can see why.');
        const patch = { day: clock.day, personId: id, amount: Number(amount), reason: reason.trim(), atMin: clock.min };
        act('Turns adjusted', [{ table: 'adjustments', id: crypto.randomUUID(), patch }]);
        setReason('');
        return setMessage('');
    };

    return (
        <Sheet title={tech.name} onClose={close} message={message}>
            {canEdit && (
                <div className='flex flex-wrap gap-2 [&>*]:flex-1'>
                    {!shift && (
                        <Button tone='go' onClick={() => setShift(`${tech.name} is in`, {})}>
                            Clock in now
                        </Button>
                    )}
                    {shift?.outMin != null && (
                        <Button tone='go' onClick={() => setShift(`${tech.name} is back in`, { outMin: null, onBreak: false })}>
                            Clock back in
                        </Button>
                    )}
                    {shift && shift.outMin == null && (
                        <>
                            <Button onClick={() => setShift(shift.onBreak ? `${tech.name} is back` : `${tech.name} is on break`, { onBreak: !shift.onBreak })}>
                                {shift.onBreak ? 'Back from break' : 'Start break'}
                            </Button>
                            <Button onClick={() => setShift(`${tech.name} is done for today`, { outMin: clock.min, onBreak: false })}>Done for today</Button>
                        </>
                    )}
                </div>
            )}
            <Group label={`Today: ${turnsText(turnsOf(data, id, clock.day))}`}>
                {!log.length && <p>No turns yet</p>}
                <ul>
                    {log.map((entry) => (
                        <li key={entry.id} className='flex justify-between gap-4 border-t border-line py-2'>
                            <span>
                                {clockText(entry.at)} {entry.text}
                            </span>
                            <strong className='font-semibold'>{entry.turn > 0 ? `+${entry.turn}` : entry.turn}</strong>
                        </li>
                    ))}
                </ul>
            </Group>
            {canEdit && (
                <Group label='Adjust turns'>
                    <div className='grid gap-2 sm:grid-cols-2'>
                        <Select aria-label='Amount' value={amount} onChange={(e) => setAmount(e.target.value)} options={AMOUNTS} />
                        <Input aria-label='Reason' placeholder='Reason, like came in late' maxLength={80} value={reason} onChange={(e) => setReason(e.target.value)} />
                    </div>
                    <Button className='mt-2 w-full' onClick={handleAdjust}>
                        Save adjustment
                    </Button>
                </Group>
            )}
            {isOwner && <Button onClick={() => open('person', id)}>Name, services and link</Button>}
        </Sheet>
    );
};

export default TechSheet;
