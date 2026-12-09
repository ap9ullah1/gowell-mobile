/** Types for the synced validate.js (the same checks the server runs). */
export function normPhone(x: unknown): string;
export function intlPhone(x: unknown): string;
export function phoneFor(country: string, x: unknown): string;
export function validEmail(e: unknown): boolean;
export function validBirthday(v: unknown): boolean;
export function inEgypt(la: number, ln: number): boolean;
export function validPassword(p: unknown): boolean;
export function isAdult(v: unknown, today: string): boolean;
