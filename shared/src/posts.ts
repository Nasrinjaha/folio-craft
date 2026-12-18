// Public post and category shapes (see docs/api.md#public-routes).
import type { MediaImage } from './profile.js';

export type PostType = 'BLOG' | 'JOURNAL';
export type BlockType = 'P' | 'H2' | 'PRE' | 'QUOTE' | 'IMAGE';

export interface PostCategoryRef {
  id: number;
  name: string;
}

/** A post in a list: no body. */
export interface PostCard {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  postType: PostType;
  /** Calendar date, "YYYY-MM-DD". */
  publishedAt: string;
  readTimeMin: number;
  isFeatured: boolean;
  location: string | null;
  category: PostCategoryRef;
  cover: MediaImage | null;
}

export interface PostBlockItem {
  id: number;
  blockType: BlockType;
  /** Text, or the caption of an IMAGE block. */
  content: string | null;
  /** Set only for IMAGE blocks. */
  media: MediaImage | null;
}

/** One post with its body, blocks in display order. */
export interface PostDetail extends PostCard {
  blocks: PostBlockItem[];
}

export interface CategoryWithCount {
  id: number;
  name: string;
  section: PostType;
  /** Published posts only. */
  postCount: number;
}

/** A category in the admin area: counts every post, drafts included. */
export interface AdminCategory {
  id: number;
  name: string;
  section: PostType;
  postCount: number;
}
