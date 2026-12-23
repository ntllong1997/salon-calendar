import { Check } from 'lucide-react';
import Button from '../ui/Button';

const aheadText = (ahead) => {
    if (!ahead) return 'Nobody is waiting ahead of you.';
    return ahead === 1 ? '1 person is waiting ahead of you.' : `${ahead} people are waiting ahead of you.`;
};

const CheckedIn = ({ name, ahead, onDone }) => (
    <main role='status' className='mx-auto flex min-h-dvh max-w-3xl flex-col items-start justify-center p-4 sm:p-8'>
        <span className='gold flex h-16 w-16 items-center justify-center rounded-full text-black'>
            <Check aria-hidden size={32} strokeWidth={3} />
        </span>
        <h1 className='mt-8 max-w-full break-words text-big font-semibold'>You&apos;re checked in, {name}</h1>
        <p className='mt-4 text-title'>Please have a seat. We&apos;ll call your name.</p>
        <p className='mt-2 text-title text-soft'>{aheadText(ahead)}</p>
        <Button className='mt-8 min-h-16 px-8' onClick={onDone}>
            Next customer
        </Button>
    </main>
);

export default CheckedIn;
