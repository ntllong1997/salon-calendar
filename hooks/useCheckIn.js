import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { callApi } from '@/lib/api';
import { newId } from '@/lib/newId';

const THANKS_MS = 12000; // then the screen is ready for the next customer
const IDLE_MS = 90000; // someone walked away halfway: clear what they typed
const BLANK = { name: '', serviceIds: [] };

/** The check-in tablet: what the customer picked, sending it, and starting over. */
export const useCheckIn = () => {
    const router = useRouter();
    const [form, setForm] = useState(BLANK);
    const [message, setMessage] = useState('');
    const [isSending, setIsSending] = useState(false);
    const [done, setDone] = useState(null); // { name, ahead }
    const visitId = useRef(null); // the same for every retry, so nobody is added twice

    const reset = useCallback(() => {
        setForm(BLANK);
        setMessage('');
        setDone(null);
        visitId.current = null;
        router.refresh(); // picks up any change to the services
    }, [router]);

    const isBlank = !form.name && !form.serviceIds.length;
    useEffect(() => {
        if (isSending || (isBlank && !done)) return undefined;
        const timer = setTimeout(reset, done ? THANKS_MS : IDLE_MS);
        return () => clearTimeout(timer);
    }, [form, isBlank, isSending, done, reset]);

    const update = (values) => {
        setMessage('');
        setForm((old) => ({ ...old, ...values }));
    };
    const toggleService = (id) =>
        update({ serviceIds: form.serviceIds.includes(id) ? form.serviceIds.filter((x) => x !== id) : [...form.serviceIds, id] });

    const send = async () => {
        const name = form.name.trim();
        if (!name) return setMessage('Please type your name.');
        if (!form.serviceIds.length) return setMessage('Please pick at least one service.');
        visitId.current ??= newId();
        setIsSending(true);
        setMessage('');
        try {
            const { ahead } = await callApi('/api/checkin', { id: visitId.current, name, serviceIds: form.serviceIds });
            setDone({ name, ahead });
        } catch (error) {
            setMessage(error.status ? error.message : 'No connection. Try again, or see the front desk.');
            if (error.status === 409) {
                setForm((old) => ({ ...old, serviceIds: [] }));
                router.refresh();
            }
        } finally {
            setIsSending(false);
        }
        return undefined;
    };

    return { form, update, toggleService, send, reset, message, isSending, done };
};
