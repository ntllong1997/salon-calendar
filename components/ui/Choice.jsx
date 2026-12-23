import { Check } from 'lucide-react';

/** A big on/off tile, used to pick services. */
const Choice = ({ label, isOn, className = '', ...props }) => (
    <button
        type='button'
        aria-pressed={isOn}
        className={`flex min-h-11 items-center justify-between gap-2 rounded-lg border-2 px-4 py-2 text-left ${isOn ? 'gold-edge font-semibold' : 'border-line bg-panel hover:bg-raised'} ${className}`}
        {...props}
    >
        {label}
        {isOn && <Check aria-hidden className='flex-none text-gold' />}
    </button>
);

export default Choice;
