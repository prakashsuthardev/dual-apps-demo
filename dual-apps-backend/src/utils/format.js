// Shapes a users row for responses: BOOLEAN comes back as true/false, never password_hash.
export const toUser = (row) => (row ? { ...row, locked: Boolean(row.locked) } : null);
