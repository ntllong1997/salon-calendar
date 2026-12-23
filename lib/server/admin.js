import 'server-only';
import { createClient } from '@supabase/supabase-js';

/**
 * Supabase with the service-role key. It bypasses RLS, so it must never reach
 * the browser: `server-only` makes importing this from a client component a
 * build error. Only touch salon_ tables here; the project also runs Moon Tea.
 */
export function createAdminClient() {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set.');
    return createClient(url, key, { auth: { persistSession: false } });
}

const PAGE = 1000; // Supabase returns at most 1000 rows per request

/** Every row of a query. `query` builds it afresh for each page. */
export async function fetchAll(query, orderBy) {
    const rows = [];
    for (let from = 0; ; from += PAGE) {
        const { data, error } = await orderBy.reduce((q, column) => q.order(column), query()).range(from, from + PAGE - 1);
        if (error) throw error;
        rows.push(...data);
        if (data.length < PAGE) return rows;
    }
}
