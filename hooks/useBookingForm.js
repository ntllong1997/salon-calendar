import { useState } from 'react';
import { checkBooking, isOff, planDay, servicesInfo } from '@/lib/schedule';
import { newId } from '@/lib/newId';

const NO_SERVICE_MINS = 45;

/** The next time a tech is open that day, on a 5-minute mark. */
const nextOpen = ({ data, clock, plan }, personId) => {
    const start = personId ? plan.firstGap(personId, 15, undefined, true) : null;
    const soon = plan.isToday ? Math.max(clock.min, data.salon.openMin) : data.salon.openMin;
    return Math.ceil(Math.min(start ?? soon, data.salon.closeMin - 15) / 5) * 5;
};

const firstValues = (context, job, preset) => {
    if (job) return { name: job.name, serviceIds: job.serviceIds, mins: job.mins, personId: job.personId, day: job.day, startMin: job.startMin };
    const { data, plan } = context;
    const personId = preset.personId ?? plan.techs.find((t) => !isOff(data, t.id, plan.day))?.id ?? null;
    return { name: '', serviceIds: [], mins: NO_SERVICE_MINS, personId, day: plan.day, startMin: preset.startMin ?? nextOpen(context, personId) };
};

/** The booking form's values, live check, and save. */
export const useBookingForm = (context, id, preset) => {
    const { data, clock, act } = context;
    const job = id ? data.jobs[id] : null;
    const [form, setForm] = useState(() => firstValues(context, job, preset));
    const [note, setNote] = useState('');
    const update = (values) => {
        setNote('');
        setForm((old) => ({ ...old, ...values }));
    };
    const pickServices = (serviceIds) => update({ serviceIds, mins: servicesInfo(data, serviceIds).mins || NO_SERVICE_MINS });
    const pickTech = (personId) => update({ personId, ...(job ? {} : { startMin: nextOpen(context, personId) }) });

    /** Saves and returns true, or says what's missing. */
    const save = () => {
        const name = form.name.trim();
        if (!form.personId || !form.day) return setNote('Pick a tech and a day.');
        if (!name && !form.serviceIds.length) return setNote('Type a name or pick a service.');
        if (!(form.mins >= 5)) return setNote('Type how many minutes it takes.');
        const patch = { ...form, ...servicesInfo(data, form.serviceIds), mins: form.mins, name: name || 'Client', ...(job ? {} : { kind: 'appt', status: 'booked' }) };
        act(job ? 'Booking changed' : `${patch.name} booked`, [{ table: 'jobs', id: id ?? newId(), patch }]);
        return true;
    };

    /** For entering a whole day: same tech, starting where the last one ended. */
    const startNext = () => {
        const { name, personId, day, startMin, mins } = form;
        const after = planDay(data, day, clock).firstGap(personId, 15, startMin + mins, true) ?? startMin + mins;
        setForm({ name: '', serviceIds: [], mins: NO_SERVICE_MINS, personId, day, startMin: Math.ceil(after / 5) * 5 });
        setNote(`${name.trim() || 'Client'} saved. Add the next one.`);
    };

    return { form, update, pickServices, pickTech, save, startNext, note, check: checkBooking(data, clock, form, id), isNew: !job };
};
