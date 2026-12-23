const TONES = {
    plain: 'border-line bg-black enabled:hover:bg-raised',
    go: 'gold border-transparent font-semibold text-black',
};

const Button = ({ tone = 'plain', isIcon = false, className = '', type = 'button', ...props }) => (
    <button
        type={type}
        className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border bg-origin-border ${isIcon ? 'w-11 flex-none' : 'px-4'} disabled:cursor-default disabled:opacity-50 ${TONES[tone]} ${className}`}
        {...props}
    />
);

export default Button;
