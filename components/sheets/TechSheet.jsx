import { shiftKey } from '@/lib/board';
import { clockText, dayLabel } from '@/lib/time';
import { useState } from 'react';
import { useSalonContext } from '../SalonContext';
import Button from '../ui/Button';
import { Group } from '../ui/fields';
import Sheet from '../ui/Sheet';

/** One tech's day: who they have, and marking them off. */
const TechSheet = ({ id }) => {
    const { board, act, close, open, canEdit, isOwner } = useSalonContext();
    const [message, setMessage] = useState('');
    const tech = board.techs.find((t) => t.id === id);
    if (!tech) return <Sheet title='This tech was removed' onClose={close} />;

    const when = board.isToday ? 'today' : dayLabel(board.day);
    const customers = board.blocks[id].filter((b) => ['now', 'next', 'done'].includes(b.kind));

    const handleOff = () => {
        if (!tech.isOff && customers.some((b) => b.kind !== 'done')) return setMessage('Move their customers to another tech first.');
        const patch = tech.isOff ? null : { day: board.day, personId: id, inMin: 0, outMin: 0 };
        act(tech.isOff ? `${tech.name} is working ${when}` : `${tech.name} is off ${when}`, [{ table: 'shifts', id: shiftKey(board.day, id), patch }]);
        return close();
    };
    return (
        <Sheet title={tech.name} onClose={close} message={message}>
            <Group label={board.isToday ? 'Today' : when}>
                {!customers.length && <p>{tech.isOff ? 'Off' : 'No customers yet'}</p>}
                <ul>
                    {customers.map(({ job, start }) => (
                        <li key={job.id} className='flex gap-4 border-t border-line py-2'>
                            <span className='w-20 flex-none text-soft'>{clockText(start)}</span>
                            <span className='min-w-0'>
                                <strong className='font-semibold'>{job.name}</strong> {job.label}
                            </span>
                        </li>
                    ))}
                </ul>
            </Group>
            {canEdit && !board.isPast && (
                <div className='grid gap-2'>
                    {!tech.isOff && <Button onClick={() => open('customer', null, { personId: id, isBlock: true })}>Block off time, like lunch</Button>}
                    <Button onClick={handleOff}>{tech.isOff ? `Working ${when}` : `Off ${when}`}</Button>
                </div>
            )}
            {isOwner && <Button onClick={() => open('person', id)}>Name and private link</Button>}
        </Sheet>
    );
};

export default TechSheet;
