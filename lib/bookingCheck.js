// Is this booking time any good? Pure, so it can be tested alone.
// Relative imports only, so `node --test` can load this file.
import { canDo, planDay } from './schedule.js';
import { clockText } from './time.js';

const roundUp = (min) => (min == null ? null : Math.ceil(min / 5) * 5);

function checkTech(plan, tech, form) {
    const { startMin, mins, serviceIds } = form;
    if (!canDo(tech, serviceIds)) return { text: `${tech.name} doesn't do this service.` };
    if (!plan.isTaken(tech.id, startMin, startMin + mins, true)) return { text: `${tech.name} is free then.` };
    const clash = plan.blocks[tech.id].find(
        (b) => !['done', 'hold', 'waiting'].includes(b.kind) && b.start < startMin + mins && b.end > startMin
    );
    return {
        text: `${tech.name} is taken ${clockText(clash.start, false)} to ${clockText(clash.end)}.`,
        suggestion: roundUp(plan.firstGap(tech.id, mins, startMin, true)),
    };
}

/** { text, suggestion? } about the time in a booking form. `id` is the job being changed. */
export function checkBooking(data, clock, form, id) {
    const { openMin, closeMin } = data.salon;
    const { day, startMin, mins } = form;
    if (!form.isBlock && !form.serviceIds.length) return { text: '' };
    if (!day) return { text: 'Pick a date.' };
    if (day < clock.day || (day === clock.day && startMin < clock.min - 10)) return { text: 'That time has already passed.' };
    if (startMin < openMin || startMin + mins > closeMin) {
        return { text: `That runs outside your hours, ${clockText(openMin)} to ${clockText(closeMin)}.` };
    }
    const plan = planDay(data, day, clock, id);
    const tech = plan.techs.find((t) => t.id === form.personId);
    if (tech) return checkTech(plan, tech, form);
    if (form.isBlock) return { text: '' };
    const free = plan.bookable.filter((t) => canDo(t, form.serviceIds) && !plan.isTaken(t.id, startMin, startMin + mins));
    if (free.length) return { text: `${free.length} tech${free.length > 1 ? 's' : ''} free then.` };
    return { text: 'Nobody is free then.', suggestion: roundUp(plan.bestSpot(plan.bookable, form, startMin)?.start) };
}
