import { X } from 'lucide-react';
import { useState } from 'react';
import { activeServices } from '@/lib/schedule';
import { fromInputTime, toInputTime } from '@/lib/time';
import { useSalonContext } from '../SalonContext';
import Button from '../ui/Button';
import Sheet from '../ui/Sheet';
import { Field, Group, Input, Select } from '../ui/fields';

const TURNS = [
    ['1', 'Full'],
    ['0.5', 'Half'],
    ['0', 'None'],
];
const REQUESTS = [
    ['1', 'Counts like any other client'],
    ['0.5', 'Counts as half a turn'],
    ['0', "Doesn't use a turn"],
];

const SettingsSheet = () => {
    const { data, act, close } = useSalonContext();
    const [salon, setSalon] = useState(data.salon);
    const [rows, setRows] = useState(() => activeServices(data).map((s) => ({ ...s })));
    const [message, setMessage] = useState('');
    const setRow = (id, values) => setRows(rows.map((r) => (r.id === id ? { ...r, ...values } : r)));

    const handleSubmit = () => {
        const { name, openMin, closeMin, requestTurn } = salon;
        if (!name.trim()) return setMessage('Type the salon name.');
        if (closeMin <= openMin) return setMessage('Closing time must be after opening time.');
        const kept = rows.filter((r) => r.name.trim());
        if (kept.some((r) => !(r.mins >= 5 && r.mins <= 480))) return setMessage('Each service needs 5 to 480 minutes.');
        const removed = activeServices(data).filter((s) => !kept.some((r) => r.id === s.id));
        act('Settings saved', [
            { table: 'salon', id: salon.id, patch: { name: name.trim(), openMin, closeMin, requestTurn } },
            ...kept.map((r, sort) => ({ table: 'services', id: r.id, patch: { name: r.name.trim(), mins: r.mins, turn: r.turn, sort, active: true } })),
            ...removed.map((s) => ({ table: 'services', id: s.id, patch: { active: false } })),
        ]);
        return close();
    };

    return (
        <Sheet title='Hours, services and turns' onClose={close} onSubmit={handleSubmit} submitLabel='Save settings' message={message}>
            <Field label='Salon name'>
                <Input value={salon.name} maxLength={60} onChange={(e) => setSalon({ ...salon, name: e.target.value })} />
            </Field>
            <div className='grid grid-cols-2 gap-4'>
                <Field label='Opens'>
                    <Input type='time' value={toInputTime(salon.openMin)} onChange={(e) => setSalon({ ...salon, openMin: fromInputTime(e.target.value) })} />
                </Field>
                <Field label='Closes'>
                    <Input type='time' value={toInputTime(salon.closeMin)} onChange={(e) => setSalon({ ...salon, closeMin: fromInputTime(e.target.value) })} />
                </Field>
            </div>
            <Field label='When a client asks for a tech'>
                <Select value={String(salon.requestTurn)} onChange={(e) => setSalon({ ...salon, requestTurn: Number(e.target.value) })} options={REQUESTS} />
            </Field>
            <Group label='Services: name, minutes, turn'>
                <div className='grid gap-2'>
                    {rows.map((row) => (
                        <div key={row.id} className='grid grid-cols-[minmax(0,1fr)_72px_88px_44px] gap-2'>
                            <Input aria-label='Service name' value={row.name} maxLength={40} onChange={(e) => setRow(row.id, { name: e.target.value })} />
                            <Input aria-label='Minutes' type='number' inputMode='numeric' value={row.mins || ''} onChange={(e) => setRow(row.id, { mins: Math.round(Number(e.target.value)) })} />
                            <Select aria-label='Turn' value={String(row.turn)} onChange={(e) => setRow(row.id, { turn: Number(e.target.value) })} options={TURNS} />
                            <Button isIcon aria-label={`Remove ${row.name || 'service'}`} onClick={() => setRows(rows.filter((r) => r.id !== row.id))}>
                                <X aria-hidden />
                            </Button>
                        </div>
                    ))}
                </div>
                <Button className='mt-2 w-full' onClick={() => setRows([...rows, { id: crypto.randomUUID(), name: '', mins: 30, turn: 1 }])}>
                    Add a service
                </Button>
            </Group>
        </Sheet>
    );
};

export default SettingsSheet;
