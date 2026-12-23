// "How long if someone walks in now?" Pure, so it can be tested alone.
// Relative imports only, so `node --test` can load this file.
import { activeServices, canDo, planDay, servicesInfo } from './schedule.js';
import { clockText, durationText } from './time.js';

/** What the client picked -> the job(s) to place. Splitting makes one per service. */
function walkInJobs(data, picks) {
    const ids = activeServices(data).map((s) => s.id).filter((id) => picks.serviceIds.includes(id));
    if (!ids.length) return [];
    const groups = picks.isSplit && ids.length > 1 ? ids.map((id) => [id]) : [ids];
    return groups.map((group, i) => ({
        id: `new-${i}`,
        kind: 'walk',
        name: picks.name.trim() || 'Walk-in',
        personId: picks.personId,
        requested: Boolean(picks.personId),
        ...servicesInfo(data, group),
    }));
}

/** Waits round up to 5 minutes: better early than late. */
const waitText = (mins) => (mins <= 0 ? 'No wait' : durationText(Math.ceil(mins / 5) * 5));

/** Nothing picked yet: when is anyone free for a short service? */
function describeSoonest(plan, clock) {
    const spot = plan.bestSpot(plan.pool, { serviceIds: [], mins: 30 });
    if (!spot) return ['No opening', 'Nobody has 30 minutes left today.'];
    return [waitText(spot.start - clock.min), `${spot.tech.name} is the next one free. Pick a service to be exact.`];
}

function describe({ data, clock, plan, jobs, quotes, first }) {
    const { openMin, closeMin } = data.salon;
    if (clock.min >= closeMin || clock.min < openMin - 60) return ['Closed', `Open ${clockText(openMin)} to ${clockText(closeMin)}`];
    if (!plan.pool.length) return ['No techs in', "Tap a tech's name in the calendar to clock them in."];
    if (!jobs.length) return describeSoonest(plan, clock);
    if (first == null) return ['No opening', 'Nobody has room left today for that.'];
    const title = waitText(first - clock.min);
    if (quotes.length === 1) return [title, `${quotes[0].spot.tech.name} at ${clockText(first)}, done about ${clockText(quotes[0].spot.end)}`];
    const each = quotes.map((q) => `${q.job.label}: ${q.spot.tech.name} at ${clockText(q.spot.start)}.`).join(' ');
    return [title, `${each} All done about ${clockText(Math.max(...quotes.map((q) => q.spot.end)))}.`];
}

/** Today's plan with the possible walk-in placed in it, and what to tell them. */
export function quoteWalkIn(data, clock, picks) {
    const plan = planDay(data, clock.day, clock);
    const chosen = plan.pool.some((t) => t.id === picks.personId) ? picks.personId : null;
    const isSplit = picks.isSplit && picks.serviceIds.length > 1;
    const jobs = walkInJobs(data, { ...picks, isSplit, personId: isSplit ? null : chosen });
    const total = servicesInfo(data, picks.serviceIds);
    const perTech = plan.pool.map((tech) => ({
        tech,
        isTrained: canDo(tech, picks.serviceIds),
        start: jobs.length && canDo(tech, picks.serviceIds) ? plan.firstGap(tech.id, total.mins) : null,
    }));
    const used = [];
    const quotes = jobs.map((job) => {
        const spot = plan.place(job, 'new', used);
        if (spot) used.push(spot.tech.id);
        return { job, spot };
    });
    const isPlaced = quotes.length > 0 && quotes.every((q) => q.spot);
    const first = isPlaced ? Math.min(...quotes.map((q) => q.spot.start)) : null;
    const [title, detail] = describe({ data, clock, plan, jobs, quotes, first });
    const isOpen = clock.min >= data.salon.openMin && clock.min < data.salon.closeMin;
    const canStart = isPlaced && isOpen && quotes.every((q) => q.spot.start <= clock.min);
    return { plan, perTech, quotes, title, detail, canStart, personId: isSplit ? null : chosen, isSplit };
}
