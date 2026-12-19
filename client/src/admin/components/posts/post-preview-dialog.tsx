import { Eye } from 'lucide-react';

import { richToPlainText } from '@my-portfolio/shared';
import type {
  PostBlockItem,
  PostCategoryRef,
  PostFormValues,
  RichParagraph,
} from '@my-portfolio/shared';

import { Button } from '@/components/core/button';
import { Icon } from '@/components/core/icon';
import { BlockRenderer } from '@/components/post/block-renderer';
import { PostCover } from '@/components/post/post-cover';
import { PostHeader } from '@/components/post/post-header';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';

import type { MediaLookup } from '../../lib/post-form';

export interface PostPreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** A snapshot of the form, unsaved changes included. */
  values: PostFormValues | null;
  media: MediaLookup;
  category: PostCategoryRef | null;
  /** The saved date, or null for a draft (today's date is shown). */
  publishedAt: string | null;
  postId: number | null;
}

function todayIso(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** The post as the public page shows it, with the same PostHeader, PostCover and BlockRenderer. */
export function PostPreviewDialog({
  open,
  onOpenChange,
  values,
  media,
  category,
  publishedAt,
  postId,
}: PostPreviewDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[calc(100dvh-2rem)] max-w-[min(1200px,calc(100vw-2rem))] flex-col gap-0 overflow-hidden p-0 sm:max-w-[min(1200px,calc(100vw-2rem))]">
        <div className="flex items-center justify-between gap-3 border-b border-subtle bg-lavender-50 px-5 py-3">
          <DialogTitle className="inline-flex items-center gap-2 text-[15px] font-semibold text-accent-800">
            <Icon icon={Eye} size={17} />
            Preview: unsaved changes included, not visible to visitors
          </DialogTitle>
          <Button variant="secondary" size="sm" onClick={() => onOpenChange(false)}>
            Close preview
          </Button>
        </div>
        {open && values ? (
          <div className="flex-1 overflow-y-auto bg-page">
            <PreviewBody
              values={values}
              media={media}
              category={category}
              publishedAt={publishedAt}
              postId={postId}
            />
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function PreviewBody({
  values,
  media,
  category,
  publishedAt,
  postId,
}: Omit<PostPreviewDialogProps, 'open' | 'onOpenChange' | 'values'> & { values: PostFormValues }) {
  const cover = values.coverMediaId ? (media.get(values.coverMediaId) ?? null) : null;
  const blocks: PostBlockItem[] = (values.blocks ?? []).map((block, index) => {
    const image =
      block.blockType === 'IMAGE' && block.mediaId ? media.get(block.mediaId) : undefined;
    const rich =
      block.blockType === 'P' ? ((block.rich as RichParagraph | undefined) ?? null) : null;
    return {
      id: index,
      blockType: block.blockType,
      content: rich ? richToPlainText(rich) : block.content ? block.content : null,
      rich,
      media: image ?? null,
    };
  });

  return (
    <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-12 px-6 py-12">
      <PostHeader
        post={{
          title: values.title || 'Untitled post',
          excerpt: values.excerpt ?? '',
          postType: values.postType,
          publishedAt: publishedAt ?? todayIso(),
          readTimeMin: Number.isFinite(values.readTimeMin) ? values.readTimeMin : 1,
          location: values.postType === 'JOURNAL' && values.location ? values.location : null,
          category: category ?? { id: 0, name: 'No category' },
        }}
      />
      <PostCover cover={cover} tone={postId ?? 0} />
      <article className="mx-auto flex w-full max-w-[680px] flex-col gap-6">
        {blocks.map((block) =>
          block.blockType === 'IMAGE' && !block.media ? null : (
            <BlockRenderer key={block.id} block={block} />
          ),
        )}
      </article>
    </div>
  );
}
