// Jenis blok isi artikel.
// text/image/video = blok lama. stats/table/chart/timeline/quote = blok visual (data ada di `data`).
export type BlockType = 'image' | 'text' | 'video' | 'stats' | 'table' | 'chart' | 'timeline' | 'quote' | 'cause' | 'map';

export interface ContentBlock {
  type: BlockType;
  content: string;
  caption?: string;
  data?: any; // khusus blok visual, bentuknya lihat components/DataBlocks.tsx
}

// Halaman artikel (untuk novel-style reading)
export interface ArticlePage {
  blocks: ContentBlock[];
}

// Item carousel header (foto atau video)
export interface CarouselItem {
  type: 'image' | 'video';
  url: string;
  caption?: string;
}

// Tipe artikel: berita biasa atau deep dive
export type ArticleType = 'regular' | 'deepdive';

export interface NewsArticle {
  id: string;
  title: string;
  content: string; // Fallback untuk artikel lama
  contentBlocks?: ContentBlock[]; // Fallback lama
  pages?: ArticlePage[]; // NEW: novel-style pages
  carouselItems?: CarouselItem[]; // NEW: multiple header media
  category: Category;
  imageUrl: string; // Main thumbnail (fallback)
  publishedAt: string;
  updatedAt?: string; // ISO — diisi otomatis tiap artikel diedit (dipakai dateModified di Google News)
  author: string;
  summary: string;
  aiInsight?: string[]; // NEW: cached AI insight points
  articleType?: ArticleType; // NEW: kosong = berita biasa
  country?: string; // NEW: kode negara (lihat countries.ts), '' = global
  timeline?: string; // NEW: nama News Timeline ('' / kosong = bukan bagian dari timeline)
  storyId?: string; // id Story yang menaungi artikel ini (fitur Story)
  views?: number;
}

export enum Category {
  TECH = 'Technology',
  AI = 'Artificial Intelligence',
  MARKETS = 'Markets',
  BUSINESS = 'Business',
  POLITICS = 'Politics',
  GEOPOLITICS = 'Geopolitics',
  SCIENCE = 'Science',
  WEALTH = 'Wealth',
  SPORTS = 'Olahraga',
  LIFESTYLE = 'Gaya Hidup',
  ECONOMY = 'Ekonomi'
}

// ── Story (cerita berkelanjutan: kumpulan artikel + catatan) ──
export interface StoryNote {
  id: string;
  text: string;
  at: string; // ISO
}

export interface Story {
  id: string;
  title: string;
  summary: string;
  imageUrl?: string;
  notes: StoryNote[];
  createdAt: string; // ISO
}

export interface NewsState {
  articles: NewsArticle[];
}
