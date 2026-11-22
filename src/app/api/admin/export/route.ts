import { getAdminSession, jsonError } from '@/lib/server/auth';
import { listAllProviders, recordAudit } from '@/lib/server/db';
import { clientIp } from '@/lib/server/rateLimit';
import { getCategory, getLocation } from '@/lib/catalog';

// Quote every cell and neutralise leading = + - @ so Excel can't run a formula
// hidden in a provider-supplied name (CSV injection).
function cell(v: unknown): string {
  let s = v === undefined || v === null ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

// Provider list as CSV for offline review. Users are not exported (personal data);
// GPS coordinates are not exported either, only whether one is set.
export async function GET(request: Request) {
  if (!(await getAdminSession())) return jsonError('unauthorized', 401);

  const providers = await listAllProviders();
  const header = ['id', 'name_kn', 'name_en', 'phone', 'whatsapp', 'category', 'taluk', 'village', 'status',
    'available_today', 'leads', 'thumbs_up', 'thumbs_down', 'experience_years', 'extra_services', 'service_area',
    'charges', 'team_size', 'has_gps', 'show_on_map', 'archived_at', 'erased_at', 'created_at', 'verified_at'];
  const rows = providers.map((p) =>
    [p.id, p.name_kn, p.name_en, p.primary_phone, p.whatsapp_number, getCategory(p.category_id)?.name_en,
      p.taluk_name_en, p.village_name_en, p.status, p.is_available_today ? 'yes' : 'no', p.total_calls_count,
      p.thumbs_up_count, p.thumbs_down_count ?? 0, p.experience_years,
      (p.extra_category_ids ?? []).map((id) => getCategory(id)?.name_en).join('; '),
      p.serves_entire_taluk ? 'whole taluk' : [p.base_location_id, ...(p.service_village_ids ?? [])].map((id) => getLocation(id)?.village_name_en).join('; '),
      p.charges_note, p.team_size, p.location ? 'yes' : 'no', p.show_on_map ? 'yes' : 'no', p.archived_at, p.erased_at,
      p.created_at, p.verified_at].map(cell).join(','),
  );

  await recordAudit({ actor: 'admin', action: 'providers.export', detail: `${providers.length} rows`, ip: clientIp(request) });

  // BOM so Excel opens Kannada text as UTF-8.
  return new Response(`﻿${[header.join(','), ...rows].join('\r\n')}`, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="providers-${new Date().toISOString().slice(0, 10)}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
