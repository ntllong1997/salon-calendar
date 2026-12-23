import { useState } from 'react';
import { callApi } from '@/lib/api';
import { ROLES } from '@/lib/roles';
import { linkFor } from '@/lib/links';
import { useSalonContext } from '../SalonContext';
import ShareLink from '../ShareLink';
import Button from '../ui/Button';
import Sheet from '../ui/Sheet';
import { Field, Group, Input, Select, Tick } from '../ui/fields';

/** One person: their name, what they can do, and their private link. */
const PersonSheet = ({ id }) => {
    const { data, clock, act, close, open, refresh } = useSalonContext();
    const person = data.people[id];
    const [form, setForm] = useState({ name: person.name, role: person.role, isTech: person.isTech });
    const [resetCalendar, setResetCalendar] = useState(false);
    const [token, setToken] = useState(null);
    const [message, setMessage] = useState('');
    const isMe = id === data.me.id;
    const isAhead = (j) => j.day > clock.day || (j.day === clock.day && j.startMin + j.mins > clock.min);
    const hasBookings = Object.values(data.jobs).some((j) => j.personId === id && j.status === 'booked' && isAhead(j));

    const handleSave = () => {
        if (!form.name.trim()) return setMessage('Type a name.');
        if (!form.isTech && hasBookings) return setMessage('Move their customers to another tech first.');
        act('Saved', [{ table: 'people', id, patch: { ...form, name: form.name.trim() } }]);
        return close();
    };
    const handleLink = async () => {
        setMessage('Making the link');
        try {
            setToken((await callApi(`/api/people/${id}/link`, { resetCalendar })).token);
            setMessage('');
            refresh(true);
        } catch (error) {
            setMessage(error.message);
        }
    };
    const handleRemove = () => {
        if (hasBookings) return setMessage('Move their customers to another tech first.');
        act(`${person.name} removed. Their link no longer works.`, [{ table: 'people', id, patch: { active: false } }]);
        return open('people');
    };

    return (
        <Sheet title={person.name} onClose={close} onSubmit={handleSave} submitLabel='Save' message={message}>
            <Group label='Private link'>
                {token ? (
                    <ShareLink url={linkFor('board', token)} message={`${person.name}, this is your private link to the salon board. Don't share it.`} />
                ) : (
                    <>
                        <p>{person.hasLink ? 'They have a link. Making a new one stops the old one, for a lost phone or lost link.' : 'Make their link, then send it to them.'}</p>
                        {person.hasLink && person.isTech && (
                            <Tick label='Also stop the calendar on their old iPhone' checked={resetCalendar} onChange={(e) => setResetCalendar(e.target.checked)} />
                        )}
                        <Button className='mt-2 w-full' tone={person.hasLink ? 'plain' : 'go'} onClick={handleLink}>
                            {person.hasLink ? 'Make a new link' : 'Make link'}
                        </Button>
                    </>
                )}
            </Group>
            <Field label='Name'>
                <Input value={form.name} maxLength={40} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            {!isMe && (
                <Field label='What can they do?'>
                    <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} options={Object.entries(ROLES).map(([key, r]) => [key, `${r.label}: ${r.help}`])} />
                </Field>
            )}
            <Tick label='Does nails (gets a column)' checked={form.isTech} onChange={(e) => setForm({ ...form, isTech: e.target.checked })} />
            {!isMe && <Button onClick={handleRemove}>Remove from the salon</Button>}
        </Sheet>
    );
};

export default PersonSheet;
