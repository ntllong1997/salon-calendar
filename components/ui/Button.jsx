const TONES = {
    plain: 'border-current',
    go: 'border-rose bg-rose font-semibold text-white',
    // On the berry panels
    blush: 'border-blush bg-blush font-semibold text-deep',
};

const Button = ({ tone = 'plain', isIcon = false, className = '', type = 'button', ...props }) => (
    <button
        type={type}
        className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border ${isIcon ? 'w-11 flex-none' : 'px-4'} disabled:cursor-default disabled:opacity-50 ${TONES[tone]} ${className}`}
        {...props}
    />
);

export default Button;
