import { useState } from 'react';
import { checkBooking } from '@/lib/bookingCheck';
import { servicesInfo } from '@/lib/schedule';

/** A sensible start time for a new booking: the next quarter hour. */
const nextSlot = ({ openMin, closeMin }, clock, day) => {
    if (day !== clock.day) return openMin + 30;
    return Math.min(Math.max(Math.ceil((clock.min + 10) / 15) * 15, openMin), closeMin - 60);
};

const firstValues = ({ data, clock, plan }, job, preset) => {
    const day = plan.day < clock.day ? clock.day : plan.day;
    const base = job ?? { name: '', phone: '', note: '', serviceIds: [], mins: 45, personId: preset.personId ?? null, day };
    return {
        isBlock: job?.kind === 'block',
        name: base.name,
        phone: base.phone,
        note: base.note,
        serviceIds: base.serviceIds,
        mins: base.mins,
        personId: base.personId,
        day: base.day,
        startMin: base.startMin ?? preset.startMin ?? nextSlot(data.salon, clock, day),
    };
};

/** The booking form's values, live check, and save. */
export const useBookingForm = (context, id, preset) => {
    const { data, clock, act } = context;
    const job = id ? data.jobs[id] : null;
    const [form, setForm] = useState(() => firstValues(context, job, preset));
    const [problem, setProblem] = useState('');
    const update = (values) => {
        setProblem('');
        setForm((old) => ({ ...old, ...values }));
    };

    const toggleService = (serviceId) => {
        const serviceIds = form.serviceIds.includes(serviceId) ? form.serviceIds.filter((x) => x !== serviceId) : [...form.serviceIds, serviceId];
        update({ serviceIds, mins: servicesInfo(data, serviceIds).mins || 45 });
    };

    const save = () => {
        const { isBlock, ...values } = form;
        if (!isBlock && !values.serviceIds.length) return setProblem('Pick at least one service.');
        if (isBlock && !values.personId) return setProblem('Pick whose time to block off.');
        if (!values.day) return setProblem('Pick a date.');
        if (!(values.mins >= 5)) return setProblem('Type how many minutes it takes.');
        const info = isBlock ? { serviceIds: [], label: '', turn: 0 } : servicesInfo(data, values.serviceIds);
        const name = values.name.trim() || (isBlock ? 'Blocked' : 'Guest');
        const keptKind = job && job.kind !== 'block' ? job.kind : 'appt';
        const patch = {
            ...values,
            ...info,
            mins: values.mins,
            name,
            phone: isBlock ? '' : values.phone.trim(),
            note: values.note.trim(),
            kind: isBlock ? 'block' : keptKind,
            requested: !isBlock && Boolean(values.personId),
            ...(job ? {} : { status: 'booked' }),
        };
        act(job ? 'Booking changed' : `${name} saved`, [{ table: 'jobs', id: id ?? crypto.randomUUID(), patch }]);
        return values.day;
    };

    return { form, update, toggleService, save, problem, check: checkBooking(data, clock, form, id), isNew: !job };
};
