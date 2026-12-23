import Button from './Button';

/** One line at the bottom of the screen, with an optional button. */
const Toast = ({ text, actionLabel, onAction, tone }) => (
    <div className={`pointer-events-auto flex min-h-16 items-center gap-4 rounded-lg border-2 px-4 py-2 ${tone === 'gold' ? 'gold-edge' : 'border-line bg-raised'}`}>
        <span className='flex-1'>{text}</span>
        {actionLabel && <Button onClick={onAction}>{actionLabel}</Button>}
    </div>
);

export default Toast;
