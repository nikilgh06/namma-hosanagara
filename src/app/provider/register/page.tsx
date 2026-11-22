'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { CATEGORIES, LOCATIONS, TALUKS } from '@/lib/catalog';
import { UserPlus, ArrowLeft, ShieldCheck } from 'lucide-react';
import LanguageToggle from '@/components/LanguageToggle';
import { useT } from '@/components/LanguageProvider';
import { pick } from '@/lib/i18n';
import ProfileFields, { EMPTY_PROFILE, profilePayload } from '@/components/ProfileFields';
import { PROVIDER_LOGIN_MODE } from '@/lib/config';

export default function ProviderRegisterPage() {
  const { lang, t } = useT();
  const router = useRouter();
  const [nameKn, setNameKn] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  // Mirror the mobile number into WhatsApp until the user edits WhatsApp themselves.
  const [whatsappEdited, setWhatsappEdited] = useState(false);
  const [categoryId, setCategoryId] = useState(CATEGORIES[0].id);
  const [talukName, setTalukName] = useState(TALUKS[0].name_kn);
  const [locationId, setLocationId] = useState(LOCATIONS[0].id);
  const [experience, setExperience] = useState('3');
  const [addressNote, setAddressNote] = useState('');
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [pin, setPin] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const talukVillages = LOCATIONS.filter((l) => l.taluk_name_kn === talukName);

  // The phone comes from the login step and can't be changed here.
  useEffect(() => {
    fetch('/api/provider/applicant')
      .then(async (res) => {
        if (!res.ok) return router.replace('/provider/login');
        const { phone: p } = await res.json();
        setPhone(p);
        setWhatsapp((w) => w || p);
      })
      .catch(() => undefined);
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (PROVIDER_LOGIN_MODE === 'pin' && pin !== pinConfirm) {
      setError(t('preg.pinMismatch'));
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/providers/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name_kn: nameKn,
          name_en: nameEn,
          primary_phone: phone,
          whatsapp_number: whatsappEdited ? whatsapp : phone,
          category_id: categoryId,
          base_location_id: locationId,
          experience_years: experience,
          short_address_kn: addressNote,
          ...profilePayload(profile, categoryId),
          pin: PROVIDER_LOGIN_MODE === 'pin' ? pin : undefined,
          consent,
        }),
      });
      if (!res.ok) {
        setError((await res.json().catch(() => null))?.error ?? t('preg.failed'));
        return;
      }
      // Registered and logged in: the dashboard shows the review status.
      router.push('/provider/dashboard');
    } catch {
      setError(t('err.networkRetry'));
    } finally {
      setLoading(false);
    }
  };

  const inputClass = 'w-full py-2.5 px-3 rounded-xl border border-slate-300 text-sm font-medium focus:outline-none focus:border-malnad-700';

  return (
    <div className="min-h-screen bg-slate-50 max-w-md mx-auto w-full px-4 py-6">
      <div className="flex items-center justify-between mb-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900 font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('nav.backHome')}</span>
        </Link>
        <LanguageToggle tone="light" />
      </div>

      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200">
        <div className="w-12 h-12 rounded-2xl bg-malnad-100 text-malnad-800 flex items-center justify-center mb-4">
          <UserPlus className="w-6 h-6" />
        </div>

        <h2 className="text-xl font-bold text-slate-900">
          {t('preg.title')}
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          {t('preg.subtitle')}
        </p>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          {/* Service Category */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {t('preg.category')}
            </label>
            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={inputClass}>
              {CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {pick(lang, cat, 'name')} ({pick(lang, cat, 'section')})
                </option>
              ))}
            </select>
          </div>

          {/* Name in Kannada */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {t('preg.nameKn')}
            </label>
            <input
              type="text"
              value={nameKn}
              onChange={(e) => setNameKn(e.target.value)}
              placeholder={t('preg.nameKnPlaceholder')}
              className={inputClass}
              required
              minLength={2}
              maxLength={150}
            />
          </div>

          {/* Name in English */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {t('preg.nameEn')}
            </label>
            <input
              type="text"
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              placeholder="Prakash Plumber"
              className={inputClass}
              maxLength={150}
            />
          </div>

          {/* Mobile Number */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {t('preg.phone')}
            </label>
            <p className="text-[11px] text-slate-500 mb-1">{t('preg.phoneLocked')}</p>
            <div className="flex items-center rounded-xl border border-slate-300 focus-within:border-malnad-700 px-3">
              <span className="text-sm font-bold text-slate-500 mr-2 border-r border-slate-200 pr-2">
                +91
              </span>
              <input
                type="tel"
                inputMode="numeric"
                pattern="[6-9][0-9]{9}"
                maxLength={10}
                value={phone}
                readOnly
                aria-readonly="true"
                className="w-full py-2.5 text-sm text-slate-500 bg-transparent focus:outline-none"
                required
              />
            </div>
          </div>

          {/* WhatsApp Number */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {t('preg.whatsapp')}
            </label>
            <input
              type="tel"
              inputMode="numeric"
              pattern="[6-9][0-9]{9}"
              maxLength={10}
              value={whatsapp}
              onChange={(e) => {
                setWhatsappEdited(true);
                setWhatsapp(e.target.value.replace(/\D/g, ''));
              }}
              placeholder={t('preg.whatsappPlaceholder')}
              className={inputClass}
            />
          </div>

          {/* Taluk & Village */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t('preg.taluk')}
              </label>
              <select
                value={talukName}
                onChange={(e) => {
                  setTalukName(e.target.value);
                  const firstVill = LOCATIONS.find((l) => l.taluk_name_kn === e.target.value);
                  if (firstVill) setLocationId(firstVill.id);
                  // Service villages belong to a taluk; start over when it changes.
                  setProfile((p) => ({ ...p, service_village_ids: [], serves_entire_taluk: false }));
                }}
                className={inputClass}
              >
                {TALUKS.map((tq) => (
                  <option key={tq.id} value={tq.name_kn}>
                    {pick(lang, tq, 'name')}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t('preg.village')}
              </label>
              <select value={locationId} onChange={(e) => setLocationId(e.target.value)} className={inputClass}>
                {talukVillages.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {pick(lang, loc, 'village_name')}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Experience Years */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {t('preg.experience')}
            </label>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={60}
              value={experience}
              onChange={(e) => setExperience(e.target.value)}
              className={inputClass}
            />
          </div>

          {/* Short Address Note */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {t('preg.address')}
            </label>
            <input
              type="text"
              value={addressNote}
              onChange={(e) => setAddressNote(e.target.value)}
              placeholder={t('preg.addressPlaceholder')}
              className={inputClass}
              maxLength={255}
            />
          </div>

          {/* Login PIN (until OTP login is switched on) */}
          {PROVIDER_LOGIN_MODE === 'pin' && (
            <div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="reg-pin" className="block text-xs font-bold text-slate-700 mb-1">{t('preg.pin')}</label>
                  <input
                    id="reg-pin"
                    type="password"
                    inputMode="numeric"
                    autoComplete="new-password"
                    pattern="[0-9]{4}"
                    maxLength={4}
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                    className={`${inputClass} text-center tracking-[0.4em]`}
                    required
                  />
                </div>
                <div>
                  <label htmlFor="reg-pin2" className="block text-xs font-bold text-slate-700 mb-1">{t('preg.pinConfirm')}</label>
                  <input
                    id="reg-pin2"
                    type="password"
                    inputMode="numeric"
                    autoComplete="new-password"
                    pattern="[0-9]{4}"
                    maxLength={4}
                    value={pinConfirm}
                    onChange={(e) => setPinConfirm(e.target.value.replace(/\D/g, ''))}
                    className={`${inputClass} text-center tracking-[0.4em]`}
                    required
                  />
                </div>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">{t('preg.pinHint')}</p>
            </div>
          )}

          {/* Optional details that help customers choose */}
          <fieldset className="border-t border-slate-200 pt-4 mt-2">
            <legend className="text-sm font-bold text-slate-900 pr-2">{t('pf.sectionTitle')}</legend>
            <p className="text-xs text-slate-500 mb-3">{t('pf.sectionHint')}</p>
            <ProfileFields value={profile} onChange={setProfile} categoryId={categoryId} baseLocationId={locationId} />
          </fieldset>

          {/* Consent to publish phone number (DPDP Act) */}
          <label className="flex items-start gap-2 py-1 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="w-5 h-5 mt-0.5 shrink-0 rounded border-slate-300"
              required
            />
            <span>{t('preg.consent')}</span>
          </label>

          <button
            type="submit"
            disabled={loading || !consent}
            className="w-full mt-2 bg-malnad-700 hover:bg-malnad-800 text-white font-bold py-3 px-4 rounded-xl shadow-md transition disabled:opacity-50 text-sm"
          >
            {loading ? t('preg.submitting') : t('preg.submit')}
          </button>
        </form>

        <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>{t('preg.footer')}</span>
        </div>
      </div>
    </div>
  );
}
