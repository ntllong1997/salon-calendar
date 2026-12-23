import { useState } from 'react';
import { callApi } from '@/lib/api';
import { useSalonContext } from '../SalonContext';
import ShareLink from '../ShareLink';
import Button from '../ui/Button';
import Sheet from '../ui/Sheet';
import { Field, Group, Input, Tick } from '../ui/fields';

/** One person: their private link, name, and what they can do. */
const PersonSheet = ({ id }) => {
    const { data, clock, act, close, open, refresh } = useSalonContext();
    const person = data.people[id];
    const [form, setForm] = useState({ name: person.name, isTech: person.isTech, isEditor: person.role !== 'viewer' });
    const [token, setToken] = useState(null);
    const [message, setMessage] = useState('');
    const isMe = id === data.me.id;
    const isOwner = person.role === 'owner';
    const hasBookings = Object.values(data.jobs).some((j) => j.personId === id && j.day >= clock.day && j.status === 'booked');

    const handleSave = () => {
        const name = form.name.trim();
        if (!name) return setMessage('Type a name.');
        if (!form.isTech && hasBookings) return setMessage('Move their bookings to someone else first.');
        const role = form.isEditor ? 'editor' : 'viewer';
        act('Saved', [{ table: 'people', id, patch: { name, isTech: form.isTech, ...(isOwner ? {} : { role }) } }]);
        return close();
    };
    const handleLink = async (resetCalendar) => {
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
        if (hasBookings) return setMessage('Move their bookings to someone else first.');
        act(`${person.name} removed. Their link no longer works.`, [{ table: 'people', id, patch: { active: false } }]);
        return open('people');
    };

    return (
        <Sheet title={person.name} onClose={close} onSubmit={handleSave} submitLabel='Save' message={message}>
            <Group label='Private link'>
                {token && <ShareLink token={token} name={person.name} />}
                {!token && !person.hasLink && (
                    <Button tone='go' className='w-full' onClick={() => handleLink(false)}>
                        Make their link
                    </Button>
                )}
                {!token && person.hasLink && (
                    <div className='grid gap-2'>
                        <p>They already have one. A new link stops the old one.</p>
                        <Button onClick={() => handleLink(false)}>They lost the link</Button>
                        {!isMe && <Button onClick={() => handleLink(true)}>They lost the phone</Button>}
                    </div>
                )}
            </Group>
            <Field label='Name'>
                <Input value={form.name} maxLength={40} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <div>
                <Tick label='Does nails (gets a column)' checked={form.isTech} onChange={(e) => setForm({ ...form, isTech: e.target.checked })} />
                {!isOwner && <Tick label='Can add and change bookings' checked={form.isEditor} onChange={(e) => setForm({ ...form, isEditor: e.target.checked })} />}
            </div>
            {!isMe && <Button onClick={handleRemove}>Remove from the salon</Button>}
        </Sheet>
    );
};

export default PersonSheet;
