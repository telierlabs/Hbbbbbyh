// Pelacakan kunjungan TelierNews (tanpa IP, tanpa data pribadi).
//
// Tiap tayangan halaman dikirim ke server, yang menulis 3 hal ke Firestore:
//   1) analytics_visits/{auto}      : detail satu kunjungan (halaman, perangkat, sumber, dll), dipakai feed "Pengunjung masuk"
//   2) analytics_daily/{YYYY-MM-DD} : penghitung harian (tayangan, pengunjung, sesi, per jam, per artikel, dst), dipakai grafik
//   3) analytics_meta/totals        : total sepanjang masa
// Hari dihitung dengan zona waktu WIB.
//
// Pengunjung dikenali dari id acak di localStorage (bukan IP). Kunjungan admin tidak dihitung.

import { callApi } from './api';

export const COL_VISITS = 'analytics_visits';
export const COL_DAILY = 'analytics_daily';
export const COL_META = 'analytics_meta';
export const DOC_TOTALS = 'totals';

export interface VisitDoc {
  t: number; day: string; hour: number;
  path: string; kind: string; aid: string; title: string; cat: string;
  ref: string; refType: string;
  dev: string; os: string; br: string; cc: string; tz: string; lang: string; scr: number;
  vid: string; sid: string; nv: boolean; ns: boolean; uid?: string;
}

export interface DailyDoc {
  day: string; views?: number; visitors?: number; sessions?: number; newVisitors?: number;
  byHour?: Record<string, number>; byDev?: Record<string, number>; byRefType?: Record<string, number>;
  byRef?: Record<string, number>; byCC?: Record<string, number>; byBr?: Record<string, number>;
  byOs?: Record<string, number>; byKind?: Record<string, number>; byArticle?: Record<string, number>; byCat?: Record<string, number>;
}

export interface TotalsDoc { views?: number; sessions?: number; visitorsEver?: number }

/* ───────── waktu (WIB) ───────── */
const WIB = 7 * 3600 * 1000;
const iso = (ts: number) => new Date(ts + WIB).toISOString();
export const dayKey = (ts: number) => iso(ts).slice(0, 10);
export const hourOf = (ts: number) => Number(iso(ts).slice(11, 13));

/* ───────── negara (perkiraan dari zona waktu, bukan IP) ───────── */
const TZ_CC: Record<string, string> = {
  'Asia/Jakarta': 'ID', 'Asia/Makassar': 'ID', 'Asia/Jayapura': 'ID', 'Asia/Pontianak': 'ID',
  'Asia/Singapore': 'SG', 'Asia/Kuala_Lumpur': 'MY', 'Asia/Kuching': 'MY', 'Asia/Brunei': 'BN', 'Asia/Bangkok': 'TH', 'Asia/Ho_Chi_Minh': 'VN', 'Asia/Manila': 'PH',
  'Asia/Tokyo': 'JP', 'Asia/Seoul': 'KR', 'Asia/Shanghai': 'CN', 'Asia/Hong_Kong': 'HK', 'Asia/Taipei': 'TW', 'Asia/Kolkata': 'IN', 'Asia/Calcutta': 'IN', 'Asia/Dhaka': 'BD', 'Asia/Karachi': 'PK',
  'Asia/Dubai': 'AE', 'Asia/Riyadh': 'SA', 'Asia/Qatar': 'QA', 'Asia/Kuwait': 'KW', 'Asia/Baghdad': 'IQ', 'Asia/Tehran': 'IR', 'Asia/Jerusalem': 'IL', 'Europe/Istanbul': 'TR',
  'Europe/London': 'GB', 'Europe/Dublin': 'IE', 'Europe/Paris': 'FR', 'Europe/Berlin': 'DE', 'Europe/Madrid': 'ES', 'Europe/Rome': 'IT', 'Europe/Amsterdam': 'NL', 'Europe/Brussels': 'BE', 'Europe/Zurich': 'CH', 'Europe/Moscow': 'RU',
  'Africa/Cairo': 'EG', 'Africa/Lagos': 'NG', 'Africa/Johannesburg': 'ZA', 'Africa/Nairobi': 'KE',
  'America/New_York': 'US', 'America/Chicago': 'US', 'America/Denver': 'US', 'America/Los_Angeles': 'US', 'America/Phoenix': 'US', 'America/Toronto': 'CA', 'America/Vancouver': 'CA', 'America/Mexico_City': 'MX', 'America/Sao_Paulo': 'BR', 'America/Argentina/Buenos_Aires': 'AR',
  'Australia/Sydney': 'AU', 'Australia/Melbourne': 'AU', 'Australia/Perth': 'AU', 'Australia/Brisbane': 'AU', 'Pacific/Auckland': 'NZ',
};
const guessCC = (tz: string) => TZ_CC[tz] || (tz ? tz.split('/')[0] : '??');

export const CC_NAME: Record<string, string> = {
  ID: 'Indonesia', SG: 'Singapura', MY: 'Malaysia', BN: 'Brunei', TH: 'Thailand', VN: 'Vietnam', PH: 'Filipina', JP: 'Jepang', KR: 'Korea Selatan', CN: 'China', HK: 'Hong Kong', TW: 'Taiwan',
  IN: 'India', BD: 'Bangladesh', PK: 'Pakistan', AE: 'Uni Emirat Arab', SA: 'Arab Saudi', QA: 'Qatar', KW: 'Kuwait', IQ: 'Irak', IR: 'Iran', IL: 'Israel', TR: 'Turki', GB: 'Inggris', IE: 'Irlandia',
  FR: 'Prancis', DE: 'Jerman', ES: 'Spanyol', IT: 'Italia', NL: 'Belanda', BE: 'Belgia', CH: 'Swiss', RU: 'Rusia', EG: 'Mesir', NG: 'Nigeria', ZA: 'Afrika Selatan', KE: 'Kenya',
  US: 'Amerika Serikat', CA: 'Kanada', MX: 'Meksiko', BR: 'Brasil', AR: 'Argentina', AU: 'Australia', NZ: 'Selandia Baru', '??': 'Tidak diketahui',
};

/* ───────── id pengunjung & sesi ───────── */
const rand = () => (typeof crypto !== 'undefined' && (crypto as any).randomUUID ? (crypto as any).randomUUID().replace(/-/g, '').slice(0, 14) : Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-6));
const ls = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* abaikan */ } },
};

/* ───────── PELACAK ───────── */
// Semua penghitungan dilakukan server (api/public.ts).
export const visitorId = (): string => { let v: string = ls.get('tn_vid') || ''; if (!v) { v = rand(); ls.set('tn_vid', v); } return v; };

export const trackPageview = async (path: string): Promise<void> => {
  try {
    if (typeof window === 'undefined') return;
    if (ls.get('admin_secret_code')) return; // perangkat admin tidak dihitung
    if (/^(localhost|127\.|0\.0\.0\.0)/.test(location.hostname)) return;
    const now = Date.now();
    const w = window as any;
    if (w.__tn_last && w.__tn_last.p === path && now - w.__tn_last.t < 1500) return; // cegah hitungan ganda
    w.__tn_last = { p: path, t: now };

    const nv = !ls.get('tn_vid');
    const vid = visitorId();
    const day = dayKey(now);
    const today = ls.get('tn_vday') !== day;
    ls.set('tn_vday', day);
    // sesi: berakhir setelah 30 menit tidak aktif
    let sid = ''; let ns = false;
    const [s0, t0] = (ls.get('tn_s') || '').split('|');
    if (s0 && now - Number(t0 || 0) < 30 * 60 * 1000) sid = s0; else { sid = rand(); ns = true; }
    ls.set('tn_s', `${sid}|${now}`);

    await callApi('/api/public', {
      type: 'visit', path: path.slice(0, 160), vid, sid, nv, ns, today,
      ref: ns ? document.referrer : '', utm: ns ? new URLSearchParams(location.search).get('utm_source') || '' : '',
      tz: Intl.DateTimeFormat().resolvedOptions().timeZone || '', lang: navigator.language || '', scr: Math.round(window.innerWidth || 0),
    }, { keepalive: true });
  } catch {
    /* pelacakan tidak boleh mengganggu pembaca */
  }
};

/* ───────── ATURAN FIRESTORE (ditampilkan di Admin kalau akses ditolak) ───────── */
export const RULES_TEXT = 'Pakai file firestore.rules yang terbaru (ganti seluruh isi tab Rules, lalu Publish).';
