import { clockText } from '@/lib/time';
import { useSalonContext } from '../SalonContext';
import Button from '../ui/Button';
import Choice, { ChoiceRow } from './Choice';

const noteFor = ({ start, isTrained }, now) => {
    if (!isTrained) return "Doesn't do this";
    if (start == null) return 'No room';
    return start <= now ? 'Free now' : clockText(start);
};

/** Which tech, the client's name, and the buttons that save the walk-in. */
const WalkInDetails = ({ picks, setPicks, quote, onAdded }) => {
    const { clock, act } = useSalonContext();
    const starts = quote.perTech.map((p) => p.start).filter((s) => s != null);
    const anyNote = starts.length && !quote.isSplit ? clockText(Math.min(...starts)) : 'By turn';
    const canSplit = picks.serviceIds.length > 1;

    const save = (text, extra) => {
        const edits = quote.quotes.map(({ job: { id: _id, ...job }, spot }) => ({
            table: 'jobs',
            id: crypto.randomUUID(),
            patch: { ...job, day: clock.day, arrivedMin: clock.min, ...extra(spot) },
        }));
        act(text, edits);
        onAdded();
    };
    const handleStart = () => save('Started', (spot) => ({ status: 'working', personId: spot.tech.id, beganMin: clock.min, startMin: clock.min }));
    const handleWait = () => save('Added to the waiting list', (spot) => ({ status: 'waiting', toldMin: spot?.start ?? null }));
    const names = quote.quotes.map((q) => q.spot?.tech.name).join(' and ');

    return (
        <>
            {canSplit && (
                <ChoiceRow label='Who does it?'>
                    <Choice label='One tech' isOn={!picks.isSplit} onClick={() => setPicks({ ...picks, isSplit: false })} />
                    <Choice label='A tech for each service' isOn={picks.isSplit} onClick={() => setPicks({ ...picks, isSplit: true })} />
                </ChoiceRow>
            )}
            <ChoiceRow label='Which tech?'>
                <Choice label='Any tech' note={anyNote} isOn={!quote.personId} onClick={() => setPicks({ ...picks, personId: null })} />
                {!quote.isSplit &&
                    quote.perTech.map((p) => (
                        <Choice
                            key={p.tech.id}
                            label={p.tech.name}
                            note={picks.serviceIds.length ? noteFor(p, clock.min) : ' '}
                            isOn={quote.personId === p.tech.id}
                            disabled={picks.serviceIds.length > 0 && p.start == null}
                            onClick={() => setPicks({ ...picks, personId: p.tech.id })}
                        />
                    ))}
            </ChoiceRow>
            <label className='mt-4 block'>
                <span className='mb-2 block font-semibold'>Client name</span>
                <input
                    className='h-11 w-full rounded-lg bg-white px-4 text-deep'
                    autoComplete='off'
                    maxLength={60}
                    placeholder='Walk-in'
                    value={picks.name}
                    onChange={(e) => setPicks({ ...picks, name: e.target.value })}
                />
            </label>
            <div className='mt-2 flex flex-wrap gap-2 [&>*]:flex-1 [&>*]:basis-36'>
                {quote.canStart && (
                    <Button tone='blush' onClick={handleStart}>
                        Start with {names}
                    </Button>
                )}
                <Button tone={quote.canStart ? 'plain' : 'blush'} disabled={!quote.quotes.length} onClick={handleWait}>
                    Add to waiting list
                </Button>
            </div>
        </>
    );
};

export default WalkInDetails;
