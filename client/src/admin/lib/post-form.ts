// Converting between the admin post API shapes and the editor's react-hook-form values.
import { plainToRich } from '@my-portfolio/shared';
import type {
  AdminMediaRef,
  AdminPostDetail,
  MediaItem,
  PostFormValues,
  PostType,
} from '@my-portfolio/shared';

/** Images the editor has seen, by id: the form stores only ids, previews need the URL. */
export type MediaLookup = ReadonlyMap<number, AdminMediaRef>;

/** A new post starts as a Blog draft with one empty paragraph (docs/admin.md#post-editor). */
export function emptyPostValues(postType: PostType = 'BLOG'): PostFormValues {
  return {
    title: '',
    slug: '',
    postType,
    // Unset until chosen; the schema reports "Choose a category".
    categoryId: undefined as unknown as number,
    excerpt: '',
    readTimeMin: 5,
    location: '',
    isFeatured: false,
    coverMediaId: null,
    blocks: [{ blockType: 'P', rich: plainToRich('') }],
  };
}

export function toFormValues(post: AdminPostDetail): PostFormValues {
  return {
    title: post.title,
    slug: post.slug,
    postType: post.postType,
    categoryId: post.category.id,
    excerpt: post.excerpt,
    readTimeMin: post.readTimeMin,
    location: post.location ?? '',
    isFeatured: post.isFeatured,
    coverMediaId: post.cover?.id ?? null,
    blocks: post.blocks.map((block) => {
      if (block.blockType === 'IMAGE' && block.media) {
        return { blockType: 'IMAGE', mediaId: block.media.id, content: block.content ?? '' };
      }
      // Paragraphs are always edited as rich text; an old plain one opens unformatted.
      if (block.blockType === 'P') {
        return { blockType: 'P', rich: block.rich ?? plainToRich(block.content) };
      }
      return {
        blockType: block.blockType as 'H2' | 'PRE' | 'QUOTE' | 'MD',
        content: block.content ?? '',
      };
    }),
  };
}

/** Every image a loaded post references, for previews. */
export function mediaFromPost(post: AdminPostDetail | null): Map<number, AdminMediaRef> {
  const lookup = new Map<number, AdminMediaRef>();
  if (!post) return lookup;
  if (post.cover) lookup.set(post.cover.id, post.cover);
  for (const block of post.blocks) {
    if (block.media) lookup.set(block.media.id, block.media);
  }
  return lookup;
}

export function toMediaRef(item: MediaItem): AdminMediaRef {
  return {
    id: item.id,
    secureUrl: item.secureUrl,
    width: item.width,
    height: item.height,
    altText: item.altText,
  };
}

/** The first message in a (possibly nested) react-hook-form error, e.g. a link inside rich text. */
export function firstErrorMessage(error: unknown): string | undefined {
  if (!error || typeof error !== 'object') return undefined;
  const record = error as Record<string, unknown>;
  if (typeof record.message === 'string' && record.message) return record.message;
  for (const [key, value] of Object.entries(record)) {
    if (key === 'ref' || key === 'type') continue;
    const message = firstErrorMessage(value);
    if (message) return message;
  }
  return undefined;
}
