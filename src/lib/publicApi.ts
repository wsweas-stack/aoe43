export type PublicApiError = Error & {
  status?: number;
  code?: string;
};

export type ApiEnvelope<T> = {
  data: T;
  meta?: {
    request_id?: string;
    pagination?: {
      current_page: number;
      per_page: number;
      total: number;
      last_page: number;
    };
  };
};

export type PublicMedia = {
  id: number;
  original_name?: string;
  mime_type?: string;
  size_bytes?: number;
  alt_text?: string | null;
  public_url?: string | null;
};

export type PublicArticle = {
  id: number;
  title: string;
  slug: string;
  section: 'press' | 'technology' | 'culture';
  category?: string | null;
  excerpt?: string | null;
  body?: string | null;
  answer?: string | null;
  status?: 'draft' | 'published';
  published_at?: string | null;
  image?: PublicMedia | null;
};

export type PublicPageBlock = {
  key: string;
  type: 'hero_copy' | 'paragraph' | 'pillar' | 'image';
  heading?: string | null;
  body?: string | null;
  image?: PublicMedia | null;
  display_order: number;
};

export type PublicPage = {
  slug: string;
  title: string;
  meta_description?: string | null;
  blocks: PublicPageBlock[];
};

export type PublicCompany = {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  website_url?: string | null;
  logo?: PublicMedia | null;
  display_order?: number;
};

export type PublicEvent = {
  id: number;
  title: string;
  slug: string;
  description?: string | null;
  starts_at?: string | null;
  location?: string | null;
  image?: PublicMedia | null;
};

export type PublicLibraryItem = {
  id: number;
  title: string;
  description?: string | null;
  resource_url?: string | null;
  cover?: PublicMedia | null;
  display_order?: number;
};

export type PublicOpinion = {
  id: number;
  author_name: string;
  role?: string | null;
  summary?: string | null;
  quote: string;
  portrait?: PublicMedia | null;
  display_order?: number;
};

export type PublicPartner = {
  id: number;
  name: string;
  website_url?: string | null;
  logo?: PublicMedia | null;
  display_order?: number;
};

export type PublicStatistic = {
  key: string;
  label: string;
  value: number;
};

export type PublicHome = {
  page: PublicPage | null;
  featured_articles: PublicArticle[];
  companies: PublicCompany[];
  technology_articles: PublicArticle[];
  culture_articles: PublicArticle[];
  opinions: PublicOpinion[];
  events: PublicEvent[];
  library_items: PublicLibraryItem[];
  partners: PublicPartner[];
  statistics: PublicStatistic[];
  settings: Record<string, string>;
};

const memoryCache = new Map<string, { expiresAt: number; value: unknown }>();
const CACHE_TTL = 60_000;

export function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL as string | undefined;
  return (configured || 'http://127.0.0.1:8000/api/v1').replace(/\/$/, '');
}

export async function publicApiGet<T>(path: string, useCache = true): Promise<ApiEnvelope<T>> {
  const base = getApiBaseUrl();
  const url = `${base}${path.startsWith('/') ? path : `/${path}`}`;

  if (useCache) {
    const cached = memoryCache.get(url);
    if (cached && cached.expiresAt > Date.now()) return cached.value as ApiEnvelope<T>;
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    const text = await response.text();
    let payload: unknown = null;
    try {
      payload = text ? JSON.parse(text) : null;
    } catch {
      throw Object.assign(new Error('استجابة API غير صالحة.'), { status: response.status, code: 'INVALID_RESPONSE' });
    }

    if (!response.ok) {
      const errorPayload = payload as { error?: { code?: string; message?: string } } | null;
      throw Object.assign(
        new Error(errorPayload?.error?.message || 'تعذر تحميل البيانات من الخادم.'),
        { status: response.status, code: errorPayload?.error?.code || 'REQUEST_FAILED' },
      );
    }

    const envelope = payload as ApiEnvelope<T>;
    if (useCache) memoryCache.set(url, { expiresAt: Date.now() + CACHE_TTL, value: envelope });
    return envelope;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw Object.assign(new Error('انتهت مهلة الاتصال بالخادم.'), { status: 0, code: 'REQUEST_TIMEOUT' });
    }
    throw error;
  } finally {
    window.clearTimeout(timeout);
  }
}

export function publicMediaUrl(media?: PublicMedia | null): string | undefined {
  if (!media?.public_url) return undefined;
  return media.public_url.startsWith('/') ? `${getApiBaseUrl()}${media.public_url}` : media.public_url;
}
