const BOX = 'min-h-11 w-full min-w-0 rounded-lg border border-soft bg-paper p-2 text-ink';

export const Field = ({ label, children }) => (
    <label className='block min-w-0'>
        <span className='mb-1 block font-semibold'>{label}</span>
        {children}
    </label>
);

export const Input = ({ className = '', ...props }) => <input className={`${BOX} ${className}`} autoComplete='off' {...props} />;

export const Textarea = ({ className = '', ...props }) => <textarea className={`${BOX} ${className}`} {...props} />;

export const Select = ({ options, className = '', ...props }) => (
    <select className={`${BOX} ${className}`} {...props}>
        {options.map(([value, label]) => (
            <option key={value} value={value}>
                {label}
            </option>
        ))}
    </select>
);

export const Tick = ({ label, ...props }) => (
    <label className='flex min-h-11 items-center gap-2'>
        <input type='checkbox' className='h-6 w-6 flex-none accent-rose' {...props} />
        <span>{label}</span>
    </label>
);

export const Group = ({ label, children }) => (
    <fieldset className='min-w-0'>
        <legend className='mb-1 font-semibold'>{label}</legend>
        {children}
    </fieldset>
);
