import { useCallback, useEffect, useRef, useState } from 'react';
import { callApi } from '@/lib/api';
import { newArrivals } from '@/lib/board';
import { applyEdits } from '@/lib/edits';

const POLL_MS = 10000;
const TOAST_MS = 7000;

/**
 * The salon's data, kept fresh from the server.
 * act() shows a change right away, saves it, and offers Undo.
 */
export const useSalon = (initial) => {
    const [data, setData] = useState(initial);
    const [toast, setToast] = useState(null); // { text, undo? }
    const [isOffline, setIsOffline] = useState(false);
    const latest = useRef(initial);
    const queue = useRef([]);
    const isSending = useRef(false);

    const show = useCallback((next) => {
        latest.current = next;
        setData(next);
    }, []);

    const refresh = useCallback(
        async (isForced = false) => {
            if (isSending.current || queue.current.length) return;
            try {
                const since = isForced ? '' : `?since=${encodeURIComponent(latest.current.changedAt)}`;
                const answer = await callApi(`/api/state${since}`, undefined, 'GET');
                setIsOffline(false);
                if (answer.same || isSending.current || queue.current.length) return;
                const names = newArrivals(latest.current, answer).map((j) => j.name);
                show(answer);
                // Never over an Undo someone may still want.
                if (names.length && answer.me.role !== 'viewer') setToast((old) => old ?? { text: `${names.join(', ')} checked in` });
            } catch (error) {
                if (error.status === 401) window.location.reload();
                else setIsOffline(true);
            }
        },
        [show]
    );

    const send = useCallback(async () => {
        if (isSending.current) return;
        isSending.current = true;
        try {
            while (queue.current.length) {
                const answer = await callApi('/api/changes', { changes: queue.current[0] });
                queue.current.shift();
                setIsOffline(false);
                if (!queue.current.length) show(answer);
            }
            isSending.current = false;
        } catch (error) {
            // Put the page back to what is really saved, and say so.
            queue.current = [];
            isSending.current = false;
            setToast({ text: error.status ? error.message : "Not saved: no connection. Try again when you're back online." });
            refresh(true);
        }
    }, [refresh, show]);

    const act = useCallback(
        (text, edits) => {
            const { next, changes, undo } = applyEdits(latest.current, edits);
            if (!changes.length) return;
            show(next);
            queue.current.push(changes);
            setToast({ text, undo });
            send();
        },
        [send, show]
    );

    const undo = useCallback(() => toast?.undo && act('Undone', toast.undo), [act, toast]);

    useEffect(() => {
        const check = () => document.visibilityState === 'visible' && refresh();
        const timer = setInterval(check, POLL_MS);
        document.addEventListener('visibilitychange', check);
        return () => {
            clearInterval(timer);
            document.removeEventListener('visibilitychange', check);
        };
    }, [refresh]);

    useEffect(() => {
        if (!toast) return undefined;
        const timer = setTimeout(() => setToast(null), TOAST_MS);
        return () => clearTimeout(timer);
    }, [toast]);

    return { data, act, undo, toast, setToast, isOffline, refresh };
};
