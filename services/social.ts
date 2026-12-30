// Kenali link YouTube / TikTok / Instagram: platform, bentuk kartu, dan alamat pemutarnya.
export type Ratio = '9:16' | '3:4' | '4:5' | '1:1' | '16:9';
export interface SocialPost { id: string; type: 'social'; url: string; title: string; thumb: string; ratio: Ratio | ''; createdAt: string; }
export interface SocialInfo { platform: 'YouTube' | 'TikTok' | 'Instagram'; ratio: Ratio; embed: string; thumb: string; video: boolean; }

export const RATIOS: Ratio[] = ['9:16', '3:4', '4:5', '1:1', '16:9'];
// Ukuran kartu di HP: bentuk asli dipertahankan, besarnya dibuat seimbang.
export const CARD_WIDTH: Record<Ratio, number> = { '9:16': 140, '3:4': 172, '4:5': 184, '1:1': 200, '16:9': 264 };

export const parseSocial = (raw: string): SocialInfo | null => {
  let u: URL;
  try { u = new URL((raw || '').trim()); } catch { return null; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  const host = u.hostname.replace(/^(www|m|vt|vm)\./, '');
  const path = u.pathname;

  if (host === 'youtube.com' || host === 'youtu.be') {
    const short = path.match(/^\/shorts\/([\w-]{6,})/);
    const id = short?.[1]
      || (host === 'youtu.be' ? path.slice(1).split('/')[0] : u.searchParams.get('v') || path.match(/^\/(?:embed|live)\/([\w-]{6,})/)?.[1]);
    if (!id || !/^[\w-]{6,}$/.test(id)) return null;
    return { platform: 'YouTube', ratio: short ? '9:16' : '16:9', embed: `https://www.youtube.com/embed/${id}?autoplay=1&rel=0`, thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, video: true };
  }
  if (host === 'tiktok.com') {
    const id = path.match(/\/video\/(\d+)/)?.[1];
    // link pendek (vt.tiktok.com) tidak punya nomor video: dibuka langsung di TikTok
    return { platform: 'TikTok', ratio: '9:16', embed: id ? `https://www.tiktok.com/player/v1/${id}?autoplay=1` : '', thumb: '', video: true };
  }
  if (host === 'instagram.com') {
    const m = path.match(/\/(p|reel|reels|tv)\/([\w-]+)/);
    if (!m) return null;
    const reel = m[1] !== 'p';
    return { platform: 'Instagram', ratio: reel ? '9:16' : '4:5', embed: `https://www.instagram.com/${reel ? 'reel' : 'p'}/${m[2]}/embed`, thumb: '', video: reel };
  }
  return null;
};
