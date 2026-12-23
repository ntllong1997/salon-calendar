// The two kinds of private link. The key sits after #, so it is never sent to
// servers or link previews; the page trades it for a cookie.
export const LINKS = {
    board: { param: 'k', pattern: /[#&]k=([A-Za-z0-9_-]{32})(?![A-Za-z0-9_-])/, api: '/api/session', home: '/' },
    checkin: { param: 'c', pattern: /[#&]c=([A-Za-z0-9_-]{43})(?![A-Za-z0-9_-])/, api: '/api/checkin/device', home: '/checkin' },
};

/** The key inside a link, or null. */
export const keyFrom = (kind, text) => LINKS[kind].pattern.exec(text)?.[1] ?? null;

export const linkFor = (kind, key) => `${window.location.origin}${LINKS[kind].home}#${LINKS[kind].param}=${key}`;
