import { ProviderRecord } from '../types';

// DEV-ONLY sample providers, loaded when .data/db.json doesn't exist and
// NODE_ENV !== 'production'. The phone numbers are made up and may belong to
// real people — never ship these to a public deployment.
// Login PIN for every sample provider in development (PIN login mode).
export const DEV_DEMO_PIN = '2580';

type Seed = Omit<ProviderRecord, 'created_at' | 'is_available_today' | 'whatsapp_number'> &
  Partial<Pick<ProviderRecord, 'is_available_today'>>;

const SEEDS: Seed[] = [
  { id: 'p-1', name_kn: 'ಮಂಜುನಾಥ್ ಗೌಡ (ಅಡಿಕೆ ಕೊನೆ ಕೀಳುವ ತಂಡ)', name_en: 'Manjunath Gowda (Climber Gang)', primary_phone: '9481234501', category_id: 'cat-1', base_location_id: 'loc-hn-1', status: 'verified', total_calls_count: 84, thumbs_up_count: 29, short_address_kn: 'ಗುಬ್ಬಿಗ, ಮಾರುತಿಪುರ ಪೋಸ್ಟ್' },
  { id: 'p-2', name_kn: 'ಸುರೇಶ್ ಆಚಾರ್ (ಪವರ್ ವೀಡರ್ & ಗ್ರಾಸ್ ಕಟ್ಟರ್)', name_en: 'Suresh Achar (Weeder Repair)', primary_phone: '9481234502', category_id: 'cat-2', base_location_id: 'loc-hn-2', status: 'verified', total_calls_count: 142, thumbs_up_count: 53, short_address_kn: 'ಮಾರುತಿಪುರ ಸರ್ಕಲ್ ಹತ್ತಿರ' },
  { id: 'p-3', name_kn: 'ಪ್ರಕಾಶ್ ಪ್ಲಂಬರ್ (ಸ್ಪ್ರಿಂಕ್ಲರ್ & ಪೈಪ್ ಲೈನ್)', name_en: 'Prakash Plumber', primary_phone: '9481234503', category_id: 'cat-3', base_location_id: 'loc-hn-1', status: 'verified', total_calls_count: 67, thumbs_up_count: 22, short_address_kn: 'ಗುಬ್ಬಿಗ ಶಾಲೆಯ ಹತ್ತಿರ' },
  { id: 'p-4', name_kn: 'ಗಣೇಶ್ ಬೋರ್ವೆಲ್ & ಸಬ್‌ಮರ್ಸಿಬಲ್ ಮೋಟಾರ್', name_en: 'Ganesh Borewell & Motor Services', primary_phone: '9481234504', category_id: 'cat-4', base_location_id: 'loc-hn-3', status: 'verified', total_calls_count: 210, thumbs_up_count: 88, short_address_kn: 'ಮೇನ್ ರೋಡ್, ಹೊಸನಗರ' },
  { id: 'p-5', name_kn: 'ರಮೇಶ್ ಎಲೆಕ್ಟ್ರಿಕಲ್ಸ್ (ಪಂಪ್ ಸೆಟ್ & ಸಿಂಗಲ್ ಫೇಸ್)', name_en: 'Ramesh Electricals', primary_phone: '9481234505', category_id: 'cat-5', base_location_id: 'loc-hn-2', status: 'verified', total_calls_count: 119, thumbs_up_count: 41, short_address_kn: 'ಮಾರುತಿಪುರ ಬಸ್ ನಿಲ್ದಾಣ' },
  { id: 'p-6', name_kn: 'ರಾಘವೇಂದ್ರ ಬೊಲೆರೋ ಪಿಕಪ್ (4x4 ಸರಕು ಸಾಗಣೆ)', name_en: 'Raghavendra 4x4 Bolero Pickup', primary_phone: '9481234506', category_id: 'cat-7', base_location_id: 'loc-hn-1', status: 'verified', total_calls_count: 76, thumbs_up_count: 31, short_address_kn: 'ಗುಬ್ಬಿಗ, ಮಾರುತಿಪುರ', is_available_today: false },
  { id: 'p-7', name_kn: 'ರಿಪ್ಪನ್‌ಪೇಟೆ ಶ್ರೀ ಸಾಯಿ ಎಲೆಕ್ಟ್ರಿಕಲ್ಸ್', name_en: 'Sri Sai Electricals Ripponpet', primary_phone: '9481234507', category_id: 'cat-5', base_location_id: 'loc-hn-7', status: 'verified', total_calls_count: 58, thumbs_up_count: 19, short_address_kn: 'ಬಸ್ ನಿಲ್ದಾಣ ರಸ್ತೆ, ರಿಪ್ಪನ್‌ಪೇಟೆ' },
  { id: 'p-sg-1', name_kn: 'ಸಾಗರ ಶ್ರೀ ಕೃಷಿ ಟೂಲ್ಸ್ & ಸರ್ವೀಸ್', name_en: 'Shree Agri Tools & Service', primary_phone: '9481234601', category_id: 'cat-2', base_location_id: 'loc-sg-1', status: 'verified', total_calls_count: 165, thumbs_up_count: 67, short_address_kn: 'ಬಿ.ಹೆಚ್. ರೋಡ್, ಸಾಗರ' },
  { id: 'p-sg-2', name_kn: 'ಆನಂದಪುರ ಬೋರ್ವೆಲ್ ಸರ್ವೀಸ್', name_en: 'Anandapura Borewell Service', primary_phone: '9481234602', category_id: 'cat-4', base_location_id: 'loc-sg-2', status: 'verified', total_calls_count: 92, thumbs_up_count: 38, short_address_kn: 'ಆನಂದಪುರ ಸರ್ಕಲ್' },
  { id: 'p-th-1', name_kn: 'ತೀರ್ಥಹಳ್ಳಿ ತುಂಗಾ ಪ್ಲಂಬಿಂಗ್ & ಪೈಪ್ ರಿಪೇರಿ', name_en: 'Tunga Plumbing & Pipe Works', primary_phone: '9481234701', category_id: 'cat-3', base_location_id: 'loc-th-1', status: 'verified', total_calls_count: 114, thumbs_up_count: 49, short_address_kn: 'ಕೊಪ್ಪ ರಸ್ತೆ, ತೀರ್ಥಹಳ್ಳಿ' },
  { id: 'p-pending-1', name_kn: 'ರಾಘವೇಂದ್ರ ಮೇಸ್ತ್ರಿ (ಕಟ್ಟಡ & ಸಿವಿಲ್ ಕೆಲಸಗಳು)', name_en: 'Raghavendra Mason & Construction', primary_phone: '9481234901', category_id: 'cat-14', base_location_id: 'loc-hn-1', status: 'pending', total_calls_count: 0, thumbs_up_count: 0, short_address_kn: 'ಗುಬ್ಬಿಗ, ಹೊಸನಗರ ತಾಲೂಕು', experience_years: 8 },
  { id: 'p-pending-2', name_kn: 'ಮಹೇಶ್ ಟ್ರ್ಯಾಕ್ಟರ್ ಬಾಡಿಗೆ (ಉಳುಮೆ & ಸಾಗಣೆ)', name_en: 'Mahesh Tractor Rental', primary_phone: '9481234902', category_id: 'cat-11', base_location_id: 'loc-sg-2', status: 'pending', total_calls_count: 0, thumbs_up_count: 0, short_address_kn: 'ಆನಂದಪುರ ಮುಖ್ಯ ರಸ್ತೆ', experience_years: 5 },
];

export function seedProviders(): ProviderRecord[] {
  const now = new Date().toISOString();
  return SEEDS.map((s) => ({
    ...s,
    whatsapp_number: s.primary_phone,
    is_available_today: s.is_available_today ?? true,
    created_at: now,
    verified_at: s.status === 'verified' ? now : undefined,
  }));
}
