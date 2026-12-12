/** @mentions while writing a comment on the phone: what is being typed after "@", inserting a picked name, and removing a picked name whole. Pure, so it can be checked without a screen. */
const MENTION = /(^|[^a-z0-9_.])(@[a-z0-9_.]{3,20})/gi;

/** The "@..." being typed just before the cursor, or null. */
export const mentionQuery = (text: string, cursor: number): string | null => {
  const m = /(^|\s)@([a-z0-9_.]{0,20})$/i.exec(text.slice(0, cursor));
  return m ? m[2]! : null;
};

/** Replace the "@..." before the cursor with the picked username and a space. */
export const insertMention = (text: string, cursor: number, handle: string): { text: string; cursor: number } => {
  const q = mentionQuery(text, cursor);
  if (q === null) return { text, cursor };
  const start = cursor - q.length - 1;
  return { text: `${text.slice(0, start)}@${handle} ${text.slice(cursor).replace(/^ /, '')}`, cursor: start + handle.length + 2 };
};

/** When one character was deleted inside a picked name, the whole name (and its space) goes. Otherwise the new text stands. */
export const wholeDelete = (before: string, after: string, picked: Set<string>): string => {
  if (after.length !== before.length - 1) return after;
  let at = 0;
  while (at < after.length && before[at] === after[at]) at++;
  /* deleting from a run of equal characters: the removed one is the last of the run */
  for (const m of before.matchAll(MENTION)) {
    const start = m.index! + m[1]!.length, stop = start + m[2]!.length, end = before[stop] === ' ' ? stop + 1 : stop;
    if (picked.has(m[2]!.slice(1).toLowerCase()) && at >= start && at < end) return before.slice(0, start) + before.slice(end);
  }
  return after;
};
