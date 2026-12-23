import { useBookingForm } from '@/hooks/useBookingForm';
import { activeServices, techsOn } from '@/lib/schedule';
import { clockText, fromInputTime, toInputTime } from '@/lib/time';
import { useSalonContext } from '../SalonContext';
import Button from '../ui/Button';
import Sheet from '../ui/Sheet';
import { Field, Group, Input, Select, Tick } from '../ui/fields';

const BookingSheet = ({ id, preset }) => {
    const context = useSalonContext();
    const { data, clock, close, goTo } = context;
    const { form, update, toggleService, save, problem, check, isNew } = useBookingForm(context, id, preset);
    const techs = techsOn(data, form.day || clock.day);
    const set = (key) => (event) => update({ [key]: event.target.value });

    const handleSubmit = () => {
        const day = save();
        if (!day) return;
        close();
        goTo(day);
    };
    const message = problem || (
        <>
            {check.text}{' '}
            {check.suggestion != null && <Button onClick={() => update({ startMin: check.suggestion })}>Use {clockText(check.suggestion)}</Button>}
        </>
    );

    return (
        <Sheet title={isNew ? 'Add booking' : 'Change booking'} onClose={close} onSubmit={handleSubmit} submitLabel={isNew ? 'Save booking' : 'Save changes'} message={message}>
            <Tick label='Block off time instead, like lunch' checked={form.isBlock} onChange={(e) => update({ isBlock: e.target.checked })} />
            <Field label={form.isBlock ? 'Reason' : 'Client name'}>
                <Input value={form.name} maxLength={60} onChange={set('name')} />
            </Field>
            {!form.isBlock && (
                <>
                    <Field label='Phone (optional)'>
                        <Input type='tel' value={form.phone} maxLength={24} onChange={set('phone')} />
                    </Field>
                    <Group label='Services'>
                        <div className='grid gap-x-4 sm:grid-cols-2'>
                            {activeServices(data).map((s) => (
                                <Tick key={s.id} label={`${s.name}, ${s.mins} min`} checked={form.serviceIds.includes(s.id)} onChange={() => toggleService(s.id)} />
                            ))}
                        </div>
                    </Group>
                </>
            )}
            <Field label={form.isBlock ? 'Tech' : 'Tech the client asked for'}>
                <Select
                    value={form.personId ?? ''}
                    onChange={(e) => update({ personId: e.target.value || null })}
                    options={[['', form.isBlock ? 'Pick a tech' : 'Any tech'], ...techs.map((t) => [t.id, t.name])]}
                />
            </Field>
            <div className='grid gap-4 sm:grid-cols-3'>
                <Field label='Date'>
                    <Input type='date' value={form.day} onChange={set('day')} />
                </Field>
                <Field label='Start'>
                    <Input type='time' step={300} value={toInputTime(form.startMin)} onChange={(e) => update({ startMin: fromInputTime(e.target.value) })} />
                </Field>
                <Field label='Minutes'>
                    <Input type='number' inputMode='numeric' min={5} max={480} step={5} value={form.mins || ''} onChange={(e) => update({ mins: Math.min(480, Math.round(Number(e.target.value))) })} />
                </Field>
            </div>
            <Field label='Note (optional)'>
                <Input value={form.note} maxLength={200} onChange={set('note')} />
            </Field>
        </Sheet>
    );
};

export default BookingSheet;
