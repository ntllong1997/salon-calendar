import { useEffect } from 'react';
import { tokenFrom } from '@/components/JoinGate';
import { callApi } from '@/lib/api';

/** Already signed in, but opened a different private link: switch to it. */
export const useJoinLink = () => {
    useEffect(() => {
        const token = tokenFrom(window.location.hash);
        if (!token) return;
        callApi('/api/session', { token })
            .catch(() => null) // an old link: stay signed in as before
            .finally(() => window.location.replace('/'));
    }, []);
};
