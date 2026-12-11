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

/**
 * Executes a select query against a hardened public view and falls back to
 * the base table when the view does not exist yet (e.g. PGRST205 / 404).
 */
export async function queryWithFallback(primaryTable, fallbackTable, buildQuery, buildFallbackQuery) {
    const primary = await buildQuery(supabase.from(primaryTable));
    if (!primary.error) {
        return primary;
    }

    const isMissingView =
        primary.error.code === 'PGRST205' ||
        primary.status === 404 ||
        (typeof primary.error.message === 'string' && primary.error.message.includes('schema cache'));

    if (!isMissingView) {
        return primary;
    }

    const fallbackBuilder = buildFallbackQuery || buildQuery;
    return fallbackBuilder(supabase.from(fallbackTable));
}
