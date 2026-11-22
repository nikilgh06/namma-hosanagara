'use client';

import { CATEGORIES, LOCATIONS, getLocation } from '@/lib/catalog';
import { pick } from '@/lib/i18n';
import { useT } from './LanguageProvider';
import LocationCapture, { CapturedPoint } from './LocationCapture';

export interface ProfileValue {
  description_kn: string;
  extra_category_ids: string[];
  serves_entire_taluk: boolean;
  service_village_ids: string[];
  charges_note: string;
  team_size: string;
  location: CapturedPoint | null;
  show_on_map: boolean;
}

export const EMPTY_PROFILE: ProfileValue = {
  description_kn: '',
  extra_category_ids: [],
  serves_entire_taluk: false,
  service_village_ids: [],
  charges_note: '',
  team_size: '',
  location: null,
  show_on_map: false,
};

// Gangs and crews: customers want to know how many people come.
const TEAM_CATEGORIES = ['adike-harvest', 'spray-workers', 'construction-mason', 'paddy-jcb'];
const MAX_EXTRA = 2;

interface ProfileFieldsProps {
  value: ProfileValue;
  onChange: (v: ProfileValue) => void;
  categoryId: string;
  baseLocationId: string;
}

// Optional profile details, shared by registration and the dashboard editor.
export default function ProfileFields({ value, onChange, categoryId, baseLocationId }: ProfileFieldsProps) {
  const { lang, t } = useT();
  const set = (patch: Partial<ProfileValue>) => onChange({ ...value, ...patch });
  const base = getLocation(baseLocationId);
  const nearby = LOCATIONS.filter((l) => l.taluk_name_en === base?.taluk_name_en && l.id !== baseLocationId);
  const category = CATEGORIES.find((c) => c.id === categoryId);
  const extras = value.extra_category_ids.filter((id) => id !== categoryId);

  const toggle = (list: string[], id: string, max?: number) =>
    list.includes(id) ? list.filter((x) => x !== id) : max !== undefined && list.length >= max ? list : [...list, id];

  const chip = (selected: boolean) =>
    `text-xs px-3 py-1.5 rounded-full font-semibold border transition ${
      selected ? 'bg-malnad-700 text-white border-malnad-700' : 'bg-white text-slate-700 border-slate-300'
    }`;
  const label = 'block text-xs font-bold text-slate-700 mb-1';
  const input = 'w-full py-2.5 px-3 rounded-xl border border-slate-300 text-sm font-medium focus:outline-none focus:border-malnad-700';

  return (
    <div className="space-y-3.5">
      <div>
        <label htmlFor="pf-desc" className={label}>{t('pf.description')}</label>
        <textarea
          id="pf-desc"
          rows={3}
          maxLength={300}
          value={value.description_kn}
          onChange={(e) => set({ description_kn: e.target.value })}
          placeholder={t('pf.descriptionPlaceholder')}
          className={input}
        />
        <p className="text-[11px] text-slate-400 text-right">{value.description_kn.length}/300</p>
      </div>

      <div>
        <p className={label}>{t('pf.extraCategories', { n: MAX_EXTRA })}</p>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.filter((c) => c.id !== categoryId).map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={extras.includes(c.id)}
              onClick={() => set({ extra_category_ids: toggle(extras, c.id, MAX_EXTRA) })}
              className={chip(extras.includes(c.id))}
            >
              {pick(lang, c, 'name')}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className={label}>{t('pf.serviceArea')}</p>
        <label className="flex items-center gap-2 text-sm text-slate-800 mb-2">
          <input
            type="checkbox"
            checked={value.serves_entire_taluk}
            onChange={(e) => set({ serves_entire_taluk: e.target.checked })}
            className="w-5 h-5 rounded border-slate-300"
          />
          {t('pf.wholeTaluk', { taluk: base ? pick(lang, base, 'taluk_name') : '' })}
        </label>
        {!value.serves_entire_taluk && nearby.length > 0 && (
          <>
            <p className="text-[11px] text-slate-500 mb-1.5">{t('pf.villagesHint')}</p>
            <div className="flex flex-wrap gap-1.5">
              {nearby.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  aria-pressed={value.service_village_ids.includes(l.id)}
                  onClick={() => set({ service_village_ids: toggle(value.service_village_ids, l.id) })}
                  className={chip(value.service_village_ids.includes(l.id))}
                >
                  {pick(lang, l, 'village_name')}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      <div>
        <p className={label}>{t('pf.location')}</p>
        <LocationCapture value={value.location} onChange={(location) => set({ location, show_on_map: location ? value.show_on_map : false })} />
        {value.location && (
          <label className="flex items-start gap-2 text-sm text-slate-800 mt-2">
            <input
              type="checkbox"
              checked={value.show_on_map}
              onChange={(e) => set({ show_on_map: e.target.checked })}
              className="w-5 h-5 mt-0.5 shrink-0 rounded border-slate-300"
            />
            {t('loc.showOnMap')}
          </label>
        )}
      </div>

      <div className={category && TEAM_CATEGORIES.includes(category.slug) ? 'grid grid-cols-2 gap-2' : ''}>
        <div>
          <label htmlFor="pf-charges" className={label}>{t('pf.charges')}</label>
          <input
            id="pf-charges"
            type="text"
            maxLength={80}
            value={value.charges_note}
            onChange={(e) => set({ charges_note: e.target.value })}
            placeholder={t('pf.chargesPlaceholder')}
            className={input}
          />
        </div>
        {category && TEAM_CATEGORIES.includes(category.slug) && (
          <div>
            <label htmlFor="pf-team" className={label}>{t('pf.teamSize')}</label>
            <input
              id="pf-team"
              type="number"
              inputMode="numeric"
              min={1}
              max={100}
              value={value.team_size}
              onChange={(e) => set({ team_size: e.target.value })}
              className={input}
            />
          </div>
        )}
      </div>
    </div>
  );
}

// Shape sent to the API (drops fields that don't apply).
export function profilePayload(v: ProfileValue, categoryId: string) {
  const team = CATEGORIES.find((c) => c.id === categoryId && TEAM_CATEGORIES.includes(c.slug));
  return {
    description_kn: v.description_kn,
    extra_category_ids: v.extra_category_ids.filter((id) => id !== categoryId),
    serves_entire_taluk: v.serves_entire_taluk,
    service_village_ids: v.service_village_ids,
    charges_note: v.charges_note,
    team_size: team ? v.team_size : '',
    location: v.location,
    show_on_map: Boolean(v.location) && v.show_on_map,
  };
}
