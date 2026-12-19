import Markdown from 'react-markdown';
import type { Components, UrlTransform } from 'react-markdown';
import remarkGfm from 'remark-gfm';

import { safeExternalUrl } from '@/lib/links';

import { inlineCodeClass, proseLinkClass } from './prose-styles';

export interface MarkdownBlockProps {
  content: string;
}

// Only http(s) and mailto links survive; anything else (javascript:, relative, #anchors) gets no
// href. Images are removed below, so this only ever sees link URLs.
const urlTransform: UrlTransform = (url) => safeExternalUrl(url);

// Headings inside a Markdown block stay below the post's own H2 sections and its single h1.
const subheadingClass = 'pt-2 text-[21px] leading-[1.3] font-bold tracking-snug text-ink-900';

// Every component drops react-markdown's `node` prop so it never reaches the DOM.
const components: Components = {
  h1: ({ node: _node, ...props }) => <h3 className={subheadingClass} {...props} />,
  h2: ({ node: _node, ...props }) => <h3 className={subheadingClass} {...props} />,
  h3: ({ node: _node, ...props }) => <h3 className={subheadingClass} {...props} />,
  h4: ({ node: _node, ...props }) => (
    <h4 className="text-[18px] leading-[1.4] font-bold text-ink-900" {...props} />
  ),
  h5: ({ node: _node, ...props }) => (
    <h5 className="text-[16px] leading-[1.4] font-bold text-ink-900" {...props} />
  ),
  h6: ({ node: _node, ...props }) => (
    <h6 className="text-[16px] leading-[1.4] font-semibold text-ink-700" {...props} />
  ),
  p: ({ node: _node, ...props }) => <p {...props} />,
  a: ({ node: _node, href, children, ...props }) => {
    // An emptied unsafe URL renders as plain text, the same as rich-text links.
    if (!href) return <>{children}</>;
    const external = !href.startsWith('mailto:');
    return (
      <a
        {...props}
        href={href}
        className={proseLinkClass}
        {...(external && { target: '_blank', rel: 'noopener noreferrer nofollow' })}
      >
        {children}
      </a>
    );
  },
  strong: ({ node: _node, ...props }) => (
    <strong className="font-semibold text-ink-900" {...props} />
  ),
  code: ({ node: _node, className: _className, ...props }) => (
    <code className={inlineCodeClass} {...props} />
  ),
  // A fenced block looks like a PRE block; its inner <code> drops the inline chip.
  pre: ({ node: _node, ...props }) => (
    <pre
      className="overflow-x-auto rounded-lg bg-ink-900 p-5 font-mono text-[14px] leading-[1.6] text-white [&>code]:bg-transparent [&>code]:p-0 [&>code]:text-[14px] [&>code]:text-white"
      {...props}
    />
  ),
  blockquote: ({ node: _node, ...props }) => (
    <blockquote className="border-l-4 border-primary-400 py-1 pl-6 text-ink-900" {...props} />
  ),
  ul: ({ node: _node, ...props }) => (
    <ul className="flex list-disc flex-col gap-2 pl-6 marker:text-primary-400" {...props} />
  ),
  ol: ({ node: _node, ...props }) => (
    <ol className="flex list-decimal flex-col gap-2 pl-6 marker:text-ink-500" {...props} />
  ),
  li: ({ node: _node, ...props }) => <li className="pl-1" {...props} />,
  hr: ({ node: _node, ...props }) => <hr className="border-default" {...props} />,
  table: ({ node: _node, ...props }) => (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-[16px]" {...props} />
    </div>
  ),
  th: ({ node: _node, ...props }) => (
    <th className="border-b-2 border-default px-3 py-2 font-semibold text-ink-900" {...props} />
  ),
  td: ({ node: _node, ...props }) => (
    <td className="border-b border-default px-3 py-2 align-top" {...props} />
  ),
};

const REMARK_PLUGINS = [remarkGfm];
// Post images come from the media library (IMAGE blocks), never from Markdown: no outside requests.
const DISALLOWED = ['img'];

/**
 * A Markdown block (docs/security.md#escaping-user-generated-content): react-markdown builds React
 * elements from the syntax tree, so stored text stays a JSX child. Raw HTML is skipped (no
 * rehype-raw), links are http(s)/mailto only and images are removed. Loaded lazily by
 * BlockRenderer, so pages without Markdown don't download it. Provisional prose styles.
 */
export function MarkdownBlock({ content }: MarkdownBlockProps) {
  return (
    <div className="flex flex-col gap-4 text-[18px] leading-[1.75] text-ink-700">
      <Markdown
        remarkPlugins={REMARK_PLUGINS}
        components={components}
        urlTransform={urlTransform}
        disallowedElements={DISALLOWED}
        skipHtml
      >
        {content}
      </Markdown>
    </div>
  );
}
