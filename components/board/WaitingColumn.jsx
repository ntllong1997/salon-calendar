import { describeSpot, waitingOn } from '@/lib/schedule';
import { useSalonContext } from '../SalonContext';
import Button from '../ui/Button';

/** Walk-ins waiting: a column on wide screens, a row of cards on phones. */
const WaitingColumn = () => {
    const { data, clock, plan, open, canEdit } = useSalonContext();
    const waiting = waitingOn(data, clock.day);
    const Card = canEdit ? 'button' : 'div';
    return (
        <section aria-label='Waiting' className='border-b-2 border-ink p-4 md:w-60 md:flex-none md:overflow-auto md:border-b-0 md:border-r-2'>
            <div className='flex items-center justify-between gap-2 md:block'>
                <h2 className='text-title font-semibold'>Waiting{waiting.length > 0 && ` ${waiting.length}`}</h2>
                {canEdit && (
                    <Button tone='go' className='md:mt-2 md:w-full' onClick={() => open('walkin')}>
                        Add walk-in
                    </Button>
                )}
            </div>
            {!waiting.length && <p className='mt-2 text-soft'>Nobody waiting</p>}
            {waiting.length > 0 && (
                <ul className='-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:mt-4 md:flex-col md:px-0'>
                    {waiting.map((job) => {
                        const { wait, when, isNow } = describeSpot(plan.spots[job.id], clock.min);
                        return (
                            <li key={job.id} className='w-52 flex-none md:w-full'>
                                <Card
                                    className={`block w-full rounded-lg border-2 border-rose p-2 text-left ${isNow ? 'bg-rose text-white' : 'bg-blush text-deep'}`}
                                    {...(canEdit ? { type: 'button', onClick: () => open('waiting', job.id) } : {})}
                                >
                                    <strong className='block truncate font-semibold'>{job.name}</strong>
                                    <span className='block truncate text-small'>{job.label}</span>
                                    <span className='mt-2 block font-semibold'>{isNow ? when : wait}</span>
                                    {!isNow && when && <span className='block text-small'>{when}</span>}
                                </Card>
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
};

export default WaitingColumn;
