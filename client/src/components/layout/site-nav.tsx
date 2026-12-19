// SiteNav: the public top bar (docs/ui.md#sitenav). Light variant only, for now.
import { House, Menu, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation, useMatch } from 'react-router';

import { Button } from '@/components/core/button';
import { IconButton } from '@/components/core/icon-button';
import { Skeleton } from '@/components/ui/skeleton';
import { usePost } from '@/hooks/queries';
import { focusRing } from '@/lib/focus';
import { cn } from '@/lib/utils';

import { SITE_LINKS, useSiteOwner } from './site-brand';
import type { SiteOwner } from './site-brand';

const CTA = { to: '/about', label: "Let's talk" } as const;

const linkBase = cn('rounded-md text-ink-700 transition duration-fast ease-out-soft', focusRing);
const linkIdle = 'font-medium hover:bg-ink-50';
const linkActive = 'bg-lavender-100 font-semibold text-accent-800';

/**
 * The active link's path. On a post page it's the post's own section (Journal → About me,
 * Blog → Blog); usePost reads the same cached query as the page, so this adds no request.
 */
function useActiveLink(pathname: string): string | null {
  const match = useMatch('/posts/:slug');
  const post = usePost(match?.params.slug);
  if (match) {
    if (!post.data) return null;
    return post.data.postType === 'JOURNAL' ? '/about' : '/blog';
  }
  const link = SITE_LINKS.find(({ to }) =>
    to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`),
  );
  return link?.to ?? null;
}

export function SiteNav() {
  const { owner, isPending } = useSiteOwner();
  const { pathname } = useLocation();
  const active = useActiveLink(pathname);
  // The path the menu was opened on: navigating anywhere else closes it, with no effect needed.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpenOn(null);
      buttonRef.current?.focus();
    };
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpenOn(null);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [open]);

  const links = (block: boolean) =>
    SITE_LINKS.map((link) => (
      <Link
        key={link.to}
        to={link.to}
        aria-current={active === link.to ? 'page' : undefined}
        className={cn(
          linkBase,
          block ? 'px-4 py-3 text-base' : 'px-4 py-2 text-sm',
          active === link.to ? linkActive : linkIdle,
        )}
      >
        {link.label}
      </Link>
    ));

  return (
    <div ref={rootRef} className="relative">
      <nav
        aria-label="Main"
        className="flex items-center justify-between gap-4 rounded-xl border border-subtle bg-white/82 py-2 pr-2 pl-3 shadow-sm backdrop-blur-glass"
      >
        <Brand owner={owner} isPending={isPending} />
        <div className="hidden items-center gap-1 nav:flex">{links(false)}</div>
        <div className="hidden nav:block">
          <Button size="sm" href={CTA.to}>
            {CTA.label}
          </Button>
        </div>
        <div className="nav:hidden">
          <IconButton
            ref={buttonRef}
            icon={open ? X : Menu}
            label={open ? 'Close menu' : 'Open menu'}
            variant="soft"
            aria-expanded={open}
            aria-controls={menuId}
            onClick={() => setOpenOn(open ? null : pathname)}
          />
        </div>
      </nav>
      {open ? (
        <div
          id={menuId}
          className="absolute inset-x-0 top-[calc(100%+8px)] z-20 flex animate-fade-up flex-col gap-1 rounded-xl border border-subtle bg-white p-2 shadow-lg nav:hidden"
          // Choosing any link closes the menu, including the page already open.
          onClick={(event) => {
            if ((event.target as Element).closest('a')) setOpenOn(null);
          }}
        >
          {links(true)}
          <div className="mt-2">
            <Button fullWidth href={CTA.to}>
              {CTA.label}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Brand({ owner, isPending }: { owner: SiteOwner | null; isPending: boolean }) {
  return (
    <Link to="/" className={cn('flex min-w-0 items-center gap-3 rounded-md', focusRing)}>
      {isPending ? (
        <>
          <Skeleton className="size-10 shrink-0 rounded-md bg-ink-100" />
          <Skeleton className="h-4 w-28 bg-ink-100" />
          <span className="sr-only">Home</span>
        </>
      ) : (
        <>
          <span
            aria-hidden="true"
            className="grid size-10 shrink-0 place-items-center rounded-md bg-primary-400 text-sm font-extrabold tracking-[-0.02em] text-white"
          >
            {owner ? owner.initials : <House className="size-5" />}
          </span>
          <span className="flex min-w-0 flex-col leading-[1.2]">
            <span className="truncate text-base font-bold tracking-[-0.015em] text-ink-900">
              {owner ? owner.name : 'Home'}
            </span>
            {owner?.role ? (
              <span className="truncate text-[13px] text-ink-500">{owner.role}</span>
            ) : null}
          </span>
        </>
      )}
    </Link>
  );
}
