import { BLOG_POSTS } from './posts';
import { BlogPost } from './types';

const BLOG_API_BASE = (
  process.env.BLOG_API_BASE_URL ||
  'https://api.chalisetech.com/api/v1/nepalicalc'
).replace(/\/+$/, '');

export interface ApiBlogCategory {
  id: number;
  name: string;
  slug: string;
  description?: string;
  sort_order?: number;
  is_active?: boolean;
  created_at?: string;
}

export interface ApiBlogFaq {
  question: string;
  answer: string;
}

export interface ApiBlogPost {
  id: number;
  title: string;
  slug: string;
  content: string;
  excerpt: string;
  image?: string | null;
  image_alt?: string | null;
  author?: string | null;
  reviewed_by?: string | null;
  category_id?: number;
  blog_type?: string | null;
  domain?: string | null;
  comment?: boolean;
  is_active?: boolean;
  meta_title?: string | null;
  meta_description?: string | null;
  focus_keyword?: string | null;
  url_field?: string | null;
  key_takeaways?: string[];
  faqs?: ApiBlogFaq[];
  tags?: Array<string | { name?: string }>;
  created_at?: string;
  updated_at?: string;
  category?: ApiBlogCategory | null;
}

interface ApiBlogListResponse {
  total_pages: number;
  count: number;
  current: number;
  next: string | null;
  previous: string | null;
  page_size: number;
  result: ApiBlogPost[];
}

export interface DynamicBlogPost {
  slug: string;
  title: string;
  titleNep: string;
  excerpt: string;
  excerptNep: string;
  category: string;
  publishedDate: string;
  updatedDate: string;
  readTime: string;
  author: {
    name: string;
    role: string;
  };
  image: string | null;
  imageAlt: string;
  metaTitle?: string | null;
  metaDescription?: string | null;
  toolLink: {
    title: string;
    href: string;
  };
  keywords: string[];
  keyTakeaways: string[];
  faqs: ApiBlogFaq[];
  contentHtml: string;
}

const TOOL_TITLE_MAP: Record<string, string> = {
  '/tax': 'Nepal Income Tax Calculator',
  '/salary': 'Nepal Salary Calculator',
  '/emi': 'Bank Loan EMI Calculator',
  '/gold': 'Live Gold & Silver Calculator',
  '/land': 'Nepal Land Unit Converter',
  '/vehicle': 'Vehicle Bluebook Tax Calculator',
  '/nepse': 'NEPSE Share Calculator',
  '/sip': 'SIP Investment Calculator',
  '/calendar': 'Nepali Patro & Calendar',
  '/date': 'BS to AD Date Converter',
  '/license': 'Driving License Exam Portal',
  '/license/trial': '70-Point Trial Guide',
  '/license/traffic-signs': 'Traffic Signs Gallery',
  '/license/eye-test': 'Ishihara Eye Test',
  '/nea': 'NEA Electricity Bill Calculator',
  '/forex': 'NRB Live Forex Converter',
  '/passport-fee': 'e-Passport Fee Calculator',
  '/noc-tax': 'Abroad Study NOC Tax Calculator',
  '/house-construction': 'House Construction Estimator',
  '/tools': 'All Nepal Calculators',
};

function getToolTitle(href?: string | null): string {
  if (!href) return 'Nepali Calc Tools';
  if (TOOL_TITLE_MAP[href]) return TOOL_TITLE_MAP[href];
  const clean = href.replace(/^\/+/, '').replace(/[-/]/g, ' ').trim();
  if (!clean) return 'Nepali Calc Tools';
  return clean.replace(/\b\w/g, (c) => c.toUpperCase()) + ' Calculator';
}

function estimateReadTime(html: string): string {
  const plain = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const words = plain ? plain.split(' ').length : 0;
  const mins = Math.max(3, Math.ceil(words / 180));
  return `${mins} min read`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function convertLocalPostToHtml(post: BlogPost): string {
  const parts: string[] = [];
  if (post.content.intro) {
    parts.push(`<p>${escapeHtml(post.content.intro)}</p>`);
  }
  for (const sec of post.content.sections) {
    parts.push(`<h2>${escapeHtml(sec.heading)}</h2>`);
    if (sec.body) {
      parts.push(`<p>${escapeHtml(sec.body)}</p>`);
    }
    if (sec.table) {
      const headers = sec.table.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('');
      const rows = sec.table.rows
        .map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`)
        .join('');
      parts.push(`<table><thead><tr>${headers}</tr></thead><tbody>${rows}</tbody></table>`);
    }
    if (sec.tip) {
      parts.push(`<blockquote><strong>Tip:</strong> ${escapeHtml(sec.tip)}</blockquote>`);
    }
  }
  if (post.content.conclusion) {
    parts.push(`<h2>Conclusion</h2><p>${escapeHtml(post.content.conclusion)}</p>`);
  }
  return parts.join('\n');
}

export function normalizeLocalPost(post: BlogPost): DynamicBlogPost {
  return {
    slug: post.slug,
    title: post.title,
    titleNep: post.titleNep,
    excerpt: post.excerpt,
    excerptNep: post.excerptNep,
    category: post.category,
    publishedDate: post.publishedDate,
    updatedDate: post.publishedDate,
    readTime: post.readTime,
    author: {
      name: post.author.name,
      role: post.author.role,
    },
    image: null,
    imageAlt: post.title,
    toolLink: {
      title: post.toolLink.title,
      href: post.toolLink.href,
    },
    keywords: post.keywords,
    keyTakeaways: post.content.keyTakeaways,
    faqs: [],
    contentHtml: convertLocalPostToHtml(post),
  };
}

function normalizeApiPost(api: ApiBlogPost): DynamicBlogPost {
  const localMatch = BLOG_POSTS.find((p) => p.slug === api.slug);
  const rawCategory = api.category?.name?.trim() || localMatch?.category || 'Utilities & Daily';
  const normalizedCategory = rawCategory === 'Tax' ? 'Tax & Law' : rawCategory;

  const tagStrings = (api.tags || [])
    .map((t) => (typeof t === 'string' ? t : t?.name || ''))
    .filter(Boolean);

  const keywords = Array.from(
    new Set([
      ...(api.focus_keyword ? [api.focus_keyword] : []),
      ...tagStrings,
      ...(localMatch?.keywords || []),
    ])
  );

  const toolHref = api.url_field?.trim() || localMatch?.toolLink.href || '/tools';
  const toolTitle = localMatch?.toolLink.title || getToolTitle(toolHref);

  const publishedDate = api.created_at
    ? api.created_at.slice(0, 10)
    : localMatch?.publishedDate || '2026-11-01';
  const updatedDate = api.updated_at ? api.updated_at.slice(0, 10) : publishedDate;

  return {
    slug: api.slug,
    title: api.title,
    titleNep: localMatch?.titleNep || '',
    excerpt: api.excerpt || api.meta_description || localMatch?.excerpt || '',
    excerptNep: localMatch?.excerptNep || '',
    category: normalizedCategory,
    publishedDate,
    updatedDate,
    readTime: localMatch?.readTime || estimateReadTime(api.content || ''),
    author: {
      name: api.author?.trim() || localMatch?.author.name || 'Deepak Chalise',
      role: localMatch?.author.role || 'Founder & Software Architect, Chalise Tech',
    },
    image: api.image || null,
    imageAlt: api.image_alt || api.title,
    metaTitle: api.meta_title,
    metaDescription: api.meta_description,
    toolLink: {
      title: toolTitle,
      href: toolHref,
    },
    keywords,
    keyTakeaways:
      api.key_takeaways && api.key_takeaways.length > 0
        ? api.key_takeaways
        : localMatch?.content.keyTakeaways || [],
    faqs: api.faqs && api.faqs.length > 0 ? api.faqs : [],
    contentHtml: api.content || '',
  };
}

export async function fetchAllBlogs(revalidateSeconds = 60): Promise<DynamicBlogPost[]> {
  try {
    const firstRes = await fetch(`${BLOG_API_BASE}/allblogs/?page=1`, {
      next: { revalidate: revalidateSeconds },
    });

    if (!firstRes.ok) {
      throw new Error(`Blog list API returned ${firstRes.status}`);
    }

    const firstData: ApiBlogListResponse = await firstRes.json();
    const allItems: ApiBlogPost[] = [...(firstData.result || [])];
    const totalPages = Math.max(1, firstData.total_pages || 1);

    if (totalPages > 1) {
      const pageNumbers = Array.from({ length: totalPages - 1 }, (_, i) => i + 2);
      const remainingResponses = await Promise.all(
        pageNumbers.map(async (page) => {
          const res = await fetch(`${BLOG_API_BASE}/allblogs/?page=${page}`, {
            next: { revalidate: revalidateSeconds },
          });
          if (!res.ok) return null;
          return (await res.json()) as ApiBlogListResponse;
        })
      );

      for (const pageData of remainingResponses) {
        if (pageData?.result) {
          allItems.push(...pageData.result);
        }
      }
    }

    const activePosts = allItems.filter((item) => item && item.is_active !== false && item.slug);
    if (activePosts.length === 0) {
      return BLOG_POSTS.map(normalizeLocalPost);
    }

    return activePosts.map(normalizeApiPost);
  } catch (err) {
    console.error('[BlogAPI] Failed to fetch allblogs, falling back to local posts:', err);
    return BLOG_POSTS.map(normalizeLocalPost);
  }
}

export async function fetchBlogBySlug(
  slug: string,
  revalidateSeconds = 60
): Promise<DynamicBlogPost | null> {
  try {
    const res = await fetch(`${BLOG_API_BASE}/blog/${encodeURIComponent(slug)}`, {
      next: { revalidate: revalidateSeconds },
    });

    if (res.status === 404) {
      const localFallback = BLOG_POSTS.find((p) => p.slug === slug);
      return localFallback ? normalizeLocalPost(localFallback) : null;
    }

    if (!res.ok) {
      throw new Error(`Blog detail API returned ${res.status}`);
    }

    const data: ApiBlogPost = await res.json();
    if (!data || !data.slug || data.is_active === false) {
      return null;
    }

    return normalizeApiPost(data);
  } catch (err) {
    console.error(`[BlogAPI] Failed to fetch blog "${slug}", checking local fallback:`, err);
    const localFallback = BLOG_POSTS.find((p) => p.slug === slug);
    return localFallback ? normalizeLocalPost(localFallback) : null;
  }
}

export function getRelatedDynamicPosts(
  currentPost: DynamicBlogPost,
  allPosts: DynamicBlogPost[],
  totalCount = 6
): DynamicBlogPost[] {
  const sameCategory = allPosts.filter(
    (p) => p.category === currentPost.category && p.slug !== currentPost.slug
  );
  const otherCategory = allPosts.filter((p) => p.category !== currentPost.category);

  const allSameCatWithCurrent = allPosts.filter((p) => p.category === currentPost.category);
  const currentCatIdx = Math.max(
    0,
    allSameCatWithCurrent.findIndex((p) => p.slug === currentPost.slug)
  );
  const globalIdx = Math.max(
    0,
    allPosts.findIndex((p) => p.slug === currentPost.slug)
  );

  const selected: DynamicBlogPost[] = [];
  const sameTargetCount = Math.min(4, sameCategory.length);

  for (let i = 0; i < sameTargetCount; i++) {
    const pick = sameCategory[(currentCatIdx + i) % sameCategory.length];
    if (pick && !selected.some((s) => s.slug === pick.slug)) {
      selected.push(pick);
    }
  }

  let step = 0;
  while (selected.length < totalCount && step < otherCategory.length) {
    const pick = otherCategory[(globalIdx * 5 + step * 7) % otherCategory.length];
    if (pick && !selected.some((s) => s.slug === pick.slug)) {
      selected.push(pick);
    }
    step++;
  }

  return selected;
}
