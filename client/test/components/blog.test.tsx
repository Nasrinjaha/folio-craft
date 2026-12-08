import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { BlogCard } from '@/components/blog/blog-card';
import { FeaturedCarousel } from '@/components/blog/featured-carousel';
import type { FeaturedPost } from '@/components/blog/featured-carousel';
import { StoryCard } from '@/components/blog/story-card';

import { renderWithRouter } from '../helpers/render';

const POSTS: FeaturedPost[] = [
  {
    slug: 'one',
    title: 'Post one',
    excerpt: 'First.',
    category: 'Engineering',
    date: 'Nov 20, 2026',
  },
  { slug: 'two', title: 'Post two', excerpt: 'Second.', category: 'Design', date: 'Nov 10, 2026' },
  { slug: 'three', title: 'Post three', excerpt: 'Third.', category: 'Notes', date: 'Oct 1, 2026' },
];

function currentDot(): string | null {
  const dot = screen
    .getAllByRole('button', { name: /^Slide \d$/ })
    .find((button) => button.getAttribute('aria-current') === 'true');
  return dot?.getAttribute('aria-label') ?? null;
}

describe('BlogCard', () => {
  it('renders an article whose title links to the post', () => {
    renderWithRouter(
      <BlogCard
        title="Shipping a portfolio"
        excerpt="What I learned."
        date="Nov 20, 2026"
        category="Engineering"
        readTime="6 min read"
        href="/blog/shipping-a-portfolio"
      />,
    );
    expect(screen.getByRole('article')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Shipping a portfolio' })).toHaveAttribute(
      'href',
      '/blog/shipping-a-portfolio',
    );
    expect(screen.getByText('Engineering')).toBeInTheDocument();
    expect(screen.getByText('Nov 20, 2026 · 6 min read')).toBeInTheDocument();
  });

  it('renders the image with an empty alt (it repeats the title)', () => {
    const { container } = renderWithRouter(
      <BlogCard
        title="T"
        excerpt="E"
        date="D"
        category="C"
        readTime="1 min read"
        href="/t"
        image={{ src: 'https://res.cloudinary.com/demo/t.webp' }}
      />,
    );
    expect(container.querySelector('img')).toHaveAttribute('alt', '');
  });
});

describe('StoryCard', () => {
  it('renders kind, location, date, read time and the title link', () => {
    renderWithRouter(
      <StoryCard
        title="A week in Kyoto"
        excerpt="Temples and rain."
        date="Sep 1, 2026"
        kind="Travel"
        location="Kyoto, Japan"
        readTime="4 min read"
        href="/journal/a-week-in-kyoto"
      />,
    );
    expect(screen.getByRole('link', { name: 'A week in Kyoto' })).toHaveAttribute(
      'href',
      '/journal/a-week-in-kyoto',
    );
    expect(screen.getByText('Travel')).toBeInTheDocument();
    expect(screen.getByText('Kyoto, Japan')).toBeInTheDocument();
    expect(screen.getByText('4 min read')).toBeInTheDocument();
  });

  it('leaves the location out when there is none', () => {
    renderWithRouter(
      <StoryCard
        title="T"
        excerpt="E"
        date="Sep 1, 2026"
        kind="Stories"
        readTime="2 min read"
        href="/t"
      />,
    );
    expect(screen.queryByText('Kyoto, Japan')).toBeNull();
    expect(screen.getByText('Sep 1, 2026')).toBeInTheDocument();
  });
});

describe('FeaturedCarousel', () => {
  it('renders a labelled carousel with one dot per post, the first current', () => {
    render(<FeaturedCarousel posts={POSTS} onOpen={() => {}} autoPlay={0} />);
    const carousel = screen.getByRole('region', { name: 'Featured posts' });
    expect(carousel).toHaveAttribute('aria-roledescription', 'carousel');
    expect(screen.getAllByRole('button', { name: /^Slide \d$/ })).toHaveLength(3);
    expect(currentDot()).toBe('Slide 1');
  });

  it('moves with the arrow keys and loops at both ends', async () => {
    const user = userEvent.setup();
    render(<FeaturedCarousel posts={POSTS} onOpen={() => {}} autoPlay={0} />);

    await user.tab(); // focus moves into the carousel (the visible "Read article" button)
    await user.keyboard('{ArrowRight}');
    expect(currentDot()).toBe('Slide 2');
    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(currentDot()).toBe('Slide 1');
    await user.keyboard('{ArrowLeft}');
    expect(currentDot()).toBe('Slide 3');
  });

  it('moves with the Previous, Next and dot buttons', async () => {
    const user = userEvent.setup();
    render(<FeaturedCarousel posts={POSTS} onOpen={() => {}} autoPlay={0} />);

    await user.click(screen.getByRole('button', { name: 'Next slide' }));
    expect(currentDot()).toBe('Slide 2');
    await user.click(screen.getByRole('button', { name: 'Previous slide' }));
    await user.click(screen.getByRole('button', { name: 'Previous slide' }));
    expect(currentDot()).toBe('Slide 3');
    await user.click(screen.getByRole('button', { name: 'Slide 2' }));
    expect(currentDot()).toBe('Slide 2');
  });

  it('makes hidden slides inert, so Tab and screen readers skip them', async () => {
    const user = userEvent.setup();
    render(<FeaturedCarousel posts={POSTS} onOpen={() => {}} autoPlay={0} />);

    const slides = screen.getAllByRole('group', { hidden: true });
    expect(slides.map((slide) => slide.hasAttribute('inert'))).toEqual([false, true, true]);

    await user.keyboard('{ArrowRight}'); // no focus inside yet: nothing happens
    await user.click(screen.getByRole('button', { name: 'Next slide' }));
    expect(slides.map((slide) => slide.hasAttribute('inert'))).toEqual([true, false, true]);
  });

  it('calls onOpen with the slug of the current post', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    render(<FeaturedCarousel posts={POSTS} onOpen={onOpen} autoPlay={0} />);

    await user.click(screen.getByRole('button', { name: 'Read article: Post one' }));
    expect(onOpen).toHaveBeenCalledWith('one');
  });

  it('autoplays, and pauses while focus is inside', () => {
    vi.useFakeTimers();
    render(<FeaturedCarousel posts={POSTS} onOpen={() => {}} autoPlay={1000} />);

    act(() => vi.advanceTimersByTime(1000));
    expect(currentDot()).toBe('Slide 2');

    fireEvent.focus(screen.getByRole('button', { name: 'Next slide' }));
    act(() => vi.advanceTimersByTime(3000));
    expect(currentDot()).toBe('Slide 2');
  });

  it('does not autoplay with a single post', () => {
    vi.useFakeTimers();
    render(<FeaturedCarousel posts={POSTS.slice(0, 1)} onOpen={() => {}} autoPlay={1000} />);
    act(() => vi.advanceTimersByTime(5000));
    expect(currentDot()).toBe('Slide 1');
  });

  it('does not autoplay when reduced motion is requested', () => {
    vi.useFakeTimers();
    const matchMedia = vi.fn().mockReturnValue({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    vi.stubGlobal('matchMedia', matchMedia);
    try {
      render(<FeaturedCarousel posts={POSTS} onOpen={() => {}} autoPlay={1000} />);
      act(() => vi.advanceTimersByTime(5000));
      expect(currentDot()).toBe('Slide 1');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('renders nothing without posts', () => {
    const { container } = render(<FeaturedCarousel posts={[]} onOpen={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });
});
