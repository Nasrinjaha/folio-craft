// Turns a Markdown file into editor blocks for "Import .md" (docs/admin.md#post-editor). Loaded
// with a dynamic import() only when the owner picks a file, so the parser stays out of the editor
// bundle until then. Pure: no React, no form access.
import type { Nodes, Paragraph, PhrasingContent, Root, RootContent } from 'mdast';
import { fromMarkdown } from 'mdast-util-from-markdown';
import { gfmFromMarkdown } from 'mdast-util-gfm';
import { gfm } from 'micromark-extension-gfm';

import { isSafeLinkHref } from '@my-portfolio/shared';
import type { PostFormValues, RichMark, RichParagraph, RichTextNode } from '@my-portfolio/shared';

export type FormBlock = PostFormValues['blocks'][number];

export interface SkippedImage {
  alt: string;
  url: string;
}

export interface MarkdownImport {
  blocks: FormBlock[];
  /** Images can't be imported (IMAGE blocks need a media library image); listed for the owner. */
  images: SkippedImage[];
  /** Raw HTML pieces left out; never rendered anyway. */
  skippedHtml: number;
}

// YAML front matter at the very top. Post fields aren't filled from it, so it's dropped.
const FRONT_MATTER = /^---\r?\n[\s\S]*?\r?\n(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/;
const SOFT_BREAK = /[ \t]*\r?\n[ \t]*/g;

interface Context {
  source: string;
  definitions: Map<string, string>;
  images: SkippedImage[];
  skippedHtml: number;
}

/** Markdown → blocks: headings, paragraphs, code, quotes; lists, tables and deeper headings as MD. */
export function markdownToBlocks(input: string): MarkdownImport {
  const source = input.replace(/^\uFEFF/, '').replace(FRONT_MATTER, '');
  const tree: Root = fromMarkdown(source, {
    extensions: [gfm()],
    mdastExtensions: [gfmFromMarkdown()],
  });

  const ctx: Context = { source, definitions: new Map(), images: [], skippedHtml: 0 };
  for (const node of tree.children) {
    if (node.type === 'definition') ctx.definitions.set(node.identifier, node.url);
  }

  const blocks: FormBlock[] = [];
  for (const node of tree.children) {
    const block = toBlock(node, ctx);
    if (block) blocks.push(block);
  }
  return { blocks, images: ctx.images, skippedHtml: ctx.skippedHtml };
}

function toBlock(node: RootContent, ctx: Context): FormBlock | null {
  switch (node.type) {
    case 'heading': {
      if (node.depth > 2) return markdownSlice(node, ctx);
      const text = plainText(node, ctx);
      return text ? { blockType: 'H2', content: text } : null;
    }
    case 'paragraph': {
      const rich = toRich(node, ctx);
      return rich ? { blockType: 'P', rich } : null;
    }
    case 'code':
      return node.value.trim() ? { blockType: 'PRE', content: node.value } : null;
    case 'blockquote': {
      // A plain quote becomes a Quote block; one with lists or code keeps its Markdown.
      if (!node.children.every((child) => child.type === 'paragraph')) {
        return markdownSlice(node, ctx);
      }
      const text = node.children
        .map((child) => plainText(child, ctx))
        .filter(Boolean)
        .join('\n\n');
      return text ? { blockType: 'QUOTE', content: text } : null;
    }
    case 'list':
    case 'table':
      return markdownSlice(node, ctx);
    case 'html':
      ctx.skippedHtml += 1;
      return null;
    default:
      // thematicBreak, definition, footnoteDefinition, yaml: nothing to show as a block.
      return null;
  }
}

/** The node's own Markdown, cut from the file, so lists and tables keep their exact syntax. */
function markdownSlice(node: RootContent, ctx: Context): FormBlock | null {
  collectImages(node, ctx);
  const start = node.position?.start.offset;
  const end = node.position?.end.offset;
  if (start === undefined || end === undefined) return null;
  const content = ctx.source.slice(start, end).trim();
  return content ? { blockType: 'MD', content } : null;
}

function collectImages(node: Nodes, ctx: Context): void {
  if (node.type === 'image') {
    ctx.images.push({ alt: node.alt ?? '', url: node.url });
    return;
  }
  if (node.type === 'imageReference') {
    ctx.images.push({ alt: node.alt ?? '', url: ctx.definitions.get(node.identifier) ?? '' });
    return;
  }
  if ('children' in node) {
    for (const child of node.children) collectImages(child, ctx);
  }
}

/** Text only, for headings and quotes: formatting dropped, images recorded, HTML skipped. */
function plainText(node: Nodes, ctx: Context): string {
  const parts: string[] = [];
  const walk = (current: Nodes): void => {
    switch (current.type) {
      case 'text':
      case 'inlineCode':
        parts.push(current.value);
        return;
      case 'break':
        parts.push(' ');
        return;
      case 'image':
      case 'imageReference':
        collectImages(current, ctx);
        return;
      case 'html':
        ctx.skippedHtml += 1;
        return;
      default:
        if ('children' in current) current.children.forEach(walk);
    }
  };
  walk(node);
  return parts.join('').replace(SOFT_BREAK, ' ').trim();
}

/** A paragraph as rich text: bold, italic, inline code and safe links; the rest as plain text. */
function toRich(paragraph: Paragraph, ctx: Context): RichParagraph | null {
  const nodes: RichTextNode[] = [];

  const push = (text: string, marks: RichMark[]): void => {
    const value = text.replace(SOFT_BREAK, ' ');
    if (!value) return;
    const last = nodes.at(-1);
    if (last && sameMarks(last.marks ?? [], marks)) {
      last.text += value;
      return;
    }
    nodes.push(marks.length ? { type: 'text', text: value, marks } : { type: 'text', text: value });
  };

  const walk = (node: PhrasingContent, marks: RichMark[]): void => {
    switch (node.type) {
      case 'text':
        push(node.value, marks);
        return;
      case 'inlineCode':
        push(node.value, withMark(marks, { type: 'code' }));
        return;
      case 'break':
        push(' ', marks);
        return;
      case 'strong':
        node.children.forEach((child) => walk(child, withMark(marks, { type: 'bold' })));
        return;
      case 'emphasis':
        node.children.forEach((child) => walk(child, withMark(marks, { type: 'italic' })));
        return;
      case 'delete':
        // No strikethrough mark: keep the words.
        node.children.forEach((child) => walk(child, marks));
        return;
      case 'link':
        node.children.forEach((child) => walk(child, linkMarks(marks, node.url)));
        return;
      case 'linkReference': {
        const url = ctx.definitions.get(node.identifier);
        node.children.forEach((child) => walk(child, url ? linkMarks(marks, url) : marks));
        return;
      }
      case 'image':
      case 'imageReference':
        collectImages(node, ctx);
        return;
      case 'html':
        ctx.skippedHtml += 1;
        return;
      default:
        // footnoteReference: no text of its own, and footnotes aren't imported.
        return;
    }
  };

  paragraph.children.forEach((child) => walk(child, []));

  // Trim the paragraph's outer whitespace; drop it if nothing is left (e.g. only an image).
  const first = nodes[0];
  if (first) first.text = first.text.trimStart();
  const last = nodes.at(-1);
  if (last) last.text = last.text.trimEnd();
  const content = nodes.filter((node) => node.text.length > 0);
  if (content.length === 0) return null;
  return { type: 'doc', content: [{ type: 'paragraph', content }] };
}

/** Unsafe links (javascript:, relative paths, #anchors) keep their text without the link. */
function linkMarks(marks: RichMark[], url: string): RichMark[] {
  return isSafeLinkHref(url)
    ? withMark(marks, { type: 'link', attrs: { href: url.trim() } })
    : marks;
}

function withMark(marks: RichMark[], mark: RichMark): RichMark[] {
  // A link inside a link keeps the outer one; other marks just don't repeat.
  return marks.some((existing) => existing.type === mark.type) ? marks : [...marks, mark];
}

function sameMarks(a: RichMark[], b: RichMark[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((mark) => b.some((other) => markKey(other) === markKey(mark)));
}

function markKey(mark: RichMark): string {
  return mark.type === 'link' ? `link:${mark.attrs.href}` : mark.type;
}
