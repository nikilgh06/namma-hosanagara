import { Category, Location, Taluk } from './types';

// Rollout: Hosanagara taluk (incl. Ripponpet hobli) first, then Sagar.
// Flip `is_launched` to open a taluk to the public listing; providers from
// any Shivamogga taluk can register ahead of launch.
export const TALUKS: Taluk[] = [
  { id: 'tq-1', name_en: 'Hosanagara', name_kn: 'ಹೊಸನಗರ', is_launched: true },
  { id: 'tq-2', name_en: 'Sagar', name_kn: 'ಸಾಗರ', is_launched: true },
  { id: 'tq-3', name_en: 'Thirthahalli', name_kn: 'ತೀರ್ಥಹಳ್ಳಿ', is_launched: false },
  { id: 'tq-4', name_en: 'Shivamogga', name_kn: 'ಶಿವಮೊಗ್ಗ', is_launched: false },
  { id: 'tq-5', name_en: 'Bhadravathi', name_kn: 'ಭದ್ರಾವತಿ', is_launched: false },
  { id: 'tq-6', name_en: 'Shikaripura', name_kn: 'ಶಿಕಾರಿಪುರ', is_launched: false },
  { id: 'tq-7', name_en: 'Soraba', name_kn: 'ಸೊರಬ', is_launched: false },
];

export const LAUNCHED_TALUKS = TALUKS.filter((t) => t.is_launched);

// Approximate centre (the taluk town) of each taluk, used only in the browser by
// "Near me" to pick the closest taluk. APPROXIMATE — verify before relying on
// anything finer than taluk level; villages have no coordinates yet.
export const TALUK_CENTRES: Record<string, { lat: number; lng: number }> = {
  Hosanagara: { lat: 13.914, lng: 75.067 },
  Sagar: { lat: 14.167, lng: 75.033 },
  Thirthahalli: { lat: 13.688, lng: 75.244 },
  Shivamogga: { lat: 13.93, lng: 75.568 },
  Bhadravathi: { lat: 13.84, lng: 75.703 },
  Shikaripura: { lat: 14.27, lng: 75.35 },
  Soraba: { lat: 14.382, lng: 75.096 },
};
export const DEFAULT_TALUK_KN = 'ಹೊಸನಗರ';

export const LOCATIONS: Location[] = [
  // 1. HOSANAGARA TALUK (ಹೊಸನಗರ ತಾಲೂಕು)
  {
    id: 'loc-hn-1',
    taluk_name_en: 'Hosanagara',
    taluk_name_kn: 'ಹೊಸನಗರ',
    hobli_name_en: 'Nagar',
    hobli_name_kn: 'ನಗರ',
    gram_panchayat_en: 'Maruthipura',
    gram_panchayat_kn: 'ಮಾರುತಿಪುರ',
    village_name_en: 'Gubbiga',
    village_name_kn: 'ಗುಬ್ಬಿಗ',
    pincode: '577418',
  },
  {
    id: 'loc-hn-2',
    taluk_name_en: 'Hosanagara',
    taluk_name_kn: 'ಹೊಸನಗರ',
    hobli_name_en: 'Nagar',
    hobli_name_kn: 'ನಗರ',
    gram_panchayat_en: 'Maruthipura',
    gram_panchayat_kn: 'ಮಾರುತಿಪುರ',
    village_name_en: 'Maruthipura',
    village_name_kn: 'ಮಾರುತಿಪುರ',
    pincode: '577418',
  },
  {
    id: 'loc-hn-3',
    taluk_name_en: 'Hosanagara',
    taluk_name_kn: 'ಹೊಸನಗರ',
    hobli_name_en: 'Kasaba',
    hobli_name_kn: 'ಕಸಬಾ',
    gram_panchayat_en: 'Hosanagara Town',
    gram_panchayat_kn: 'ಹೊಸನಗರ ಪಟ್ಟಣ',
    village_name_en: 'Hosanagara Town',
    village_name_kn: 'ಹೊಸನಗರ ಪಟ್ಟಣ',
    pincode: '577418',
  },
  {
    id: 'loc-hn-4',
    taluk_name_en: 'Hosanagara',
    taluk_name_kn: 'ಹೊಸನಗರ',
    hobli_name_en: 'Humcha',
    hobli_name_kn: 'ಹುಂಚ',
    gram_panchayat_en: 'Humcha',
    gram_panchayat_kn: 'ಹುಂಚ',
    village_name_en: 'Humcha',
    village_name_kn: 'ಹುಂಚ',
    pincode: '577436',
  },
  {
    id: 'loc-hn-5',
    taluk_name_en: 'Hosanagara',
    taluk_name_kn: 'ಹೊಸನಗರ',
    hobli_name_en: 'Nagar',
    hobli_name_kn: 'ನಗರ',
    gram_panchayat_en: 'Nagar',
    gram_panchayat_kn: 'ನಗರ',
    village_name_en: 'Nagar (Bidanur)',
    village_name_kn: 'ನಗರ (ಬಿದನೂರು)',
    pincode: '577425',
  },
  {
    id: 'loc-hn-6',
    taluk_name_en: 'Hosanagara',
    taluk_name_kn: 'ಹೊಸನಗರ',
    hobli_name_en: 'Kerehalli',
    hobli_name_kn: 'ಕೆರೆಹಳ್ಳಿ',
    gram_panchayat_en: 'Kerehalli',
    gram_panchayat_kn: 'ಕೆರೆಹಳ್ಳಿ',
    village_name_en: 'Kerehalli',
    village_name_kn: 'ಕೆರೆಹಳ್ಳಿ',
    pincode: '577427',
  },
  {
    id: 'loc-hn-7',
    taluk_name_en: 'Hosanagara',
    taluk_name_kn: 'ಹೊಸನಗರ',
    hobli_name_en: 'Ripponpet',
    hobli_name_kn: 'ರಿಪ್ಪನ್‌ಪೇಟೆ',
    gram_panchayat_en: 'Ripponpet',
    gram_panchayat_kn: 'ರಿಪ್ಪನ್‌ಪೇಟೆ',
    village_name_en: 'Ripponpet',
    village_name_kn: 'ರಿಪ್ಪನ್‌ಪೇಟೆ',
    pincode: '577426',
  },

  // 2. SAGAR TALUK (ಸಾಗರ ತಾಲೂಕು)
  {
    id: 'loc-sg-1',
    taluk_name_en: 'Sagar',
    taluk_name_kn: 'ಸಾಗರ',
    hobli_name_en: 'Kasaba',
    hobli_name_kn: 'ಕಸಬಾ',
    gram_panchayat_en: 'Sagar Town',
    gram_panchayat_kn: 'ಸಾಗರ ನಗರ',
    village_name_en: 'Sagar Town',
    village_name_kn: 'ಸಾಗರ ನಗರ',
    pincode: '577401',
  },
  {
    id: 'loc-sg-2',
    taluk_name_en: 'Sagar',
    taluk_name_kn: 'ಸಾಗರ',
    hobli_name_en: 'Anandapura',
    hobli_name_kn: 'ಆನಂದಪುರ',
    gram_panchayat_en: 'Anandapura',
    gram_panchayat_kn: 'ಆನಂದಪುರ',
    village_name_en: 'Anandapura',
    village_name_kn: 'ಆನಂದಪುರ',
    pincode: '577412',
  },
  {
    id: 'loc-sg-3',
    taluk_name_en: 'Sagar',
    taluk_name_kn: 'ಸಾಗರ',
    hobli_name_en: 'Kargal',
    hobli_name_kn: 'ಕಾರ್ಗಲ್',
    gram_panchayat_en: 'Jog Falls',
    gram_panchayat_kn: 'ಜೋಗ್ ಫಾಲ್ಸ್',
    village_name_en: 'Jog Falls',
    village_name_kn: 'ಜೋಗ್ ಫಾಲ್ಸ್',
    pincode: '577435',
  },
  {
    id: 'loc-sg-4',
    taluk_name_en: 'Sagar',
    taluk_name_kn: 'ಸಾಗರ',
    hobli_name_en: 'Avinahalli',
    hobli_name_kn: 'ಅವಿನಹಳ್ಳಿ',
    gram_panchayat_en: 'Avinahalli',
    gram_panchayat_kn: 'ಅವಿನಹಳ್ಳಿ',
    village_name_en: 'Avinahalli',
    village_name_kn: 'ಅವಿನಹಳ್ಳಿ',
    pincode: '577453',
  },

  // 3. THIRTHAHALLI TALUK (ತೀರ್ಥಹಳ್ಳಿ ತಾಲೂಕು)
  {
    id: 'loc-th-1',
    taluk_name_en: 'Thirthahalli',
    taluk_name_kn: 'ತೀರ್ಥಹಳ್ಳಿ',
    hobli_name_en: 'Kasaba',
    hobli_name_kn: 'ಕಸಬಾ',
    gram_panchayat_en: 'Thirthahalli Town',
    gram_panchayat_kn: 'ತೀರ್ಥಹಳ್ಳಿ ಪಟ್ಟಣ',
    village_name_en: 'Thirthahalli Town',
    village_name_kn: 'ತೀರ್ಥಹಳ್ಳಿ ಪಟ್ಟಣ',
    pincode: '577432',
  },
  {
    id: 'loc-th-2',
    taluk_name_en: 'Thirthahalli',
    taluk_name_kn: 'ತೀರ್ಥಹಳ್ಳಿ',
    hobli_name_en: 'Agumbe',
    hobli_name_kn: 'ಆಗುಂಬೆ',
    gram_panchayat_en: 'Agumbe',
    gram_panchayat_kn: 'ಆಗುಂಬೆ',
    village_name_en: 'Agumbe',
    village_name_kn: 'ಆಗುಂಬೆ',
    pincode: '577411',
  },
  {
    id: 'loc-th-3',
    taluk_name_en: 'Thirthahalli',
    taluk_name_kn: 'ತೀರ್ಥಹಳ್ಳಿ',
    hobli_name_en: 'Konandur',
    hobli_name_kn: 'ಕೊಣಂದೂರು',
    gram_panchayat_en: 'Konandur',
    gram_panchayat_kn: 'ಕೊಣಂದೂರು',
    village_name_en: 'Konandur',
    village_name_kn: 'ಕೊಣಂದೂರು',
    pincode: '577422',
  },
  {
    id: 'loc-th-4',
    taluk_name_en: 'Thirthahalli',
    taluk_name_kn: 'ತೀರ್ಥಹಳ್ಳಿ',
    hobli_name_en: 'Mandagadde',
    hobli_name_kn: 'ಮಂಡಗದ್ದೆ',
    gram_panchayat_en: 'Mandagadde',
    gram_panchayat_kn: 'ಮಂಡಗದ್ದೆ',
    village_name_en: 'Mandagadde',
    village_name_kn: 'ಮಂಡಗದ್ದೆ',
    pincode: '577220',
  },

  // 4. SHIVAMOGGA TALUK (ಶಿವಮೊಗ್ಗ ತಾಲೂಕು)
  {
    id: 'loc-smg-1',
    taluk_name_en: 'Shivamogga',
    taluk_name_kn: 'ಶಿವಮೊಗ್ಗ',
    hobli_name_en: 'Kasaba',
    hobli_name_kn: 'ಕಸಬಾ',
    gram_panchayat_en: 'Shivamogga City',
    gram_panchayat_kn: 'ಶಿವಮೊಗ್ಗ ನಗರ',
    village_name_en: 'Shivamogga City',
    village_name_kn: 'ಶಿವಮೊಗ್ಗ ನಗರ',
    pincode: '577201',
  },
  {
    id: 'loc-smg-2',
    taluk_name_en: 'Shivamogga',
    taluk_name_kn: 'ಶಿವಮೊಗ್ಗ',
    hobli_name_en: 'Holalur',
    hobli_name_kn: 'ಹೊಳಲೂರು',
    gram_panchayat_en: 'Holalur',
    gram_panchayat_kn: 'ಹೊಳಲೂರು',
    village_name_en: 'Holalur',
    village_name_kn: 'ಹೊಳಲೂರು',
    pincode: '577216',
  },
  {
    id: 'loc-smg-3',
    taluk_name_en: 'Shivamogga',
    taluk_name_kn: 'ಶಿವಮೊಗ್ಗ',
    hobli_name_en: 'Kumsi',
    hobli_name_kn: 'ಕುಂಸಿ',
    gram_panchayat_en: 'Kumsi',
    gram_panchayat_kn: 'ಕುಂಸಿ',
    village_name_en: 'Kumsi',
    village_name_kn: 'ಕುಂಸಿ',
    pincode: '577429',
  },

  // 5. BHADRAVATHI TALUK (ಭದ್ರಾವತಿ ತಾಲೂಕು)
  {
    id: 'loc-bdv-1',
    taluk_name_en: 'Bhadravathi',
    taluk_name_kn: 'ಭದ್ರಾವತಿ',
    hobli_name_en: 'Kasaba',
    hobli_name_kn: 'ಕಸಬಾ',
    gram_panchayat_en: 'Bhadravathi Town',
    gram_panchayat_kn: 'ಭದ್ರಾವತಿ ನಗರ',
    village_name_en: 'Bhadravathi Town',
    village_name_kn: 'ಭದ್ರಾವತಿ ನಗರ',
    pincode: '577301',
  },
  {
    id: 'loc-bdv-2',
    taluk_name_en: 'Bhadravathi',
    taluk_name_kn: 'ಭದ್ರಾವತಿ',
    hobli_name_en: 'Holehonnur',
    hobli_name_kn: 'ಹೊಳೆಹೊನ್ನೂರು',
    gram_panchayat_en: 'Holehonnur',
    gram_panchayat_kn: 'ಹೊಳೆಹೊನ್ನೂರು',
    village_name_en: 'Holehonnur',
    village_name_kn: 'ಹೊಳೆಹೊನ್ನೂರು',
    pincode: '577227',
  },

  // 6. SHIKARIPURA TALUK (ಶಿಕಾರಿಪುರ ತಾಲೂಕು)
  {
    id: 'loc-skp-1',
    taluk_name_en: 'Shikaripura',
    taluk_name_kn: 'ಶಿಕಾರಿಪುರ',
    hobli_name_en: 'Kasaba',
    hobli_name_kn: 'ಕಸಬಾ',
    gram_panchayat_en: 'Shikaripura Town',
    gram_panchayat_kn: 'ಶಿಕಾರಿಪುರ ಪಟ್ಟಣ',
    village_name_en: 'Shikaripura Town',
    village_name_kn: 'ಶಿಕಾರಿಪುರ ಪಟ್ಟಣ',
    pincode: '577427',
  },
  {
    id: 'loc-skp-2',
    taluk_name_en: 'Shikaripura',
    taluk_name_kn: 'ಶಿಕಾರಿಪುರ',
    hobli_name_en: 'Shiralkoppa',
    hobli_name_kn: 'ಶಿರಾಳಕೊಪ್ಪ',
    gram_panchayat_en: 'Shiralkoppa',
    gram_panchayat_kn: 'ಶಿರಾಳಕೊಪ್ಪ',
    village_name_en: 'Shiralkoppa',
    village_name_kn: 'ಶಿರಾಳಕೊಪ್ಪ',
    pincode: '577428',
  },

  // 7. SORABA TALUK (ಸೊರಬ ತಾಲೂಕು)
  {
    id: 'loc-srb-1',
    taluk_name_en: 'Soraba',
    taluk_name_kn: 'ಸೊರಬ',
    hobli_name_en: 'Kasaba',
    hobli_name_kn: 'ಕಸಬಾ',
    gram_panchayat_en: 'Soraba Town',
    gram_panchayat_kn: 'ಸೊರಬ ಪಟ್ಟಣ',
    village_name_en: 'Soraba Town',
    village_name_kn: 'ಸೊರಬ ಪಟ್ಟಣ',
    pincode: '577429',
  },
  {
    id: 'loc-srb-2',
    taluk_name_en: 'Soraba',
    taluk_name_kn: 'ಸೊರಬ',
    hobli_name_en: 'Anavatti',
    hobli_name_kn: 'ಆನವಟ್ಟಿ',
    gram_panchayat_en: 'Anavatti',
    gram_panchayat_kn: 'ಆನವಟ್ಟಿ',
    village_name_en: 'Anavatti',
    village_name_kn: 'ಆನವಟ್ಟಿ',
    pincode: '577413',
  },
];

export const CATEGORIES: Category[] = [
  // SECTION 1: ಕೃಷಿ & ತೋಟಗಾರಿಕೆ (Agriculture & Plantation)
  {
    id: 'cat-1',
    slug: 'adike-harvest',
    name_en: 'Arecanut Climbers',
    name_kn: 'ಅಡಿಕೆ ಕೊನೆ ಕೀಳುವವರು',
    icon_name: 'TreePine',
    section_id: 'agri',
    section_kn: 'ಕೃಷಿ & ತೋಟಗಾರಿಕೆ',
    section_en: 'Agriculture & Plantation',
    display_order: 1,
  },
  {
    id: 'cat-6',
    slug: 'spray-workers',
    name_en: 'Bordeaux Spraying Gang',
    name_kn: 'ಮೈಲುತುತ್ತು ಸಿಂಪರಣೆ',
    icon_name: 'ShieldAlert',
    section_id: 'agri',
    section_kn: 'ಕೃಷಿ & ತೋಟಗಾರಿಕೆ',
    section_en: 'Agriculture & Plantation',
    display_order: 2,
  },
  {
    id: 'cat-2',
    slug: 'agri-mechanic',
    name_en: 'Weeder & Agri Repair',
    name_kn: 'ಕೃಷಿ ಉಪಕರಣ & ವೀಡರ್',
    icon_name: 'Wrench',
    section_id: 'agri',
    section_kn: 'ಕೃಷಿ & ತೋಟಗಾರಿಕೆ',
    section_en: 'Agriculture & Plantation',
    display_order: 3,
  },
  {
    id: 'cat-11',
    slug: 'tractor-tiller',
    name_en: 'Tractor & Tiller Rental',
    name_kn: 'ಟ್ರ್ಯಾಕ್ಟರ್ & ಟಿಲ್ಲರ್ ಬಾಡಿಗೆ',
    icon_name: 'Tractor',
    section_id: 'agri',
    section_kn: 'ಕೃಷಿ & ತೋಟಗಾರಿಕೆ',
    section_en: 'Agriculture & Plantation',
    display_order: 4,
  },
  {
    id: 'cat-12',
    slug: 'paddy-jcb',
    name_en: 'Paddy Harvester & JCB',
    name_kn: 'ಭತ್ತದ ಕೊಯ್ಲು ಯಂತ್ರ & JCB',
    icon_name: 'Cog',
    section_id: 'agri',
    section_kn: 'ಕೃಷಿ & ತೋಟಗಾರಿಕೆ',
    section_en: 'Agriculture & Plantation',
    display_order: 5,
  },
  {
    id: 'cat-13',
    slug: 'fertilizer-store',
    name_en: 'Fertilizer & Agri Store',
    name_kn: 'ರಸಗೊಬ್ಬರ & ಕೃಷಿ ಔಷಧ',
    icon_name: 'Sprout',
    section_id: 'agri',
    section_kn: 'ಕೃಷಿ & ತೋಟಗಾರಿಕೆ',
    section_en: 'Agriculture & Plantation',
    display_order: 6,
  },

  // SECTION 2: ಮನೆ & ತುರ್ತು ರಿಪೇರಿ (Home & Emergency Repair)
  {
    id: 'cat-3',
    slug: 'pipe-irrigation',
    name_en: 'Plumber & Pipe Repair',
    name_kn: 'ಪೈಪ್ & ಸ್ಪ್ರಿಂಕ್ಲರ್ ರಿಪೇರಿ',
    icon_name: 'Droplets',
    section_id: 'repair',
    section_kn: 'ಮನೆ & ತುರ್ತು ರಿಪೇರಿ',
    section_en: 'Home & Emergency Repair',
    display_order: 7,
  },
  {
    id: 'cat-4',
    slug: 'borewell-service',
    name_en: 'Borewell & Motor',
    name_kn: 'ಕೊಳವೆ ಬಾವಿ & ಮೋಟಾರ್',
    icon_name: 'Activity',
    section_id: 'repair',
    section_kn: 'ಮನೆ & ತುರ್ತು ರಿಪೇರಿ',
    section_en: 'Home & Emergency Repair',
    display_order: 8,
  },
  {
    id: 'cat-5',
    slug: 'electrician',
    name_en: 'Electrician (Pump/Home)',
    name_kn: 'ಎಲೆಕ್ಟ್ರಿಷಿಯನ್',
    icon_name: 'Zap',
    section_id: 'repair',
    section_kn: 'ಮನೆ & ತುರ್ತು ರಿಪೇರಿ',
    section_en: 'Home & Emergency Repair',
    display_order: 9,
  },
  {
    id: 'cat-14',
    slug: 'construction-mason',
    name_en: 'Mason, Carpenter & Paint',
    name_kn: 'ಮೇಸ್ತ್ರಿ, ಬಡಗಿ & ಪೇಂಟರ್',
    icon_name: 'Hammer',
    section_id: 'repair',
    section_kn: 'ಮನೆ & ತುರ್ತು ರಿಪೇರಿ',
    section_en: 'Home & Emergency Repair',
    display_order: 10,
  },
  {
    id: 'cat-10',
    slug: 'snake-rescue',
    name_en: 'Snake Rescuer (Emergency)',
    name_kn: 'ಹಾವು ಹಿಡಿಯುವವರು (ಉರಗ ರಕ್ಷಕ)',
    icon_name: 'AlertTriangle',
    section_id: 'repair',
    section_kn: 'ಮನೆ & ತುರ್ತು ರಿಪೇರಿ',
    section_en: 'Home & Emergency Repair',
    display_order: 11,
    is_urgent: true,
  },
  {
    id: 'cat-15',
    slug: 'ambulance-med',
    name_en: 'Ambulance & 24x7 Medical',
    name_kn: 'ಅಂಬುಲೆನ್ಸ್ & ತುರ್ತು ಮೆಡಿಕಲ್',
    icon_name: 'Siren',
    section_id: 'repair',
    section_kn: 'ಮನೆ & ತುರ್ತು ರಿಪೇರಿ',
    section_en: 'Home & Emergency Repair',
    display_order: 12,
    is_urgent: true,
  },

  // SECTION 3: ವಾಹನ & ಸಾರಿಗೆ (Vehicles & Transport)
  {
    id: 'cat-7',
    slug: 'transport-pickup',
    name_en: 'Pickup & 4x4 Transport',
    name_kn: 'ಪಿಕಪ್ & ಸರಕು ಸಾಗಣೆ',
    icon_name: 'Truck',
    section_id: 'transport',
    section_kn: 'ವಾಹನ & ಸಾರಿಗೆ',
    section_en: 'Vehicles & Transport',
    display_order: 13,
  },
  {
    id: 'cat-16',
    slug: 'auto-taxi',
    name_en: 'Auto & Taxi Drivers',
    name_kn: 'ಆಟೋ & ಟ್ಯಾಕ್ಸಿ ವಾಹನಗಳು',
    icon_name: 'Car',
    section_id: 'transport',
    section_kn: 'ವಾಹನ & ಸಾರಿಗೆ',
    section_en: 'Vehicles & Transport',
    display_order: 14,
  },

  // SECTION 4: ದಿನಸಿ & ಪಶು ಸಂಗೋಪನೆ (Daily Needs & Livestock)
  {
    id: 'cat-8',
    slug: 'grocery-kirana',
    name_en: 'Grocery Store',
    name_kn: 'ದಿನಸಿ & ಜನರಲ್ ಸ್ಟೋರ್',
    icon_name: 'ShoppingBag',
    section_id: 'daily',
    section_kn: 'ದಿನಸಿ & ಸೇವೆಗಳು',
    section_en: 'Daily Needs & Services',
    display_order: 15,
  },
  {
    id: 'cat-9',
    slug: 'veterinary',
    name_en: 'Veterinary (Pashu Vaidya)',
    name_kn: 'ಪಶು ವೈದ್ಯರು & ಆರೈಕೆ',
    icon_name: 'HeartPulse',
    section_id: 'daily',
    section_kn: 'ದಿನಸಿ & ಸೇವೆಗಳು',
    section_en: 'Daily Needs & Services',
    display_order: 16,
  },
];

// Extra search terms (spoken/typed variants, English, transliterations) so
// "ಬೋರ್" or "motor" finds borewell providers even if their name lacks it.
export const CATEGORY_KEYWORDS: Record<string, string[]> = {
  'adike-harvest': ['ಅಡಿಕೆ', 'ಕೊನೆ', 'ಮರ ಹತ್ತುವ', 'adike', 'areca', 'climber', 'harvest'],
  'spray-workers': ['ಮೈಲುತುತ್ತು', 'ಔಷಧಿ ಸಿಂಪರಣೆ', 'ಸ್ಪ್ರೇ', 'bordeaux', 'spray', 'kole roga'],
  'agri-mechanic': ['ವೀಡರ್', 'ಮೆಕ್ಯಾನಿಕ್', 'ಗ್ರಾಸ್ ಕಟ್ಟರ್', 'weeder', 'mechanic', 'grass cutter'],
  'tractor-tiller': ['ಟ್ರ್ಯಾಕ್ಟರ್', 'ಟಿಲ್ಲರ್', 'ಉಳುಮೆ', 'tractor', 'tiller', 'ploughing'],
  'paddy-jcb': ['ಭತ್ತ', 'ಕೊಯ್ಲು', 'ಜೆಸಿಬಿ', 'harvester', 'jcb', 'hitachi'],
  'fertilizer-store': ['ಗೊಬ್ಬರ', 'ರಸಗೊಬ್ಬರ', 'ಔಷಧ', 'fertilizer', 'pesticide'],
  'pipe-irrigation': ['ಪೈಪ್', 'ಪ್ಲಂಬರ್', 'ಸ್ಪ್ರಿಂಕ್ಲರ್', 'plumber', 'pipe', 'sprinkler', 'drip'],
  'borewell-service': ['ಬೋರ್ವೆಲ್', 'ಬೋರ್', 'ಕೊಳವೆ ಬಾವಿ', 'ಮೋಟಾರ್', 'ಪಂಪ್', 'borewell', 'motor', 'pump', 'submersible'],
  electrician: ['ಎಲೆಕ್ಟ್ರಿಷಿಯನ್', 'ಕರೆಂಟ್', 'ವಿದ್ಯುತ್', 'ವೈರಿಂಗ್', 'electrician', 'wiring', 'current'],
  'construction-mason': ['ಮೇಸ್ತ್ರಿ', 'ಬಡಗಿ', 'ಪೇಂಟರ್', 'ಗಾರೆ', 'mason', 'carpenter', 'painter'],
  'snake-rescue': ['ಹಾವು', 'ಉರಗ', 'snake', 'cobra'],
  'ambulance-med': ['ಅಂಬುಲೆನ್ಸ್', 'ಆಸ್ಪತ್ರೆ', 'ಮೆಡಿಕಲ್', 'ambulance', 'hospital', 'medical'],
  'transport-pickup': ['ಪಿಕಪ್', 'ಬೊಲೆರೋ', 'ಗೂಡ್ಸ್', 'ಸಾಗಣೆ', 'pickup', 'bolero', 'goods', 'transport'],
  'auto-taxi': ['ಆಟೋ', 'ಟ್ಯಾಕ್ಸಿ', 'ಕಾರು', 'auto', 'taxi', 'car'],
  'grocery-kirana': ['ದಿನಸಿ', 'ಕಿರಾಣಿ', 'ಅಂಗಡಿ', 'grocery', 'kirana', 'shop'],
  veterinary: ['ಪಶು', 'ದನ', 'ಹಸು', 'ವೈದ್ಯ', 'vet', 'veterinary', 'cow', 'cattle'],
};

export function getLocation(id: string): Location | undefined {
  return LOCATIONS.find((l) => l.id === id);
}

export function getCategory(id: string): Category | undefined {
  return CATEGORIES.find((c) => c.id === id);
}

export function talukSlug(t: Pick<Taluk, 'name_en'>): string {
  return t.name_en.toLowerCase();
}

export function getTalukBySlug(slug: string): Taluk | undefined {
  return TALUKS.find((t) => talukSlug(t) === slug);
}

export function getCategoryBySlug(slug: string): Category | undefined {
  return CATEGORIES.find((c) => c.slug === slug);
}

export const SECTIONS: { id: Category['section_id']; name_kn: string; name_en: string; emoji: string }[] = [
  { id: 'agri', name_kn: 'ಕೃಷಿ & ತೋಟಗಾರಿಕೆ', name_en: 'Agriculture & Plantation', emoji: '🌾' },
  { id: 'repair', name_kn: 'ಮನೆ & ರಿಪೇರಿ', name_en: 'Home & Repair', emoji: '🔧' },
  { id: 'transport', name_kn: 'ವಾಹನ & ಸಾರಿಗೆ', name_en: 'Vehicles & Transport', emoji: '🚚' },
  { id: 'daily', name_kn: 'ದಿನಸಿ & ಸೇವೆಗಳು', name_en: 'Daily Needs & Services', emoji: '🛒' },
];

export function isLaunchedTaluk(talukNameEn: string): boolean {
  return LAUNCHED_TALUKS.some((t) => t.name_en === talukNameEn);
}
