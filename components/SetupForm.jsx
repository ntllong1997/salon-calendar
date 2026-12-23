'use client';

import { useState } from 'react';
import { callApi } from '@/lib/api';
import { linkFor } from '@/lib/links';
import ShareLink from './ShareLink';
import Button from './ui/Button';
import { Field, Input } from './ui/fields';

const SetupForm = () => {
    const [form, setForm] = useState({ salonName: '', ownerName: '', code: '' });
    const [message, setMessage] = useState('');
    const [token, setToken] = useState(null);
    const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });

    const handleSubmit = async (event) => {
        event.preventDefault();
        setMessage('Setting up');
        try {
            setToken((await callApi('/api/setup', form)).token);
            setMessage('');
        } catch (error) {
            setMessage(error.message);
        }
    };

    if (token) {
        return (
            <main className='mx-auto grid max-w-md gap-4 p-8'>
                <h1 className='text-title font-semibold'>{form.salonName} is ready</h1>
                <p>This is your own private link. Save it now, because it won&apos;t be shown again. It can change everything, so don&apos;t share it.</p>
                <ShareLink url={linkFor('board', token)} message='My private link to the salon board' />
                <a href='/' className='font-semibold underline'>
                    Open the board
                </a>
            </main>
        );
    }
    return (
        <main className='mx-auto max-w-md p-8'>
            <h1 className='text-title font-semibold'>Set up a salon</h1>
            <form onSubmit={handleSubmit} className='mt-4 grid gap-4'>
                <Field label='Salon name'>
                    <Input required maxLength={60} value={form.salonName} onChange={set('salonName')} />
                </Field>
                <Field label="Owner's name">
                    <Input required maxLength={40} value={form.ownerName} onChange={set('ownerName')} />
                </Field>
                <Field label='Setup code'>
                    <Input required type='password' value={form.code} onChange={set('code')} />
                </Field>
                <Button type='submit' tone='go'>
                    Create salon
                </Button>
                <p role='status'>{message}</p>
            </form>
        </main>
    );
};

export default SetupForm;
