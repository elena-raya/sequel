// The SQL tab lets visitors edit queries. The database is in their own browser and holds invented data,
// but it is still read-only by rule: one SELECT or WITH statement, nothing that writes or attaches.
const forbidden = /\b(insert|update|delete|drop|alter|create|replace|attach|detach|pragma|vacuum|reindex|begin|commit|rollback)\b/i;

export function checkReadOnly(sql: string): { ok: true } | { ok: false; message: string } {
  const text = sql.replace(/--[^\n]*/g, " ").replace(/\/\*[\s\S]*?\*\//g, " ").trim();
  if (!text) return { ok: false, message: "Write a query first." };
  const body = text.replace(/;\s*$/, "");
  if (body.includes(";")) return { ok: false, message: "One statement at a time." };
  if (!/^(select|with)\b/i.test(body)) return { ok: false, message: "Only SELECT queries run here." };
  // Strip quoted text so a word inside a string such as 'update' does not trip the check.
  const withoutStrings = body.replace(/'([^']|'')*'/g, "''");
  if (forbidden.test(withoutStrings)) return { ok: false, message: "This tab is read-only." };
  return { ok: true };
}
