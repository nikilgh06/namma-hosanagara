export const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://namma-hosanagara.app';

// 10-digit admin helpdesk number shown on the provider dashboard. Hidden if unset.
export const SUPPORT_WHATSAPP = process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP || '';

// APMC market rates are not launched yet; see src/features/apmc/README.md.
export const FEATURE_APMC = process.env.NEXT_PUBLIC_FEATURE_APMC === 'true';

// Non-sensitive cookie remembering the taluk last browsed (home-page shortcut).
export const LAST_TALUK_COOKIE = 'nh_last_taluk';
