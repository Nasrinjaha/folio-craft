// The paragraph block's rich-text editor (docs/admin.md#post-editor). Loaded lazily by the block
// editor, so Tiptap stays out of the posts list. Inline marks only: bold, italic, code, links.
import Bold from '@tiptap/extension-bold';
import Code from '@tiptap/extension-code';
import Document from '@tiptap/extension-document';
import Italic from '@tiptap/extension-italic';
import Link from '@tiptap/extension-link';
import Paragraph from '@tiptap/extension-paragraph';
import Text from '@tiptap/extension-text';
import { Placeholder, UndoRedo } from '@tiptap/extensions';
import type { Editor } from '@tiptap/react';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import {
  Bold as BoldIcon,
  Code as CodeIcon,
  Italic as ItalicIcon,
  Link2,
  Unlink,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import type { FormEvent } from 'react';

import { isSafeLinkHref, RICH_LINK_MAX } from '@my-portfolio/shared';
import type { RichParagraph } from '@my-portfolio/shared';

import { Icon } from '@/components/core/icon';
import { focusRing } from '@/lib/focus';
import { cn } from '@/lib/utils';

import { borderFor, controlClass, errorClass } from './field-styles';

// One paragraph per block: Enter can't split it (a new paragraph is a new block).
const OneParagraph = Document.extend({ content: 'paragraph' });

const EXTENSIONS = [
  OneParagraph,
  Paragraph,
  Text,
  Bold,
  Italic,
  Code,
  Link.configure({
    openOnClick: false,
    autolink: true,
    linkOnPaste: true,
    defaultProtocol: 'https',
    // The same allow-list the API enforces (http, https, mailto).
    isAllowedUri: (url) => isSafeLinkHref(url),
    shouldAutoLink: (url) => isSafeLinkHref(url),
  }),
  UndoRedo,
  Placeholder.configure({ placeholder: 'Write a paragraph…' }),
];

const contentClass = cn(
  'min-h-12 px-4 py-3 text-[15px] leading-[1.7] text-ink-900 outline-none',
  '[&_strong]:font-semibold [&_em]:italic',
  // The same look as the public RichText (components/post/rich-text.tsx).
  '[&_code]:rounded [&_code]:bg-lavender-100 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-accent-800',
  '[&_a]:font-medium [&_a]:text-primary-600 [&_a]:underline [&_a]:decoration-primary-300 [&_a]:underline-offset-[3px]',
  '[&_p.is-editor-empty:first-child]:before:pointer-events-none [&_p.is-editor-empty:first-child]:before:float-left [&_p.is-editor-empty:first-child]:before:h-0 [&_p.is-editor-empty:first-child]:before:text-ink-400 [&_p.is-editor-empty:first-child]:before:content-[attr(data-placeholder)]',
);

export interface RichParagraphEditorProps {
  /** The starting content; later changes come from the editor itself. */
  initial: RichParagraph;
  onChange: (doc: RichParagraph) => void;
  label: string;
  error?: string;
}

export function RichParagraphEditor({ initial, onChange, label, error }: RichParagraphEditorProps) {
  const errorId = useId();
  // The block's index changes when blocks move; always call the latest handler.
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });

  const editor = useEditor({
    extensions: EXTENSIONS,
    content: initial,
    immediatelyRender: true,
    shouldRerenderOnTransaction: false,
    editorProps: {
      attributes: {
        'aria-label': label,
        'aria-multiline': 'false',
        ...(error && { 'aria-invalid': 'true', 'aria-describedby': errorId }),
        class: contentClass,
      },
    },
    // Checked against richParagraphSchema when the form is validated.
    onUpdate: ({ editor: current }) =>
      onChangeRef.current(current.getJSON() as unknown as RichParagraph),
  });

  return (
    <div className="flex flex-col gap-2">
      <div
        className={cn(
          'rounded-md border bg-white transition duration-fast ease-out-soft focus-within:border-primary-400 focus-within:shadow-focus',
          borderFor(error),
        )}
      >
        <Toolbar editor={editor} label={label} />
        <EditorContent editor={editor} />
      </div>
      {error ? (
        <p id={errorId} className={errorClass}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

function Toolbar({ editor, label }: { editor: Editor; label: string }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      bold: current.isActive('bold'),
      italic: current.isActive('italic'),
      code: current.isActive('code'),
      link: current.isActive('link'),
      href: (current.getAttributes('link').href as string | undefined) ?? '',
    }),
  });
  const [linking, setLinking] = useState(false);

  return (
    <div className="flex flex-col border-b border-subtle">
      <div
        role="toolbar"
        aria-label={`Formatting for ${label}`}
        className="flex flex-wrap gap-1 p-1.5"
      >
        <MarkButton
          icon={BoldIcon}
          label="Bold (Ctrl+B)"
          active={state.bold}
          onClick={() => editor.chain().focus().toggleBold().run()}
        />
        <MarkButton
          icon={ItalicIcon}
          label="Italic (Ctrl+I)"
          active={state.italic}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        />
        <MarkButton
          icon={CodeIcon}
          label="Inline code (Ctrl+E)"
          active={state.code}
          onClick={() => editor.chain().focus().toggleCode().run()}
        />
        <MarkButton
          icon={Link2}
          label={state.link ? 'Edit link' : 'Add link'}
          active={state.link || linking}
          onClick={() => setLinking((open) => !open)}
        />
        {state.link ? (
          <MarkButton
            icon={Unlink}
            label="Remove link"
            active={false}
            onClick={() => {
              editor.chain().focus().extendMarkRange('link').unsetLink().run();
              setLinking(false);
            }}
          />
        ) : null}
      </div>
      {linking ? (
        <LinkForm
          key={state.href}
          initialHref={state.href}
          onCancel={() => {
            setLinking(false);
            editor.commands.focus();
          }}
          onApply={(href) => {
            const { empty } = editor.state.selection;
            if (empty && !editor.isActive('link')) {
              // Nothing selected: insert the address itself as the link text.
              editor
                .chain()
                .focus()
                .insertContent({
                  type: 'text',
                  text: href,
                  marks: [{ type: 'link', attrs: { href } }],
                })
                .run();
            } else {
              editor.chain().focus().extendMarkRange('link').setLink({ href }).run();
            }
            setLinking(false);
          }}
        />
      ) : null}
    </div>
  );
}

function MarkButton({
  icon,
  label,
  active,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      // Keep the text selection while clicking.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={cn(
        'grid size-8 place-items-center rounded-md text-ink-700 hover:bg-ink-50',
        active && 'bg-lavender-100 text-accent-800 hover:bg-lavender-200',
        focusRing,
      )}
    >
      <Icon icon={icon} size={16} />
    </button>
  );
}

function LinkForm({
  initialHref,
  onApply,
  onCancel,
}: {
  initialHref: string;
  onApply: (href: string) => void;
  onCancel: () => void;
}) {
  const inputId = useId();
  const [href, setHref] = useState(initialHref);
  const [error, setError] = useState<string>();

  // Not a <form>: it sits inside the post form.
  function apply(event?: FormEvent) {
    event?.preventDefault();
    const value = href.trim();
    if (!isSafeLinkHref(value)) {
      setError('Use a full address starting with https://, http:// or mailto:');
      return;
    }
    onApply(value);
  }

  return (
    <div className="flex flex-col gap-1.5 border-t border-subtle bg-ink-50 p-2">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={inputId} className="text-[13px] font-semibold text-ink-700">
          Link address
        </label>
        <input
          id={inputId}
          type="url"
          autoFocus
          value={href}
          maxLength={RICH_LINK_MAX}
          placeholder="https://"
          aria-invalid={error ? true : undefined}
          onChange={(event) => {
            setHref(event.target.value);
            setError(undefined);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') apply(event);
            if (event.key === 'Escape') {
              event.preventDefault();
              onCancel();
            }
          }}
          className={cn(controlClass, 'min-h-9 flex-1 px-3 text-[14px]', borderFor(error))}
        />
        <button
          type="button"
          onClick={() => apply()}
          className={cn(
            'h-9 rounded-md bg-primary-400 px-3 text-[14px] font-semibold text-white hover:bg-primary-500',
            focusRing,
          )}
        >
          Apply
        </button>
        <button
          type="button"
          onClick={onCancel}
          className={cn(
            'h-9 rounded-md px-3 text-[14px] font-semibold text-ink-700 hover:bg-white',
            focusRing,
          )}
        >
          Cancel
        </button>
      </div>
      {error ? <p className={errorClass}>{error}</p> : null}
    </div>
  );
}
