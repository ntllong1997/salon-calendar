// Turns "make this look like that" into the small changes sent to the server.
// Sending only the fields that changed means two people editing different
// parts of the same booking don't undo each other.

const isSame = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const current = (data, { table, id }) => (table === 'salon' ? data.salon : data[table][id]);

function write(data, { table, id }, value) {
    if (table === 'salon') return { ...data, salon: value };
    const rows = { ...data[table] };
    if (value) rows[id] = value;
    else delete rows[id];
    return { ...data, [table]: rows };
}

/**
 * edits: [{ table, id, patch }]; a null patch deletes the row.
 * Returns the new data, the changes to send, and the edits that undo them.
 */
export function applyEdits(data, edits) {
    let next = data;
    const changes = [];
    const undo = [];
    for (const { table, id, patch } of edits) {
        const old = current(next, { table, id });
        if (patch === null) {
            const { id: _id, ...fields } = old ?? {};
            if (!old) continue;
            changes.push({ op: 'delete', table, id });
            undo.unshift({ table, id, patch: fields });
            next = write(next, { table, id }, null);
        } else if (!old) {
            changes.push({ op: 'add', table, id, values: patch });
            undo.unshift({ table, id, patch: null });
            next = write(next, { table, id }, { id, ...patch });
        } else {
            const keys = Object.keys(patch).filter((k) => !isSame(patch[k], old[k]));
            if (!keys.length) continue;
            const pick = (from) => Object.fromEntries(keys.map((k) => [k, from[k] ?? null]));
            changes.push({ op: 'edit', table, id, values: pick(patch) });
            undo.unshift({ table, id, patch: pick(old) });
            next = write(next, { table, id }, { ...old, ...patch });
        }
    }
    return { next, changes, undo };
}
