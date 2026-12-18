import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router';

import type { AdminCategory, PostType } from '@my-portfolio/shared';

import { ErrorState } from '@/components/content/error-state';
import { Button } from '@/components/core/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { focusRing } from '@/lib/focus';
import { cn } from '@/lib/utils';

import { CategoriesTable } from '../components/categories/categories-table';
import { CategoryFormDialog } from '../components/categories/category-form-dialog';
import { SECTION_LABEL, useAdminCategories } from '../hooks/use-categories';

const SECTIONS: PostType[] = ['BLOG', 'JOURNAL'];

/** `?section=journal` picks the Journal tab; anything else is Blog. */
function sectionFromParam(value: string | null): PostType {
  return value?.toLowerCase() === 'journal' ? 'JOURNAL' : 'BLOG';
}

type FormState = { mode: 'add' } | { mode: 'rename'; category: AdminCategory } | null;

/** <admin>/categories: Blog and Journal categories with post counts (docs/admin.md#categories). */
export function CategoriesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const section = sectionFromParam(searchParams.get('section'));
  const categories = useAdminCategories(section);
  const [form, setForm] = useState<FormState>(null);

  function selectSection(next: PostType) {
    setSearchParams(next === 'BLOG' ? {} : { section: 'journal' }, { replace: true });
  }

  let content;
  if (categories.isPending) {
    content = (
      <div role="status" aria-label="Loading categories" className="flex flex-col gap-2">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-12 rounded-lg bg-ink-100" />
        ))}
      </div>
    );
  } else if (categories.isError) {
    content = (
      <ErrorState
        title="Couldn't load the categories"
        message="Check your connection and try again."
        onRetry={() => void categories.refetch()}
      />
    );
  } else if (categories.data.length === 0) {
    content = (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-default bg-white px-6 py-10 text-center">
        <p className="font-semibold text-ink-900">No categories yet</p>
        <p className="text-sm text-ink-500">
          Add one to start grouping your {SECTION_LABEL[section].toLowerCase()} posts.
        </p>
        <Button size="sm" iconLeft={Plus} onClick={() => setForm({ mode: 'add' })}>
          Add category
        </Button>
      </div>
    );
  } else {
    content = (
      <CategoriesTable
        categories={categories.data}
        onRename={(category) => setForm({ mode: 'rename', category })}
      />
    );
  }

  return (
    <div className="flex max-w-[880px] flex-col gap-6">
      <title>Categories · Admin</title>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-h3 font-bold tracking-snug text-ink-900">Categories</h1>
          <p className="text-sm text-ink-500">
            Every post belongs to one category in its section. Counts include drafts.
          </p>
        </div>
        <Button size="sm" iconLeft={Plus} onClick={() => setForm({ mode: 'add' })}>
          Add category
        </Button>
      </div>

      <Tabs value={section} onValueChange={(value) => selectSection(value as PostType)}>
        <TabsList className="h-11 gap-1 rounded-lg bg-lavender-100 p-1">
          {SECTIONS.map((value) => (
            <TabsTrigger
              key={value}
              value={value}
              className={cn(
                'h-9 rounded-md px-5 text-[14px] font-semibold text-ink-700 data-active:bg-white data-active:text-ink-900 data-active:shadow-sm',
                focusRing,
              )}
            >
              {SECTION_LABEL[value]}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {/* The tabs only switch the section; one list below serves both. */}
      <section aria-label={`${SECTION_LABEL[section]} categories`}>{content}</section>

      <CategoryFormDialog
        open={form !== null}
        onOpenChange={(open) => {
          if (!open) setForm(null);
        }}
        section={section}
        category={form?.mode === 'rename' ? form.category : null}
      />
    </div>
  );
}
