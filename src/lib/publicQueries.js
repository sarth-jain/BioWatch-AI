import { supabase } from './supabase';

/**
 * Counts rows from a hardened public view and falls back to the base table
 * when the view has not been deployed in Supabase yet.
 */
export async function countWithFallback(primaryTable, fallbackTable, applyFilter) {
    const runCount = async (table) => {
        let query = supabase.from(table).select('id', { count: 'exact', head: true });
        if (applyFilter) {
            query = applyFilter(query);
        }
        return query;
    };

    const primary = await runCount(primaryTable);
    if (!primary.error && primary.count !== null) {
        return primary.count;
    }

    const fallback = await runCount(fallbackTable);
    if (!fallback.error && fallback.count !== null) {
        return fallback.count;
    }

    return 0;
}
