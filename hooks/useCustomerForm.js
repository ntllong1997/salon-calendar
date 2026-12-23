import { useState } from 'react';
import { checkSlot, dayBoard, firstOpening, labelFor, placePatch, VISIT_MINS, waitPatch } from '@/lib/board';
import { newId } from '@/lib/ids';

const firstValues = ({ clock, board }, job, preset) => ({
    isBlock: job ? job.kind === 'block' : Boolean(preset.isBlock),
    name: job?.name ?? '',
    phone: job?.phone ?? '',
    note: job?.note ?? '',
    serviceIds: job?.serviceIds ?? [],
    personId: job?.personId ?? preset.personId ?? null, // null = on the waiting list
    day: job?.day ?? (board.isPast ? clock.day : board.day),
    startMin: job?.startMin ?? preset.startMin ?? null,
    mins: job?.mins ?? preset.mins ?? VISIT_MINS,
});

/** One form for everything: a new customer, someone waiting, someone on the board, or time off. */
export const useCustomerForm = (context, id, preset) => {
    const { data, clock, act } = context;
    const job = id ? data.jobs[id] : null;

    /** A tech needs a start time: their first opening that day. */
    const withStart = (values) => {
        if (!values.personId || !values.day || values.startMin != null) return values;
        const board = dayBoard(data, values.day, clock);
        const start = firstOpening(board, board.blocks[values.personId] ?? [], { mins: values.mins, skipId: id });
        return { ...values, startMin: start ?? Math.min(board.now ?? board.openMin, board.closeMin - 15) };
    };

    const [form, setForm] = useState(() => withStart(firstValues(context, job, preset)));
    const [problem, setProblem] = useState('');
    const update = (values) => {
        setProblem('');
        setForm((old) => withStart({ ...old, ...values }));
    };
    const toggleService = (serviceId) =>
        update({ serviceIds: form.serviceIds.includes(serviceId) ? form.serviceIds.filter((x) => x !== serviceId) : [...form.serviceIds, serviceId] });

    const problemWith = ({ isBlock, serviceIds, personId, day }) => {
        if (isBlock && !personId) return 'Pick whose time to block off.';
        if (!isBlock && !serviceIds.length) return 'Pick at least one service.';
        return personId && !day ? 'Pick a date.' : '';
    };

    /** Saves and returns the day it's on, or null if something is missing. */
    const save = () => {
        const found = problemWith(form);
        setProblem(found);
        if (found) return null;
        const { isBlock, personId, day, startMin, mins } = form;
        const name = form.name.trim() || (isBlock ? 'Time off' : 'Guest');
        const details = {
            name,
            phone: isBlock ? '' : form.phone.trim(),
            note: form.note.trim(),
            serviceIds: isBlock ? [] : form.serviceIds,
            label: isBlock ? '' : labelFor(data, form.serviceIds),
        };
        const base = job ?? { kind: isBlock ? 'block' : 'appt', day };
        const spot = personId ? placePatch(base, { day, personId, start: startMin, mins }) : waitPatch(job, clock);
        const isStillWaiting = job?.status === 'waiting' && !personId;
        act(job ? `${name} changed` : `${name} added`, [{ table: 'jobs', id: id ?? newId(), patch: isStillWaiting ? details : { ...details, ...spot } }]);
        return personId ? day : clock.day;
    };

    const check = form.personId && form.day ? checkSlot(data, clock, form, id) : { text: '' };
    return { job, form, update, toggleService, save, problem, check };
};
