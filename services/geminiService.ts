// AI dipanggil lewat /api/ai. Tidak ada kunci API di browser.
import { callApi } from './api';

export const askAboutArticle = async (articleTitle: string, articleContent: string, userQuestion: string): Promise<string> => {
  try { return (await callApi('/api/ai', { task: 'ask', title: articleTitle, content: articleContent.substring(0, 2000), question: userQuestion })).text; }
  catch (e: any) { return /Batas/.test(e?.message) ? e.message : 'Maaf, Cylen AI sedang tidak tersedia. Coba lagi sebentar.'; }
};

// 3 poin insight untuk satu artikel. Return null kalau gagal (pemanggil pakai fallback).
export const generateInsightPoints = async (title: string, summary: string, content: string): Promise<string[] | null> => {
  try {
    const raw: string = (await callApi('/api/ai', { task: 'insight', title, content: (summary + '. ' + content).substring(0, 1500) })).text;
    const parsed = JSON.parse(raw.replace(/```json|```/g, '').trim());
    const points = (Array.isArray(parsed) ? parsed : []).filter((p: unknown) => typeof p === 'string' && p.trim()).slice(0, 3) as string[];
    return points.length ? points : null;
  } catch { return null; }
};

export async function editNewsImage(base64Image: string, prompt: string): Promise<string | null> {
  const data = base64Image.split(',')[1] || base64Image;
  const mime = base64Image.split(';')[0].split(':')[1] || 'image/png';
  return (await callApi('/api/ai', { task: 'image', data, mime, prompt })).image;
}
