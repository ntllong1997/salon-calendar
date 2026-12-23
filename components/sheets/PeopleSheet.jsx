import { useState } from 'react';
import { SHADES } from '@/lib/shades';
import { newId } from '@/lib/newId';
import { useSalonContext } from '../SalonContext';
import Button from '../ui/Button';
import Sheet from '../ui/Sheet';
import { Field, Input, Tick } from '../ui/fields';

const accessText = (person) => {
    if (person.role === 'owner') return 'Owner';
    return person.role === 'editor' ? 'Can add and change bookings' : 'Can only look';
};

const NEW_PERSON = { name: '', isTech: true, isEditor: false };

const PeopleSheet = () => {
    const { data, act, open, close } = useSalonContext();
    const [form, setForm] = useState(NEW_PERSON);
    const [message, setMessage] = useState('');
    const everyone = Object.values(data.people);
    const people = everyone.filter((p) => p.active).sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name));

    const handleAdd = () => {
        const name = form.name.trim();
        if (!name) return setMessage('Type a name.');
        const patch = {
            name,
            isTech: form.isTech,
            role: form.isEditor ? 'editor' : 'viewer',
            color: everyone.length % SHADES.length,
            sort: everyone.length,
            active: true,
        };
        act(`${name} added`, [{ table: 'people', id: newId(), patch }]);
        setForm(NEW_PERSON);
        return setMessage(`${name} added. Tap Send link to get their private link.`);
    };

    return (
        <Sheet title='People' onClose={close} onSubmit={handleAdd} submitLabel='Add person' message={message}>
            <ul>
                {people.map((p) => (
                    <li key={p.id} className='flex items-center gap-4 border-t border-line py-2'>
                        <span className='min-w-0 flex-1'>
                            <strong className='font-semibold'>{p.name}</strong>
                            <span className='block text-small text-soft'>{accessText(p)}</span>
                        </span>
                        <Button tone={p.hasLink ? 'plain' : 'go'} onClick={() => open('person', p.id)}>
                            {p.hasLink ? 'Change' : 'Send link'}
                        </Button>
                    </li>
                ))}
            </ul>
            <Field label='Add someone'>
                <Input value={form.name} placeholder='Name' maxLength={40} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <div>
                <Tick label='Does nails (gets a column)' checked={form.isTech} onChange={(e) => setForm({ ...form, isTech: e.target.checked })} />
                <Tick label='Can add and change bookings' checked={form.isEditor} onChange={(e) => setForm({ ...form, isEditor: e.target.checked })} />
            </div>
        </Sheet>
    );
};

export default PeopleSheet;
