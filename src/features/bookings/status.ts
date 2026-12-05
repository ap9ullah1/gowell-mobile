export const STATUS_TONE = { upcoming: 'ok', visited: 'brand', cancelled: 'bad', missed: 'warm' } as const;
export const statusKey = (s: string) => `st${s[0].toUpperCase()}${s.slice(1)}`;
