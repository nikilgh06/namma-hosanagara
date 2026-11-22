export interface Taluk {
  id: string;
  name_en: string;
  name_kn: string;
  is_launched: boolean;
}

export interface Location {
  id: string;
  taluk_name_en: string;
  taluk_name_kn: string;
  hobli_name_en: string;
  hobli_name_kn: string;
  gram_panchayat_en: string;
  gram_panchayat_kn: string;
  village_name_en: string;
  village_name_kn: string;
  pincode: string;
}

export interface Category {
  id: string;
  slug: string;
  name_en: string;
  name_kn: string;
  icon_name: string;
  display_order: number;
  section_id: 'agri' | 'repair' | 'transport' | 'daily';
  section_kn: string;
  section_en: string;
  is_urgent?: boolean;
}

export type ProviderStatus = 'pending' | 'verified' | 'rejected';

// What is persisted. Location names are derived from base_location_id.
export interface ProviderRecord {
  id: string;
  name_en: string;
  name_kn: string;
  primary_phone: string;
  whatsapp_number?: string;
  category_id: string;
  base_location_id: string;
  status: ProviderStatus;
  is_available_today: boolean;
  // Counts app-originated contacts (call + WhatsApp taps).
  total_calls_count: number;
  thumbs_up_count: number;
  thumbs_down_count?: number;
  short_address_kn?: string;
  experience_years?: number;
  // Profile details the provider can edit from the dashboard.
  description_kn?: string;
  extra_category_ids?: string[];
  serves_entire_taluk?: boolean;
  service_village_ids?: string[];
  charges_note?: string;
  team_size?: number;
  // Where the provider works from, captured by phone GPS (optional).
  location?: GeoPoint;
  // Opt-in: customers may come to this place, so show a map/directions link.
  show_on_map?: boolean;
  // Busy through this date (YYYY-MM-DD, IST); available again the next day.
  busy_until?: string;
  consent_at?: string;
  verified_at?: string;
  created_at: string;
  updated_at?: string;
  // scrypt hash of the 4-digit login PIN (PIN login mode). Never sent to clients.
  pin_hash?: string;
  // Admin's review: when it happened and (for a rejection) why — shown to the provider.
  reviewed_at?: string;
  review_note?: string;
  // Archived instead of deleted: hidden everywhere public, restorable by admin.
  archived_at?: string;
  // Personal details erased on the person's request (DPDP); record kept for stats.
  erased_at?: string;
}

// What the UI receives: the record (minus secrets) plus resolved location names.
export interface ServiceProvider extends Omit<ProviderRecord, 'pin_hash'> {
  taluk_name_kn: string;
  taluk_name_en: string;
  village_name_kn: string;
  village_name_en: string;
}

export interface GeoPoint {
  lat: number;
  lng: number;
  accuracy_m?: number;
  captured_at: string;
}

// Provider as shown in public listings. Phone numbers are only included for
// logged-in users so anonymous visitors/bots can't scrape them. The raw location
// never leaves the server: listings get a distance, and a map link only if the
// provider opted in.
export type ListedProvider = Omit<ServiceProvider, 'primary_phone' | 'whatsapp_number' | 'consent_at' | 'location'> & {
  primary_phone?: string;
  whatsapp_number?: string;
  has_location?: boolean;
  distance_km?: number;
  map_url?: string;
};

export interface AppUser {
  id: string;
  name: string;
  phone: string;
  saved_provider_ids: string[];
  created_at: string;
  last_seen_at: string;
  erased_at?: string;
}

export type ContactChannel = 'call' | 'whatsapp';

export interface ContactEvent {
  provider_id: string;
  user_id?: string;
  channel: ContactChannel;
  at: string;
}

export type RatingVote = 'up' | 'down' | 'skip';

export interface Rating {
  user_id: string;
  provider_id: string;
  vote: RatingVote;
  at: string;
}

export type ReportReason = 'wrong_number' | 'not_reachable' | 'other';

export interface ProviderReport {
  id: string;
  provider_id: string;
  user_id: string;
  reason: ReportReason;
  resolved: boolean;
  at: string;
}

export interface AuditEntry {
  at: string;
  actor: string; // 'admin', 'provider:<id>', 'user:<id>', 'system'
  action: string;
  target?: string;
  detail?: string;
  ip?: string;
}
