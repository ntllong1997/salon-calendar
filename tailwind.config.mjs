/** @type {import('tailwindcss').Config} */
export default {
    content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}'],
    theme: {
        // Four text sizes only, each clearly different from the next.
        fontSize: {
            small: ['13px', '16px'],
            body: ['16px', '24px'],
            title: ['24px', '32px'],
            big: ['48px', '56px'],
        },
        extend: {
            fontFamily: { sans: ['"Be Vietnam Pro"', 'system-ui', 'sans-serif'] },
            // Black, then grays that are clearly apart from each other.
            colors: {
                panel: '#141414',
                raised: '#292929',
                line: '#474747',
                soft: '#a8a8a8',
                ink: '#f5f5f5',
                gold: '#e8c56a',
            },
        },
    },
};
