import { useEffect, useRef } from 'react';
import Button from './Button';

/** A pop-up: slides over the bottom on phones, sits in the middle on iPads. */
const Sheet = ({ title, onClose, onSubmit, submitLabel, message, children }) => {
    const ref = useRef(null);
    useEffect(() => {
        const dialog = ref.current;
        if (!dialog.open) dialog.showModal();
        return () => dialog.close();
    }, []);

    const handleSubmit = (event) => {
        event.preventDefault();
        onSubmit?.();
    };

    return (
        <dialog
            ref={ref}
            onCancel={onClose}
            aria-labelledby='sheet-title'
            className='mb-0 mt-auto max-h-[92dvh] w-full max-w-full overflow-auto rounded-t-2xl bg-paper p-0 text-ink backdrop:bg-deep/60 sm:my-auto sm:max-w-lg sm:rounded-2xl'
        >
            <form noValidate onSubmit={handleSubmit} className='grid gap-4 p-4 [&>*]:min-w-0'>
                <h2 id='sheet-title' className='text-title font-semibold'>
                    {title}
                </h2>
                {children}
                <p role='status' className='min-h-6'>
                    {message}
                </p>
                <div className='flex flex-wrap gap-2 [&>*]:flex-1'>
                    <Button onClick={onClose}>Close</Button>
                    {submitLabel && (
                        <Button type='submit' tone='go'>
                            {submitLabel}
                        </Button>
                    )}
                </div>
            </form>
        </dialog>
    );
};

export default Sheet;
