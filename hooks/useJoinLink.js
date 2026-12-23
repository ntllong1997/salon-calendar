import { useEffect } from 'react';
import { callApi } from '@/lib/api';
import { keyFrom, LINKS } from '@/lib/links';

/** This device already has a key, but opened a different private link: switch to it. */
export const useJoinLink = (kind) => {
    useEffect(() => {
        const token = keyFrom(kind, window.location.hash);
        if (!token) return;
        callApi(LINKS[kind].api, { token })
            .catch(() => null) // an old link: stay as before
            .finally(() => window.location.replace(LINKS[kind].home));
    }, [kind]);
};
