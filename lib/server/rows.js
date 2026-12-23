import 'server-only';

const toCamelKey = (key) => key.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
const toSnakeKey = (key) => key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
const mapKeys = (row, fn) => Object.fromEntries(Object.entries(row).map(([k, v]) => [fn(k), v]));

export const toCamel = (row) => mapKeys(row, toCamelKey);
export const toSnake = (row) => mapKeys(row, toSnakeKey);

/** The tables the page can change, by the name it uses for them. */
export const TABLES = {
    jobs: 'salon_jobs',
    shifts: 'salon_shifts',
    adjustments: 'salon_turn_adjustments',
    people: 'salon_people',
    services: 'salon_services',
    salon: 'salon_salons',
};
