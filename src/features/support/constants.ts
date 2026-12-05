/** Topics the server accepts (backend support.service.ts). */
export const TOPICS = ['payment', 'booking', 'gym', 'account', 'other'];
export const FAQ = ['faqCancel', 'faqLate', 'faqDeclined', 'faqClosed', 'faqCode'];
export const tone = (status: string) => (status === 'resolved' ? 'ok' : status === 'pending' ? 'info' : 'warm');
