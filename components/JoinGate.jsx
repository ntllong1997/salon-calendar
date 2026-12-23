'use client';

import { useCallback, useEffect, useState } from 'react';
import { callApi } from '@/lib/api';
import Button from './ui/Button';
import { Field, Input } from './ui/fields';

/** The token inside a private link, or null. */
export const tokenFrom = (text) => /[#&]k=([A-Za-z0-9_-]{32})\b/.exec(text)?.[1] ?? null;

/** Shown to anyone not signed in. Opening a private link signs them in. */
const JoinGate = () => {
    const [isOpening, setIsOpening] = useState(true);
    const [message, setMessage] = useState('');
    const [link, setLink] = useState('');

    const join = useCallback(async (token) => {
        setIsOpening(true);
        try {
            await callApi('/api/session', { token });
            // Take the key out of the address bar, so sharing the page doesn't share access.
            window.location.replace('/');
        } catch (error) {
            setMessage(error.message);
            setIsOpening(false);
        }
    }, []);

    useEffect(() => {
        const token = tokenFrom(window.location.hash);
        if (token) join(token);
        else setIsOpening(false);
    }, [join]);

    const handleSubmit = (event) => {
        event.preventDefault();
        const token = tokenFrom(link);
        if (token) join(token);
        else setMessage("That isn't a full private link. Copy the whole thing and paste it again.");
    };

    if (isOpening) return <p className='p-8 text-title font-semibold'>Opening the salon calendar</p>;
    return (
        <main className='mx-auto max-w-md p-8'>
            <h1 className='text-title font-semibold'>Open your private link</h1>
            <p className='mt-2'>Tap the link the salon owner sent you. If you put this page on your Home Screen, paste the link here once.</p>
            <form onSubmit={handleSubmit} className='mt-8 grid gap-4'>
                <Field label='Your private link'>
                    <Input value={link} onChange={(e) => setLink(e.target.value)} autoCapitalize='off' autoCorrect='off' spellCheck={false} />
                </Field>
                <Button type='submit' tone='go'>
                    Sign in
                </Button>
                <p role='status'>{message}</p>
            </form>
        </main>
    );
};

export default JoinGate;
