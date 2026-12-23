/** @type {import('tailwindcss').Config} */
export default {
    // lib/shades.js holds the techs' polish colours, so Tailwind has to read it too.
    content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}', './lib/**/*.js'],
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
            colors: {
                paper: 'var(--paper)',
                ink: 'var(--ink)',
                soft: 'var(--soft)',
                line: 'var(--line)',
                shade: 'var(--shade)',
                berry: 'var(--berry)',
                blush: '#ffd0dc',
                deep: '#3a0719',
                rose: '#c8174b',
                hot: '#ff2f63',
            },
        },
    },
};
