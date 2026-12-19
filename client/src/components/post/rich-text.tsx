import type { ReactNode } from 'react';

import type { RichMark, RichParagraph } from '@my-portfolio/shared';

import { safeExternalUrl } from '@/lib/links';

import { inlineCodeClass, proseLinkClass } from './prose-styles';

function wrap(mark: RichMark, child: ReactNode): ReactNode {
  switch (mark.type) {
    case 'bold':
      return <strong className="font-semibold text-ink-900">{child}</strong>;
    case 'italic':
      return <em>{child}</em>;
    case 'code':
      return <code className={inlineCodeClass}>{child}</code>;
    case 'link': {
      // Checked on write too; anything unsafe renders as plain text.
      const href = safeExternalUrl(mark.attrs.href);
      if (!href) return child;
      const external = !href.startsWith('mailto:');
      return (
        <a
          href={href}
          className={proseLinkClass}
          {...(external && { target: '_blank', rel: 'noopener noreferrer nofollow' })}
        >
          {child}
        </a>
      );
    }
    default:
      // An unknown mark (newer data, older client): keep the text.
      return child;
  }
}

// Links go outermost so a link spanning bold text stays one <a>.
const MARK_ORDER: Record<RichMark['type'], number> = { code: 0, italic: 1, bold: 2, link: 3 };

/**
 * A formatted paragraph's content as React elements (docs/security.md#escaping-user-generated-content):
 * text is always a JSX child, and only bold, italic, code and safe links are rendered.
 */
export function RichText({ doc }: { doc: RichParagraph }) {
  const nodes = doc.content[0]?.content ?? [];
  return (
    <>
      {nodes.map((node, index) => {
        if (node.type !== 'text') return null;
        const marks = [...(node.marks ?? [])].sort(
          (a, b) => (MARK_ORDER[a.type] ?? 0) - (MARK_ORDER[b.type] ?? 0),
        );
        let element: ReactNode = node.text;
        for (const mark of marks) element = wrap(mark, element);
        // Text nodes have no ids; the list only changes as a whole.
        return <span key={index}>{element}</span>;
      })}
    </>
  );
}
