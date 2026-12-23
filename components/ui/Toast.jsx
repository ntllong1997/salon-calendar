import Button from './Button';

const Toast = ({ toast, onUndo }) => (
    <div role='status' aria-live='polite' className='pointer-events-none fixed inset-x-4 bottom-4 z-20 mx-auto max-w-md'>
        {toast && (
            <div className='pointer-events-auto flex items-center gap-4 rounded-lg border border-soft bg-[#1d0a12] px-4 py-2 text-white'>
                <span className='flex-1'>{toast.text}</span>
                {toast.undo && <Button onClick={onUndo}>Undo</Button>}
            </div>
        )}
    </div>
);

export default Toast;
