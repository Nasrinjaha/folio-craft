import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Eye, Loader2, Trash2 } from 'lucide-react';
import { useCallback, useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { useNavigate, useParams, useResolvedPath, useSearchParams } from 'react-router';
import { toast } from 'sonner';

import { createPostBodySchema } from '@my-portfolio/shared';
import type {
  AdminMediaRef,
  AdminPostDetail,
  CreatePostInput,
  PostFormValues,
  UpdatePostInput,
} from '@my-portfolio/shared';

import { ErrorState } from '@/components/content/error-state';
import { Badge } from '@/components/core/badge';
import { Button } from '@/components/core/button';
import { Icon } from '@/components/core/icon';
import { Skeleton } from '@/components/ui/skeleton';
import { ApiError } from '@/lib/api';

import { ConfirmDialog } from '../components/confirm-dialog';
import { BlockEditor } from '../components/posts/block-editor';
import { PostMainFields, PostSideFields } from '../components/posts/post-fields';
import { PostPreviewDialog } from '../components/posts/post-preview-dialog';
import {
  applyServerErrors,
  postErrorMessage,
  useAdminPost,
  useCreatePost,
  useDeletePost,
  useUpdatePost,
} from '../hooks/use-admin-posts';
import { useAdminCategories } from '../hooks/use-categories';
import { useUnsavedChanges } from '../hooks/use-unsaved-changes';
import { emptyPostValues, mediaFromPost, toFormValues } from '../lib/post-form';

type Intent = 'save' | 'publish' | 'unpublish';

const SUCCESS: Record<Intent, string> = {
  save: 'Changes saved',
  publish: 'Post published',
  unpublish: 'Post unpublished',
};

const FAILURE: Record<Intent, string> = {
  save: "Couldn't save the post",
  publish: "Couldn't publish the post",
  unpublish: "Couldn't unpublish the post",
};

/** <admin>/posts/new and <admin>/posts/:id (docs/admin.md#post-editor). */
export function PostEditorPage() {
  const { id } = useParams();
  const postsHref = useResolvedPath('..', { relative: 'path' }).pathname;
  const isNew = id === undefined;
  const postId = isNew ? null : Number(id);
  const validId = postId !== null && Number.isInteger(postId) && postId > 0;
  const post = useAdminPost(validId ? postId : null);

  if (isNew) return <PostEditor post={null} postsHref={postsHref} />;

  if (!validId || (post.error instanceof ApiError && post.error.status === 404)) {
    return (
      <div className="flex max-w-[640px] flex-col items-start gap-4">
        <title>Post not found · Admin</title>
        <h1 className="text-h3 font-bold tracking-snug text-ink-900">
          This post doesn&apos;t exist
        </h1>
        <p className="text-sm text-ink-500">It may have been deleted.</p>
        <Button href={postsHref} variant="secondary" size="sm" iconLeft={ArrowLeft}>
          All posts
        </Button>
      </div>
    );
  }

  if (post.isPending) {
    return (
      <div
        role="status"
        aria-label="Loading the post"
        className="flex max-w-[1200px] flex-col gap-4"
      >
        <title>Loading… · Admin</title>
        <Skeleton className="h-10 w-64 rounded-lg bg-ink-100" />
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <Skeleton className="h-[480px] rounded-xl bg-ink-100" />
          <Skeleton className="h-[480px] rounded-xl bg-ink-100" />
        </div>
      </div>
    );
  }

  if (post.isError) {
    return (
      <ErrorState
        title="Couldn't load the post"
        message="Check your connection and try again."
        onRetry={() => void post.refetch()}
      />
    );
  }

  // Keyed by id: the form is set up once per post, not on every refetch.
  return <PostEditor key={post.data.id} post={post.data} postsHref={postsHref} />;
}

interface PostEditorProps {
  post: AdminPostDetail | null;
  postsHref: string;
}

function PostEditor({ post, postsHref }: PostEditorProps) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // A new post can start as a journal entry: <admin>/posts/new?type=journal (dashboard action).
  const startType = searchParams.get('type')?.toLowerCase() === 'journal' ? 'JOURNAL' : 'BLOG';
  const form = useForm<PostFormValues, unknown, CreatePostInput>({
    resolver: zodResolver(createPostBodySchema),
    defaultValues: post ? toFormValues(post) : emptyPostValues(startType),
  });
  const create = useCreatePost();
  const update = useUpdatePost();
  const remove = useDeletePost();
  const pending = create.isPending || update.isPending;

  const [media, setMedia] = useState(() => mediaFromPost(post));
  const onMediaSeen = useCallback((ref: AdminMediaRef) => {
    setMedia((current) => new Map(current).set(ref.id, ref));
  }, []);
  // A saved post keeps its slug (links to it may exist); a new one follows the title.
  const [slugFollowsTitle, setSlugFollowsTitle] = useState(post === null);
  const [preview, setPreview] = useState<PostFormValues | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const categories = useAdminCategories(preview?.postType ?? post?.postType ?? 'BLOG');

  const { blocker, allowNextNavigation } = useUnsavedChanges(form.formState.isDirty);
  const published = post?.status === 'PUBLISHED';

  function fail(intent: Intent, error: unknown) {
    applyServerErrors(error, form.setError);
    toast.error(FAILURE[intent], { description: postErrorMessage(error) });
  }

  async function submit(intent: Intent, values: CreatePostInput) {
    try {
      if (!post) {
        // A new post is always created as a draft; publishing is a second step.
        let saved = await create.mutateAsync(values);
        if (intent === 'publish') {
          try {
            saved = await update.mutateAsync({ id: saved.id, input: { status: 'PUBLISHED' } });
          } catch (error) {
            toast.error('Saved as a draft, but not published', {
              description: postErrorMessage(error),
            });
          }
        }
        if (saved.status === 'PUBLISHED' || intent !== 'publish') {
          toast.success(intent === 'publish' ? SUCCESS.publish : 'Draft saved', {
            description: saved.title,
          });
        }
        form.reset(toFormValues(saved));
        allowNextNavigation();
        void navigate(`${postsHref}/${saved.id}`, { replace: true });
        return;
      }

      const input: UpdatePostInput = {
        ...values,
        ...(intent === 'publish' && { status: 'PUBLISHED' as const }),
        ...(intent === 'unpublish' && { status: 'DRAFT' as const }),
      };
      const saved = await update.mutateAsync({ id: post.id, input });
      form.reset(toFormValues(saved));
      setSlugFollowsTitle(false);
      toast.success(SUCCESS[intent], { description: saved.title });
    } catch (error) {
      fail(intent, error);
    }
  }

  function run(intent: Intent) {
    void form.handleSubmit(
      (values) => submit(intent, values),
      () => toast.error(FAILURE[intent], { description: 'Check the highlighted fields.' }),
    )();
  }

  const previewCategory =
    categories.data?.find((category) => category.id === preview?.categoryId) ?? null;

  return (
    <FormProvider {...form}>
      <title>{post ? `${post.title} · Admin` : 'New post · Admin'}</title>
      <form
        noValidate
        className="flex max-w-[1200px] flex-col gap-6"
        onSubmit={(event) => {
          event.preventDefault();
          run('save');
        }}
      >
        <div className="sticky top-0 z-20 -mx-2 flex flex-wrap items-center justify-between gap-3 border-b border-subtle bg-ink-50/95 px-2 py-3 backdrop-blur">
          <div className="flex min-w-0 items-center gap-3">
            <Button href={postsHref} variant="ghost" size="sm" iconLeft={ArrowLeft}>
              Posts
            </Button>
            <h1 className="truncate text-[19px] font-bold tracking-snug text-ink-900">
              {post ? 'Edit post' : 'New post'}
            </h1>
            <Badge tone={published ? 'blue' : 'outline'} size="sm">
              {published ? 'Published' : 'Draft'}
            </Badge>
            {form.formState.isDirty ? (
              <span className="text-[13px] text-ink-500">Unsaved changes</span>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {pending ? (
              <Icon icon={Loader2} size={18} className="animate-spin text-ink-500" />
            ) : null}
            <Button
              variant="ghost"
              size="sm"
              iconLeft={Eye}
              onClick={() => setPreview(form.getValues())}
            >
              Preview
            </Button>
            {post ? (
              <Button
                variant="ghost"
                size="sm"
                iconLeft={Trash2}
                disabled={pending}
                onClick={() => {
                  remove.reset();
                  setConfirmDelete(true);
                }}
              >
                Delete
              </Button>
            ) : null}
            {published ? (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={pending}
                  onClick={() => run('unpublish')}
                >
                  Unpublish
                </Button>
                <Button type="submit" size="sm" disabled={pending}>
                  Save changes
                </Button>
              </>
            ) : (
              <>
                <Button type="submit" variant="secondary" size="sm" disabled={pending}>
                  Save draft
                </Button>
                <Button size="sm" disabled={pending} onClick={() => run('publish')}>
                  Publish
                </Button>
              </>
            )}
          </div>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="flex flex-col gap-8 rounded-xl border border-subtle bg-white p-5 sm:p-6">
            <PostMainFields
              slugFollowsTitle={slugFollowsTitle}
              onSlugFollowsTitleChange={setSlugFollowsTitle}
            />
            <BlockEditor media={media} onMediaSeen={onMediaSeen} />
          </div>
          <aside
            aria-label="Post settings"
            className="rounded-xl border border-subtle bg-white p-5 lg:sticky lg:top-20"
          >
            {post?.publishedAt ? (
              <p className="mb-4 text-[13px] text-ink-500">Published on {post.publishedAt}</p>
            ) : null}
            <PostSideFields media={media} onMediaSeen={onMediaSeen} />
          </aside>
        </div>
      </form>

      <PostPreviewDialog
        open={preview !== null}
        onOpenChange={(open) => {
          if (!open) setPreview(null);
        }}
        values={preview}
        media={media}
        category={previewCategory}
        publishedAt={post?.publishedAt ?? null}
        postId={post?.id ?? null}
      />

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete this post?"
        confirmLabel="Delete post"
        pending={remove.isPending}
        error={remove.isError ? postErrorMessage(remove.error) : undefined}
        onConfirm={() => {
          if (!post) return;
          remove.mutate(
            { id: post.id, title: post.title },
            {
              onSuccess: () => {
                setConfirmDelete(false);
                allowNextNavigation();
                void navigate(postsHref, { replace: true });
              },
            },
          );
        }}
        description={
          <p>
            &ldquo;{post?.title}&rdquo; and all its blocks will be removed. Its images stay in the
            media library. This can&apos;t be undone.
          </p>
        }
      />

      <ConfirmDialog
        open={blocker.state === 'blocked'}
        onOpenChange={(open) => {
          if (!open && blocker.state === 'blocked') blocker.reset();
        }}
        title="Leave without saving?"
        confirmLabel="Leave"
        onConfirm={() => blocker.proceed?.()}
        description={<p>Your changes to this post haven&apos;t been saved and will be lost.</p>}
      />
    </FormProvider>
  );
}
