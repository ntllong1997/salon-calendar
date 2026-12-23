'use client';

import Button from '@/components/ui/Button';

const ErrorPage = ({ reset }) => (
    <main className='mx-auto grid max-w-md gap-4 p-8'>
        <h1 className='text-title font-semibold'>The calendar didn&apos;t load</h1>
        <p>Check the internet, then try again. Nothing you saved is lost.</p>
        <Button tone='go' onClick={reset}>
            Try again
        </Button>
    </main>
);

export default ErrorPage;
