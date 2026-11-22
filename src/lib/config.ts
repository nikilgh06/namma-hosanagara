export const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://namma-hosanagara.app';

// 10-digit admin helpdesk number shown on the provider dashboard. Hidden if unset.
export const SUPPORT_WHATSAPP = process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP || '';

// How providers log in. Read by both the UI and the server.
//  'otp'   — SMS one-time code (once a gateway is bought)
//  'pin'   — phone + 4-digit PIN (no SMS cost)
//  'phone' — phone number only, NO check at all: local testing only. A
//            production build ignores it and falls back to 'pin'.
const requestedMode = process.env.NEXT_PUBLIC_PROVIDER_LOGIN_MODE;
export const PROVIDER_LOGIN_MODE: 'otp' | 'pin' | 'phone' =
  requestedMode === 'otp'
    ? 'otp'
    : requestedMode === 'phone' && process.env.NODE_ENV !== 'production'
      ? 'phone'
      : 'pin';

// APMC market rates are not launched yet; see src/features/apmc/README.md.
export const FEATURE_APMC = process.env.NEXT_PUBLIC_FEATURE_APMC === 'true';

// Non-sensitive cookie remembering the taluk last browsed (home-page shortcut).
export const LAST_TALUK_COOKIE = 'nh_last_taluk';
