// Rich text for paragraph blocks: a Tiptap / ProseMirror JSON document limited to one paragraph
// with inline marks (docs/api.md#posts). Rendered by mapping nodes to React elements, never as HTML.

export type RichMark =
  | { type: 'bold' }
  | { type: 'italic' }
  | { type: 'code' }
  | { type: 'link'; attrs: { href: string } };

export interface RichTextNode {
  type: 'text';
  text: string;
  marks?: RichMark[];
}

export interface RichParagraph {
  type: 'doc';
  /** Exactly one paragraph; an empty one has no `content`. */
  content: [{ type: 'paragraph'; content?: RichTextNode[] }];
}
