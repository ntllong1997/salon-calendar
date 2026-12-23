import { useBookingForm } from '@/hooks/useBookingForm';
import { clockText, dayLabel, fromInputTime, toInputTime } from '@/lib/time';
import { useSalonContext } from '../SalonContext';
import Button from '../ui/Button';
import Sheet from '../ui/Sheet';
import { Field, Input, Select } from '../ui/fields';
import ServicePicker from './ServicePicker';

const BookingSheet = ({ id, preset }) => {
    const context = useSalonContext();
    const { plan, close, goTo } = context;
    const { form, update, pickServices, pickTech, save, startNext, note, check, isNew } = useBookingForm(context, id, preset);

    const handleSubmit = () => {
        if (!save()) return;
        close();
        goTo(form.day);
    };
    const message = note || (
        <>
            {check.text}{' '}
            {check.suggestion != null && <Button onClick={() => update({ startMin: check.suggestion })}>Use {clockText(check.suggestion)}</Button>}
        </>
    );

    return (
        <Sheet title={isNew ? `New booking, ${dayLabel(form.day)}` : 'Change booking'} onClose={close} onSubmit={handleSubmit} submitLabel='Save' message={message}>
            <Field label='Client name'>
                <Input value={form.name} maxLength={60} onChange={(e) => update({ name: e.target.value })} />
            </Field>
            <ServicePicker picked={form.serviceIds} onChange={pickServices} />
            <Field label='Tech'>
                <Select value={form.personId ?? ''} onChange={(e) => pickTech(e.target.value)} options={plan.techs.map((t) => [t.id, t.name])} />
            </Field>
            <div className='grid grid-cols-2 gap-4'>
                <Field label='Starts'>
                    <Input type='time' step={300} value={toInputTime(form.startMin)} onChange={(e) => update({ startMin: fromInputTime(e.target.value) })} />
                </Field>
                <Field label='Minutes'>
                    <Input
                        type='number'
                        inputMode='numeric'
                        min={5}
                        max={480}
                        step={5}
                        value={form.mins || ''}
                        onChange={(e) => update({ mins: Math.min(480, Math.round(Number(e.target.value))) })}
                    />
                </Field>
            </div>
            {!isNew && (
                <Field label='Day'>
                    <Input type='date' value={form.day} onChange={(e) => update({ day: e.target.value })} />
                </Field>
            )}
            {isNew && <Button onClick={() => save() && startNext()}>Save and add the next one</Button>}
        </Sheet>
    );
};

export default BookingSheet;
