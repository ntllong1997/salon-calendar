/** One pill in a row of choices on the berry panel. */
const Choice = ({ label, note, isOn, ...props }) => (
    <button
        type='button'
        aria-pressed={isOn}
        className={`min-h-11 flex-none rounded-lg border px-4 py-1 text-left leading-5 disabled:opacity-50 ${isOn ? 'border-white bg-white text-deep' : 'border-[#b06a83]'}`}
        {...props}
    >
        {label}
        {note && <span className='block text-small'>{note}</span>}
    </button>
);

export const ChoiceRow = ({ label, children }) => (
    <fieldset className='mt-4 min-w-0'>
        <legend className='font-semibold'>{label}</legend>
        <div className='-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:flex-wrap lg:overflow-visible'>{children}</div>
    </fieldset>
);

export default Choice;
