// The Blog page's state in the URL: `/blog?category=<name>&page=<n>` (docs/ui.md#pages).

export interface BlogParams {
  /** A category name as the API matches it (case-insensitive), or null for All Posts. */
  category: string | null;
  page: number;
}

/** Reads the params, tolerating anything a visitor might type: a bad page becomes 1. */
export function readBlogParams(searchParams: URLSearchParams): BlogParams {
  const category = searchParams.get('category')?.trim() || null;
  const page = Number(searchParams.get('page'));
  return {
    category: category && category.length <= 60 ? category : null,
    page: Number.isInteger(page) && page >= 1 ? page : 1,
  };
}

/** The query string for some params, leaving out the defaults (`page=1`, no category). */
export function blogSearch({ category, page }: BlogParams): string {
  const search = new URLSearchParams();
  if (category) search.set('category', category);
  if (page > 1) search.set('page', String(page));
  const text = search.toString();
  return text ? `?${text}` : '';
}
