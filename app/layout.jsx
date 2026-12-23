import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/600.css';
import './globals.css';

export const metadata = {
    title: 'Salon board',
    description: 'Customer check-in and the day board for the salon.',
    robots: { index: false, follow: false },
    appleWebApp: { capable: true, title: 'Salon' },
};

export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#000000' };

const RootLayout = ({ children }) => (
    <html lang='en'>
        <body>{children}</body>
    </html>
);

export default RootLayout;
