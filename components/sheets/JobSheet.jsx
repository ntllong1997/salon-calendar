import { clockText } from '@/lib/time';
import { useSalonContext } from '../SalonContext';
import Button from '../ui/Button';
import Sheet from '../ui/Sheet';

const JobSheet = ({ id }) => {
    const { data, clock, plan, act, close, open, canEdit } = useSalonContext();
    const job = data.jobs[id];
    const block = Object.values(plan.blocks).flat().find((b) => b.job.id === id);
    if (!job || !block) return <Sheet title='This booking was removed' onClose={close} />;
    const change = (text, patch) => {
        act(text, [{ table: 'jobs', id, patch }]);
        close();
    };
    return (
        <Sheet title={job.name} onClose={close}>
            <p>
                {job.label && `${job.label}. `}
                {clockText(block.start)} to {clockText(block.end)} with {data.people[job.personId]?.name}.
            </p>
            {canEdit && job.day >= clock.day && (
                <div className='grid grid-cols-2 gap-2'>
                    {block.kind === 'now' && (
                        <>
                            <Button tone='go' onClick={() => change('10 minutes added', { mins: job.mins + 10 })}>
                                10 more min
                            </Button>
                            <Button onClick={() => change(`${job.name} is done`, { startMin: block.start, mins: Math.max(1, clock.min - block.start) })}>Done now</Button>
                        </>
                    )}
                    <Button onClick={() => open('booking', id)}>Change</Button>
                    <Button onClick={() => change(`${job.name} removed`, { status: 'gone' })}>Remove</Button>
                </div>
            )}
        </Sheet>
    );
};

export default JobSheet;
