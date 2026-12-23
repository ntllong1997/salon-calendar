/**
 * A new customer's id. It starts with the time (UUID version 7), so people who
 * check in during the same minute stay in order. No imports: `node --test` can
 * load this file.
 */
export function newId(now = Date.now()) {
    const bytes = crypto.getRandomValues(new Uint8Array(10));
    bytes[0] = (bytes[0] & 0x0f) | 0x70;
    bytes[2] = (bytes[2] & 0x3f) | 0x80;
    const rest = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
    const time = now.toString(16).padStart(12, '0');
    return [time.slice(0, 8), time.slice(8), rest.slice(0, 4), rest.slice(4, 8), rest.slice(8)].join('-');
}
