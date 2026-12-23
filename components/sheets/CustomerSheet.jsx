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
    const { job, form, update, toggleService, save, problem, check } = useCustomerForm(context, id, preset);
    if (id && (!job || job.status === 'gone')) return <Sheet title='This customer was removed' onClose={close} />;

    const set = (key) => (event) => update({ [key]: event.target.value });
    const { isBlock } = form;
    const tappedTech = !id && !isBlock && preset.startMin != null ? board.techs.find((t) => t.id === preset.personId) : null;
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
    const newTitle = isBlock ? 'Block off time' : 'Add customer';
    const checkLine = check.text && (
        <span className='flex items-center justify-between gap-4'>
            {check.text}
            {check.suggestion != null && <Button onClick={() => update({ startMin: check.suggestion })}>Use {clockText(check.suggestion)}</Button>}
        </span>
    );

    return (
        <Sheet title={job ? job.name || 'Guest' : newTitle} onClose={close} onSubmit={handleSubmit} submitLabel={job ? 'Save changes' : 'Save'} message={problem || checkLine}>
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
                <Input value={form.name} maxLength={60} autoCapitalize='words' onChange={set('name')} />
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
            {!isBlock && (
                <details open={Boolean(form.phone || form.note)}>
                    <summary className='flex min-h-11 cursor-pointer items-center underline'>Phone and note</summary>
                    <div className='mt-2 grid gap-4'>
                        <Field label='Phone'>
                            <Input type='tel' value={form.phone} maxLength={24} onChange={set('phone')} />
                        </Field>
                        <Field label='Note'>
                            <Input value={form.note} maxLength={200} onChange={set('note')} />
                        </Field>
                    </div>
                </details>
            )}
        </Sheet>
    );
};

export default CustomerSheet;
