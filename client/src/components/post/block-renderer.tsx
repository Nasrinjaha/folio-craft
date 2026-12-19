import { lazy, Suspense } from 'react';

import type { PostBlockItem } from '@my-portfolio/shared';

import { cloudinarySrcSet, cloudinaryUrl } from '@/lib/images';

import { RichText } from './rich-text';

export interface BlockRendererProps {
  block: PostBlockItem;
}

const BODY_WIDTHS = [680, 1360] as const;

// react-markdown loads only for a post that has a Markdown block.
const MarkdownBlock = lazy(() =>
  import('./markdown-block').then((module) => ({ default: module.MarkdownBlock })),
);

/**
 * Renders one post block. Stored text is only ever a JSX child, so React escapes it: no
 * dangerouslySetInnerHTML, a formatted paragraph is mapped to elements by RichText, PRE is text
 * inside <pre><code>, and MD is mapped to elements by MarkdownBlock, never as raw HTML
 * (docs/security.md#escaping-user-generated-content).
 * Provisional prose styles (docs/ui.md#pages: prose and code block styles are TBD).
 */
export function BlockRenderer({ block }: BlockRendererProps) {
  switch (block.blockType) {
    case 'P':
      return (
        <p className="text-[18px] leading-[1.75] text-ink-700">
          {block.rich ? <RichText doc={block.rich} /> : block.content}
        </p>
      );

    case 'H2':
      return (
        <h2 className="pt-4 text-[26px] leading-[1.25] font-bold tracking-snug text-ink-900">
          {block.content}
        </h2>
      );

    case 'PRE':
      return (
        <pre className="overflow-x-auto rounded-lg bg-ink-900 p-5 font-mono text-[14px] leading-[1.6] text-white">
          <code>{block.content}</code>
        </pre>
      );

    case 'QUOTE':
      return (
        <blockquote className="border-l-4 border-primary-400 py-1 pl-6 text-[20px] leading-[1.5] font-semibold text-ink-900">
          {block.content}
        </blockquote>
      );

    case 'MD':
      return (
        <Suspense
          fallback={
            <div className="text-[18px] leading-[1.75] whitespace-pre-wrap text-ink-700">
              {block.content}
            </div>
          }
        >
          <MarkdownBlock content={block.content ?? ''} />
        </Suspense>
      );

    case 'IMAGE': {
      const media = block.media;
      if (!media) return null;
      return (
        <figure className="flex flex-col gap-3">
          <img
            src={cloudinaryUrl(media.secureUrl, BODY_WIDTHS[0])}
            srcSet={cloudinarySrcSet(media.secureUrl, BODY_WIDTHS)}
            sizes="(min-width: 728px) 680px, 100vw"
            width={media.width || undefined}
            height={media.height || undefined}
            alt={media.altText}
            loading="lazy"
            decoding="async"
            className="h-auto w-full rounded-lg"
          />
          {block.content ? (
            <figcaption className="text-center text-sm text-ink-500">{block.content}</figcaption>
          ) : null}
        </figure>
      );
    }

    default: {
      // Exhaustive: a new block type is a compile error here.
      const unknownType: never = block.blockType;
      void unknownType;
      return null;
    }
  }
}
