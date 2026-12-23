import { useState } from 'react';
import { useJobActions } from '@/hooks/useJobActions';
import { isIn, planDay, techsOn, turnsOf, turnsText } from '@/lib/schedule';
import { clockText, durationText } from '@/lib/time';
import { useSalonContext } from '../SalonContext';
import Button from '../ui/Button';
import Sheet from '../ui/Sheet';
import { Field, Select } from '../ui/fields';

const whenText = (job) => {
    if (job.status === 'waiting') return `Here since ${clockText(job.arrivedMin)}`;
    if (job.beganMin != null) return `Started ${clockText(job.beganMin)}`;
    return `${clockText(job.startMin)}, ${durationText(job.mins)}`;
};

/** Techs who are in, free ones first, then fewest turns. */
const startOptions = (data, clock, plan) => {
    const busyTo = (t) => plan.blocks[t.id].find((b) => ['working', 'block', 'phone'].includes(b.kind) && b.start <= clock.min && b.end > clock.min)?.end;
    return techsOn(data, clock.day)
        .filter((t) => isIn(data, t.id, clock.day))
        .map((t) => ({ id: t.id, name: t.name, busy: busyTo(t), turns: turnsOf(data, t.id, clock.day) }))
        .sort((a, b) => Boolean(a.busy) - Boolean(b.busy) || a.turns - b.turns)
        .map((o) => [o.id, `${o.name}, ${o.busy ? `busy to ${clockText(o.busy)}` : 'free now'}, ${turnsText(o.turns)}`]);
};

const JobSheet = ({ id }) => {
    const context = useSalonContext();
    const { data, clock, close, open, canEdit } = context;
    const job = data.jobs[id];
    const [picked, setPicked] = useState(null);
    const actions = useJobActions(context, job ?? {});
    if (!job) return <Sheet title='This booking was removed' onClose={close} />;

    const today = planDay(data, clock.day, clock);
    const canStart = canEdit && job.day === clock.day && job.kind !== 'block' && (job.status === 'waiting' || job.status === 'booked');
    const options = canStart ? startOptions(data, clock, today) : [];
    const best = job.personId ?? today.spots[id]?.tech.id;
    const personId = picked ?? (options.some(([key]) => key === best) ? best : options[0]?.[0]);
    const techName = data.people[job.personId]?.name;
    const techLine = techName ? `${techName}${job.requested ? ' (asked for)' : ''}` : 'Any tech';
    const lines = [job.label, whenText(job), techLine, job.phone, job.note].filter(Boolean);
    const isOpenJob = job.status === 'booked' || job.status === 'waiting';

    return (
        <Sheet title={job.name || 'Guest'} onClose={close}>
            <div>
                {lines.map((line) => (
                    <p key={line}>{line}</p>
                ))}
            </div>
            {canStart && options.length > 0 && (
                <Field label='Tech'>
                    <Select value={personId} onChange={(e) => setPicked(e.target.value)} options={options} />
                </Field>
            )}
            {canStart && !options.length && <p>Clock in a tech before starting.</p>}
            {canEdit && (
                <div className='flex flex-wrap gap-2 [&>*]:flex-1 [&>*]:basis-32'>
                    {canStart && options.length > 0 && (
                        <Button tone='go' onClick={() => actions.start(personId)}>
                            Start now
                        </Button>
                    )}
                    {job.status === 'booked' && <Button onClick={() => open('booking', id)}>Change</Button>}
                    {isOpenJob && <Button onClick={actions.remove}>{removeLabel(job)}</Button>}
                    {job.status === 'working' && (
                        <>
                            <Button tone='go' onClick={actions.finish}>
                                Finished
                            </Button>
                            <Button onClick={actions.addTime}>Needs 10 more min</Button>
                            <Button onClick={actions.unstart}>Not started yet</Button>
                        </>
                    )}
                    {job.status === 'done' && <Button onClick={actions.unfinish}>Not finished yet</Button>}
                </div>
            )}
        </Sheet>
    );
};

const removeLabel = (job) => {
    if (job.kind === 'block') return 'Remove';
    return job.status === 'waiting' ? 'Client left' : 'Cancel or no-show';
};

export default JobSheet;
