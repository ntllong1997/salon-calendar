import { useRef } from 'react';
import { useCustomerForm } from '@/hooks/useCustomerForm';
import { activeServices, waitingOn } from '@/lib/board';
import { clockText } from '@/lib/time';
import { useSalonContext } from '../SalonContext';
import Button from '../ui/Button';
import Choice from '../ui/Choice';
import { Field, Group, Input } from '../ui/fields';
import Sheet from '../ui/Sheet';
import CustomerActions from './CustomerActions';
import SlotFields from './SlotFields';

const CustomerSheet = ({ id, preset }) => {
    const context = useSalonContext();
    const { data, clock, board, close, goTo, placeJob } = context;
    const nameRef = useRef(null);
    const { job, form, update, toggleService, save, startNext, note, check } = useCustomerForm(context, id, preset);
    if (id && (!job || job.status === 'gone')) return <Sheet title='This customer was removed' onClose={close} />;

    const { isBlock } = form;
    const isTappedSlot = !id && !isBlock && preset.startMin != null && form.startMin === preset.startMin && form.personId === preset.personId;
    const tappedTech = isTappedSlot ? board.techs.find((t) => t.id === preset.personId) : null;
    const waiting = tappedTech ? waitingOn(data, clock.day) : [];

    const handleSubmit = () => {
        const day = save();
        if (!day) return;
        close();
        goTo(day);
    };
    const handleGive = (customer) => {
        placeJob(customer, tappedTech, { start: preset.startMin, mins: preset.mins });
        close();
    };
    // For typing in a whole day of bookings, one after another.
    const canAddNext = !job && !isBlock && Boolean(form.personId);
    const handleNext = () => {
        if (!save()) return;
        startNext();
        nameRef.current.focus();
    };
    const newTitle = isBlock ? 'Block off time' : 'Add customer';
    const checkLine = check.text && (
        <span className='flex items-center justify-between gap-4'>
            {check.text}
            {check.suggestion != null && <Button onClick={() => update({ startMin: check.suggestion })}>Use {clockText(check.suggestion)}</Button>}
        </span>
    );

    return (
        <Sheet title={job ? job.name || 'Guest' : newTitle} onClose={close} onSubmit={handleSubmit} submitLabel={job ? 'Save changes' : 'Save'} message={note || checkLine}>
            {job && <CustomerActions job={job} />}
            {waiting.length > 0 && (
                <Group label={`Give ${tappedTech.name} at ${clockText(preset.startMin)} to`}>
                    <div className='grid gap-2 sm:grid-cols-2'>
                        {waiting.map((customer) => (
                            <Choice key={customer.id} label={`${customer.name}, ${customer.label}`} onClick={() => handleGive(customer)} />
                        ))}
                    </div>
                    <p className='mt-4 font-semibold'>Or add someone new</p>
                </Group>
            )}
            <Field label={isBlock ? 'Reason, like lunch' : 'Name'}>
                <Input ref={nameRef} value={form.name} maxLength={60} autoCapitalize='words' onChange={(e) => update({ name: e.target.value })} />
            </Field>
            {!isBlock && (
                <Group label='Services'>
                    <div className='grid grid-cols-2 gap-2'>
                        {activeServices(data).map((s) => (
                            <Choice key={s.id} label={s.name} isOn={form.serviceIds.includes(s.id)} onClick={() => toggleService(s.id)} />
                        ))}
                    </div>
                </Group>
            )}
            <SlotFields form={form} update={update} />
            {canAddNext && <Button onClick={handleNext}>Save and add the next one</Button>}
        </Sheet>
    );
};

export default CustomerSheet;
