// Admin post responses (docs/api.md#posts). Unlike the public shapes, these include drafts.
import type { BlockType, PostCategoryRef, PostType } from './posts.js';
import type { RichParagraph } from './rich-text.js';

export type PostStatus = 'DRAFT' | 'PUBLISHED';

/** An image as the admin editor needs it (with its id, to send back). */
export interface AdminMediaRef {
  id: number;
  secureUrl: string;
  width: number;
  height: number;
  altText: string;
}

export interface AdminPostListItem {
  id: number;
  title: string;
  slug: string;
  postType: PostType;
  status: PostStatus;
  /** "YYYY-MM-DD", or null while DRAFT. */
  publishedAt: string | null;
  isFeatured: boolean;
  category: PostCategoryRef;
  updatedAt: string;
}

export interface AdminPostBlock {
  id: number;
  position: number;
  blockType: BlockType;
  content: string | null;
  rich: RichParagraph | null;
  media: AdminMediaRef | null;
}

export interface AdminPostDetail {
  id: number;
  title: string;
  slug: string;
  postType: PostType;
  status: PostStatus;
  publishedAt: string | null;
  excerpt: string;
  readTimeMin: number;
  isFeatured: boolean;
  location: string | null;
  category: PostCategoryRef;
  cover: AdminMediaRef | null;
  blocks: AdminPostBlock[];
  updatedAt: string;
}
