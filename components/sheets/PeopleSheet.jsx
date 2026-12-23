import { useState } from 'react';
import { ROLES } from '@/lib/roles';
import { SHADES } from '@/lib/shades';
import { useSalonContext } from '../SalonContext';
import Button from '../ui/Button';
import Sheet from '../ui/Sheet';
import { Field, Group, Input, Select, Tick } from '../ui/fields';

/** Everyone with access, and a form to add someone. */
const PeopleSheet = () => {
    const { data, act, open, close } = useSalonContext();
    const [form, setForm] = useState({ name: '', role: 'viewer', isTech: true });
    const [message, setMessage] = useState('');
    const everyone = Object.values(data.people);
    const people = everyone.filter((p) => p.active).sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name));

    const handleAdd = () => {
        const name = form.name.trim();
        if (!name) return setMessage('Type a name.');
        const patch = { ...form, name, color: everyone.length % SHADES.length, sort: everyone.length, cant: [], active: true };
        act(`${name} added`, [{ table: 'people', id: crypto.randomUUID(), patch }]);
        setForm({ ...form, name: '' });
        return setMessage(`${name} added. Tap Make link to get their private link.`);
    };

    return (
        <Sheet title='People and links' onClose={close} onSubmit={handleAdd} submitLabel='Add person' message={message}>
            <ul>
                {people.map((p) => (
                    <li key={p.id} className='flex items-center gap-4 border-t border-line py-2'>
                        <span className='min-w-0 flex-1'>
                            <strong className='font-semibold'>{p.name}</strong>
                            <span className='block text-small text-soft'>
                                {ROLES[p.role].label}
                                {p.isTech ? ', tech' : ', no column'}
                                {p.hasLink ? '' : ', no link yet'}
                            </span>
                        </span>
                        <Button tone={p.hasLink ? 'plain' : 'go'} onClick={() => open('person', p.id)}>
                            {p.hasLink ? 'Change' : 'Make link'}
                        </Button>
                    </li>
                ))}
            </ul>
            <Group label='Add someone'>
                <div className='grid gap-4'>
                    <Field label='Name'>
                        <Input value={form.name} maxLength={40} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                    </Field>
                    <Field label='What can they do?'>
                        <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} options={Object.entries(ROLES).map(([key, r]) => [key, `${r.label}: ${r.help}`])} />
                    </Field>
                    <Tick label='Does nails (gets a column)' checked={form.isTech} onChange={(e) => setForm({ ...form, isTech: e.target.checked })} />
                </div>
            </Group>
        </Sheet>
    );
};

export default PeopleSheet;
