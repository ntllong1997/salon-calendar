'use client';

import { useCallback, useEffect, useState } from 'react';
import { callApi } from '@/lib/api';
import { keyFrom, LINKS } from '@/lib/links';
import Button from './ui/Button';
import { Field, Input } from './ui/fields';

const TEXT = {
    board: {
        opening: 'Opening the salon board',
        title: 'Open your private link',
        help: 'Tap the link the salon owner sent you. If you put this page on your Home Screen, paste the link here once.',
        label: 'Your private link',
        button: 'Sign in',
    },
    checkin: {
        opening: 'Opening check-in',
        title: 'Set up this check-in tablet',
        help: 'On the salon board, open Menu, then Check-in tablet. Open that link here, or paste it below.',
        label: 'Check-in link',
        button: 'Start check-in',
    },
};

/** Shown when this device has no key yet. Opening a private link gives it one. */
const JoinGate = ({ kind = 'board' }) => {
    const [isOpening, setIsOpening] = useState(true);
    const [message, setMessage] = useState('');
    const [link, setLink] = useState('');
    const text = TEXT[kind];

    const join = useCallback(
        async (token) => {
            setIsOpening(true);
            try {
                await callApi(LINKS[kind].api, { token });
                // Take the key out of the address bar, so sharing the page doesn't share access.
                window.location.replace(LINKS[kind].home);
            } catch (error) {
                setMessage(error.message);
                setIsOpening(false);
            }
        },
        [kind]
    );

    useEffect(() => {
        const token = keyFrom(kind, window.location.hash);
        if (token) join(token);
        else setIsOpening(false);
    }, [join, kind]);

    const handleSubmit = (event) => {
        event.preventDefault();
        const token = keyFrom(kind, link);
        if (token) join(token);
        else setMessage("That isn't the full link. Copy the whole thing and paste it again.");
    };

    if (isOpening) return <p className='p-8 text-title font-semibold'>{text.opening}</p>;
    return (
        <main className='mx-auto max-w-md p-8'>
            <h1 className='text-title font-semibold'>{text.title}</h1>
            <p className='mt-2'>{text.help}</p>
            <form onSubmit={handleSubmit} className='mt-8 grid gap-4'>
                <Field label={text.label}>
                    <Input value={link} onChange={(e) => setLink(e.target.value)} autoCapitalize='off' autoCorrect='off' spellCheck={false} />
                </Field>
                <Button type='submit' tone='go'>
                    {text.button}
                </Button>
                <p role='status'>{message}</p>
            </form>
        </main>
    );
};

export default JoinGate;
