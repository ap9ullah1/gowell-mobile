/** Names and icons for a page's contact and social links (the same set as the website). The owner's label wins; otherwise the network's name. */
const NAMES: Record<string, { ar: string; en: string }> = {
  whatsapp: { ar: 'واتساب', en: 'WhatsApp' }, phone: { ar: 'اتصال', en: 'Call' }, email: { ar: 'البريد', en: 'Email' }, website: { ar: 'الموقع', en: 'Website' },
  facebook: { ar: 'فيسبوك', en: 'Facebook' }, instagram: { ar: 'إنستجرام', en: 'Instagram' }, tiktok: { ar: 'تيك توك', en: 'TikTok' }, youtube: { ar: 'يوتيوب', en: 'YouTube' },
  x: { ar: 'إكس', en: 'X' }, linkedin: { ar: 'لينكدإن', en: 'LinkedIn' }, snapchat: { ar: 'سناب شات', en: 'Snapchat' }, telegram: { ar: 'تيليجرام', en: 'Telegram' },
};
export const linkTitle = (l: { type: string; label: string }, lang: 'ar' | 'en') => l.label || NAMES[l.type]?.[lang] || l.type;
export const linkIcon = (type: string) => (type === 'phone' ? 'phone' : type === 'email' ? 'mail' : type === 'whatsapp' || type === 'telegram' ? 'chat' : 'globe');
