import { techsOn } from '@/lib/board';
import { durationText, fromInputTime, toInputTime } from '@/lib/time';
import { useSalonContext } from '../SalonContext';
import { Field, Input, Select } from '../ui/fields';

const LENGTHS = [15, 30, 45, 60, 75, 90, 120, 150, 180];

/** Which tech, and once there is one: the date, start and length. */
const SlotFields = ({ form, update }) => {
    const { data, clock } = useSalonContext();
    const techs = techsOn(data, form.day || clock.day);
    const lengths = LENGTHS.includes(form.mins) ? LENGTHS : [...LENGTHS, form.mins].sort((a, b) => a - b);
    const nobody = form.isBlock ? 'Pick a tech' : 'No tech yet, on the waiting list';
    return (
        <>
            <Field label='Tech'>
                <Select
                    value={form.personId ?? ''}
                    onChange={(e) => update({ personId: e.target.value || null })}
                    options={[['', nobody], ...techs.map((t) => [t.id, t.isOff ? `${t.name}, off` : t.name])]}
                />
            </Field>
            {form.personId && (
                <div className='grid grid-cols-2 gap-4 sm:grid-cols-3'>
                    <div className='col-span-2 sm:col-span-1'>
                        <Field label='Date'>
                            <Input type='date' value={form.day} onChange={(e) => update({ day: e.target.value })} />
                        </Field>
                    </div>
                    <Field label='Start'>
                        <Input type='time' step={300} value={toInputTime(form.startMin ?? 0)} onChange={(e) => e.target.value && update({ startMin: fromInputTime(e.target.value) })} />
                    </Field>
                    <Field label='Length'>
                        <Select value={form.mins} onChange={(e) => update({ mins: Number(e.target.value) })} options={lengths.map((m) => [m, durationText(m)])} />
                    </Field>
                </div>
            )}
        </>
    );
};

export default SlotFields;
