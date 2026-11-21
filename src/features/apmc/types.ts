export interface ApmcRate {
  id: string;
  market_name_en: string;
  market_name_kn: string;
  commodity_en: string;
  commodity_kn: string;
  variety_en: string;
  variety_kn: string;
  min_price: number;
  modal_price: number;
  max_price: number;
  rate_date: string; // YYYY-MM-DD
}

// Returns a Kannada error message, or null if the prices are consistent.
export function validateRatePrices(min: number, modal: number, max: number): string | null {
  if (![min, modal, max].every((n) => Number.isFinite(n) && n > 0)) {
    return 'ಎಲ್ಲಾ ದರಗಳು ಶೂನ್ಯಕ್ಕಿಂತ ಹೆಚ್ಚಿರಬೇಕು.';
  }
  if (!(min <= modal && modal <= max)) {
    return 'ಕನಿಷ್ಠ ≤ ಮಾದರಿ ≤ ಗರಿಷ್ಠ ಆಗಿರಬೇಕು.';
  }
  return null;
}
