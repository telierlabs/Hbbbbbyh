// Bagi artikel panjang jadi beberapa halaman (~N kata), memotong hanya di batas paragraf.
import { ArticlePage, ContentBlock } from '../types';
import { splitParagraphs } from './structureService';

const words = (t: string) => (t.match(/\S+/g) || []).length;
const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Paragraf yang kepanjangan dipecah per kalimat (hanya teks polos, supaya format tidak rusak)
const shorten = (html: string, text: string) => {
  if (words(text) <= 150 || /<(?!\/?(p|br)\b)[a-z]/i.test(html)) return [{ html, n: words(text), heading: false }];
  const out: string[] = [];
  let cur = '';
  (text.match(/[^.!?]+(?:[.!?]+(?=\s|$)|$)|[.!?]/g) || [text]).forEach(s => {
    cur += s;
    if (words(cur) >= 80 && /[.!?]["”']?$/.test(cur.trim())) { out.push(cur.trim()); cur = ''; }
  });
  if (cur.trim()) out.push(cur.trim());
  return out.map(t => ({ html: `<p>${esc(t)}</p>`, n: words(t), heading: false }));
};

export const paginate = (pages: ArticlePage[], target: number): ArticlePage[] => {
  type Item = { html?: string; block?: ContentBlock; n: number; heading: boolean };
  const items: Item[] = [];
  pages.forEach(p => p.blocks.forEach(b => {
    if (b.type !== 'text') { items.push({ block: b, n: 0, heading: false }); return; }
    splitParagraphs(b.content).forEach(x => {
      if (x.heading) items.push({ html: x.html, n: words(x.text), heading: true });
      else items.push(...shorten(x.html, x.text));
    });
  }));
  if (!items.length) return pages;

  const groups: Item[][] = [[]];
  let count = 0;
  items.forEach(it => {
    const g = groups[groups.length - 1];
    if (target && count >= target * 0.85 && it.html) {
      const carry = g.length && g[g.length - 1].heading ? [g.pop()!] : []; // subjudul ikut ke halaman berikutnya
      groups.push(carry); count = carry.reduce((a, c) => a + c.n, 0);
    }
    groups[groups.length - 1].push(it); count += it.n;
  });
  // halaman terakhir yang terlalu pendek digabung ke sebelumnya
  if (groups.length > 1 && groups[groups.length - 1].reduce((a, c) => a + c.n, 0) < target * 0.35) {
    const last = groups.pop()!; groups[groups.length - 1].push(...last);
  }
  return groups.map(g => {
    const blocks: ContentBlock[] = [];
    let buf = '';
    const flush = () => { if (buf) { blocks.push({ type: 'text', content: buf, caption: '' }); buf = ''; } };
    g.forEach(it => { if (it.html) buf += it.html; else { flush(); blocks.push(it.block!); } });
    flush();
    return { blocks };
  });
};
