import { useState } from 'react';
import { callApi } from '@/lib/api';
import { ROLES } from '@/lib/roles';
import { activeServices } from '@/lib/schedule';
import { useSalonContext } from '../SalonContext';
import ShareLink from '../ShareLink';
import Button from '../ui/Button';
import Sheet from '../ui/Sheet';
import { Field, Group, Input, Select, Tick } from '../ui/fields';

/** One person: their name, what they can do, and their private link. */
const PersonSheet = ({ id }) => {
    const { data, clock, act, close, open, refresh } = useSalonContext();
    const person = data.people[id];
    const [form, setForm] = useState({ name: person.name, role: person.role, isTech: person.isTech, cant: person.cant });
    const [resetCalendar, setResetCalendar] = useState(false);
    const [token, setToken] = useState(null);
    const [message, setMessage] = useState('');
    const isMe = id === data.me.id;
    const hasBookings = Object.values(data.jobs).some((j) => j.personId === id && j.day >= clock.day && (j.status === 'booked' || j.status === 'working'));

    const handleSave = () => {
        if (!form.name.trim()) return setMessage('Type a name.');
        if (!form.isTech && hasBookings) return setMessage('Move or finish their bookings first.');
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
        if (hasBookings) return setMessage('Move or finish their bookings first.');
        act(`${person.name} removed. Their link no longer works.`, [{ table: 'people', id, patch: { active: false } }]);
        return open('people');
    };
    const toggleService = (serviceId) =>
        setForm({ ...form, cant: form.cant.includes(serviceId) ? form.cant.filter((x) => x !== serviceId) : [...form.cant, serviceId] });

    return (
        <Sheet title={person.name} onClose={close} onSubmit={handleSave} submitLabel='Save' message={message}>
            <Group label='Private link'>
                {token ? (
                    <ShareLink token={token} name={person.name} />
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
            {form.isTech && (
                <Group label='Services they do'>
                    <div className='grid gap-x-4 sm:grid-cols-2'>
                        {activeServices(data).map((s) => (
                            <Tick key={s.id} label={s.name} checked={!form.cant.includes(s.id)} onChange={() => toggleService(s.id)} />
                        ))}
                    </div>
                </Group>
            )}
            {!isMe && <Button onClick={handleRemove}>Remove from the salon</Button>}
        </Sheet>
    );
};

export default PersonSheet;
