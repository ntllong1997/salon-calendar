import { clockText } from '@/lib/time';
import { useSalonContext } from '../SalonContext';
import Sheet from '../ui/Sheet';

/** One customer, for people who can look but not change anything. */
const DetailsSheet = ({ id }) => {
    const { data, close } = useSalonContext();
    const job = data.jobs[id];
    if (!job || job.status !== 'booked') return <Sheet title='This customer was moved or removed' onClose={close} />;
    const time = `${clockText(job.startMin, false)} to ${clockText(job.startMin + job.mins)}`;
    return (
        <Sheet title={job.name || 'Guest'} onClose={close}>
            <div>
                {job.label && <p>{job.label}</p>}
                <p>
                    {time} with {data.people[job.personId]?.name}
                </p>
            </div>
        </Sheet>
    );
};

export default DetailsSheet;
