import { dayBoard, extendVisit } from '@/lib/board';
import { useSalonContext } from '../SalonContext';
import Button from '../ui/Button';

const removeLabel = (job) => {
    if (job.kind === 'block') return 'Remove';
    return job.status === 'waiting' ? 'Customer left' : 'Cancel or no-show';
};

/** The quick changes: each one saves right away and can be undone. */
const CustomerActions = ({ job }) => {
    const { data, clock, act, close, startPlacing } = useSalonContext();
    const name = job.name || 'Guest';
    const isOnBoard = job.status === 'booked';
    const hasStarted = isOnBoard && job.kind !== 'block' && job.day === clock.day && job.startMin <= clock.min;
    const isRunning = hasStarted && job.startMin + job.mins > clock.min;
    const soFar = clock.min - job.startMin;

    const change = (text, patch) => {
        act(text, [{ table: 'jobs', id: job.id, patch }]);
        close();
    };
    const handleLonger = () => {
        const blocks = dayBoard(data, job.day, clock).blocks[job.personId] ?? [];
        const { edits, moved } = extendVisit(blocks, job, Math.min(Math.max(job.mins, soFar) + 15, 720));
        const names = moved.map((j) => j.name).join(', ');
        act(`15 more minutes for ${name}${names ? `. Moved back: ${names}` : ''}`, edits);
        close();
    };
    const handleMove = () => {
        close();
        startPlacing(job.id);
    };
    return (
        <div className='flex flex-wrap gap-2 [&>*]:flex-1 [&>*]:basis-32'>
            {isRunning && <Button onClick={() => change(`${name} finished`, { mins: Math.max(soFar, 1) })}>Finished now</Button>}
            {hasStarted && <Button onClick={handleLonger}>Add 15 min</Button>}
            {job.day >= clock.day && <Button onClick={handleMove}>{isOnBoard ? 'Move on the board' : 'Pick a time'}</Button>}
            <Button onClick={() => change(`${name} removed`, { status: 'gone' })}>{removeLabel(job)}</Button>
        </div>
    );
};

export default CustomerActions;
