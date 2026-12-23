import { clockText } from '@/lib/time';
import { useSalonContext } from '../SalonContext';
import Button from '../ui/Button';
import Sheet from '../ui/Sheet';
import { Group } from '../ui/fields';

/** Tap a waiting client, then tap the tech who takes them. */
const WaitingSheet = ({ id }) => {
    const { data, clock, plan, act, close } = useSalonContext();
    const job = data.jobs[id];
    if (job?.status !== 'waiting' || !plan.isToday) return <Sheet title='No longer waiting' onClose={close} />;
    const suggested = plan.spots[id]?.tech.id;
    // Real openings only, so the front desk can take someone out of order.
    const options = plan.working
        .map((tech) => ({ tech, start: plan.firstGap(tech.id, job.mins, undefined, true) }))
        .sort((a, b) => (a.start ?? Infinity) - (b.start ?? Infinity) || (b.tech.id === suggested) - (a.tech.id === suggested));

    const save = (text, patch) => {
        act(text, [{ table: 'jobs', id, patch }]);
        close();
    };
    const noteFor = (start) => {
        if (start == null) return 'no room today';
        return start <= clock.min ? 'free now' : clockText(start);
    };

    return (
        <Sheet title={job.name} onClose={close}>
            <p>
                {job.label}. Here since {clockText(job.arrivedMin)}.
            </p>
            <Group label='Who takes them?'>
                <div className='grid gap-2'>
                    {options.map(({ tech, start }) => (
                        <Button
                            key={tech.id}
                            tone={tech.id === suggested ? 'go' : 'plain'}
                            disabled={start == null}
                            onClick={() => save(`Given to ${tech.name}`, { status: 'booked', personId: tech.id, startMin: start })}
                        >
                            {tech.name}, {noteFor(start)}
                        </Button>
                    ))}
                </div>
            </Group>
            <Button onClick={() => save(`${job.name} removed`, { status: 'gone' })}>They left</Button>
        </Sheet>
    );
};

export default WaitingSheet;
