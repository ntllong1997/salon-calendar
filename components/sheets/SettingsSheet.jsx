import { X } from 'lucide-react';
import { useState } from 'react';
import { activeServices } from '@/lib/board';
import { fromInputTime, toInputTime } from '@/lib/time';
import { useSalonContext } from '../SalonContext';
import Button from '../ui/Button';
import { Field, Group, Input } from '../ui/fields';
import Sheet from '../ui/Sheet';

const SettingsSheet = () => {
    const { data, act, close } = useSalonContext();
    const [salon, setSalon] = useState(data.salon);
    const [rows, setRows] = useState(() => activeServices(data));
    const [message, setMessage] = useState('');

    const handleSubmit = () => {
        const { name, openMin, closeMin } = salon;
        if (!name.trim()) return setMessage('Type the salon name.');
        if (closeMin <= openMin) return setMessage('Closing time must be after opening time.');
        const kept = rows.filter((r) => r.name.trim());
        if (!kept.length) return setMessage('Keep at least one service, so customers can check in.');
        const removed = activeServices(data).filter((s) => !kept.some((r) => r.id === s.id));
        act('Settings saved', [
            { table: 'salon', id: salon.id, patch: { name: name.trim(), openMin, closeMin } },
            ...kept.map((r, sort) => ({ table: 'services', id: r.id, patch: { name: r.name.trim(), sort, active: true } })),
            ...removed.map((s) => ({ table: 'services', id: s.id, patch: { active: false } })),
        ]);
        return close();
    };

    return (
        <Sheet title='Hours and services' onClose={close} onSubmit={handleSubmit} submitLabel='Save settings' message={message}>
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
            <Group label='Services customers can pick'>
                <div className='grid gap-2'>
                    {rows.map((row) => (
                        <div key={row.id} className='flex gap-2'>
                            <Input aria-label='Service name' value={row.name} maxLength={40} onChange={(e) => setRows(rows.map((r) => (r.id === row.id ? { ...r, name: e.target.value } : r)))} />
                            <Button isIcon aria-label={`Remove ${row.name || 'service'}`} onClick={() => setRows(rows.filter((r) => r.id !== row.id))}>
                                <X aria-hidden />
                            </Button>
                        </div>
                    ))}
                </div>
                <Button className='mt-2 w-full' onClick={() => setRows([...rows, { id: crypto.randomUUID(), name: '' }])}>
                    Add a service
                </Button>
            </Group>
        </Sheet>
    );
};

export default SettingsSheet;
