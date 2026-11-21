'use client';

import { useEffect } from 'react';
import { LAST_TALUK_COOKIE } from '@/lib/config';

// Remembers the taluk the user last browsed so the home page can offer a shortcut.
export default function RememberTaluk({ slug }: { slug: string }) {
  useEffect(() => {
    document.cookie = `${LAST_TALUK_COOKIE}=${encodeURIComponent(slug)}; path=/; max-age=${365 * 24 * 60 * 60}; SameSite=Lax`;
  }, [slug]);
  return null;
}
