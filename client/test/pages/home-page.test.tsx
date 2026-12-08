import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { vi } from 'vitest';

import { fail, FEATURED_POSTS, JOURNAL_POSTS, ok, PROFILE, ROUTES, stubApi } from '../helpers/api';
import type { Reply } from '../helpers/api';
import { renderApp } from '../helpers/render';

function stubHome(overrides: Partial<Record<keyof typeof ROUTES, Reply | (() => Reply)>> = {}) {
  return stubApi({
    [ROUTES.profile]: overrides.profile ?? ok(PROFILE),
    [ROUTES.featured]: overrides.featured ?? ok(FEATURED_POSTS),
    [ROUTES.journal]: overrides.journal ?? ok(JOURNAL_POSTS),
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Home page with data', () => {
  it('renders the hero, tiles, featured posts and journal stories', async () => {
    stubHome();
    renderApp('/');

    const heading = await screen.findByRole('heading', { level: 1 });
    expect(heading).toHaveTextContent("Hi, I'm Nadia Rahman");
    expect(heading).toHaveTextContent('portfolio.');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByText('Full-stack developer')).toBeInTheDocument();
    expect(screen.getByText('I build calm, fast web apps.')).toBeInTheDocument();

    expect(screen.getByRole('link', { name: /Read the blog/ })).toHaveAttribute('href', '/blog');
    expect(screen.getByRole('link', { name: 'About me' })).toHaveAttribute('href', '/about');

    // Tiles
    expect(screen.getByRole('region', { name: 'About' })).toHaveTextContent('Dhaka');
    const skills = screen.getByRole('region', { name: 'Skills' });
    expect(within(skills).getByText('React')).toBeInTheDocument();
    expect(within(skills).getByText('Postgres')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Services' })).toHaveTextContent('Web apps');

    // Featured carousel and journal
    expect(await screen.findByRole('region', { name: 'Featured posts' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Shipping a portfolio' })).toBeInTheDocument();
    for (const post of JOURNAL_POSTS) {
      expect(screen.getByRole('link', { name: post.title })).toHaveAttribute(
        'href',
        `/posts/${post.slug}`,
      );
    }
    expect(screen.getByText('Kyoto, Japan')).toBeInTheDocument();
    expect(screen.getByText('Sep 1, 2026')).toBeInTheDocument();
  });

  it('builds safe social links', async () => {
    stubHome();
    renderApp('/');

    const socials = await screen.findByRole('list', { name: 'Social links' });
    expect(within(socials).getByRole('link', { name: 'GitHub' })).toHaveAttribute(
      'href',
      'https://github.com/nadia',
    );
    expect(within(socials).getByRole('link', { name: 'LinkedIn' })).toHaveAttribute(
      'href',
      'https://www.linkedin.com/in/nadia-r',
    );
    expect(within(socials).getByRole('link', { name: 'Email' })).toHaveAttribute(
      'href',
      'mailto:hello@example.com',
    );
    // An @handle without a URL is shown, not linked.
    expect(within(socials).getByText('@nadia')).toBeInTheDocument();
    expect(within(socials).queryByRole('link', { name: '@nadia' })).toBeNull();
  });

  it('shows projects, the experience timeline and the contact tile', async () => {
    stubHome();
    renderApp('/');

    const projects = await screen.findByRole('region', { name: 'Projects' });
    expect(within(projects).getByRole('img', { name: 'Shop home page' })).toHaveAttribute(
      'src',
      'https://res.cloudinary.com/demo/shop.webp',
    );
    expect(within(projects).getByRole('link', { name: 'Shop' })).toHaveAttribute(
      'href',
      'https://shop.example.com/',
    );
    expect(within(projects).getByTestId('project-swatch')).toHaveStyle({
      backgroundColor: '#526A91',
    });

    const roles = within(
      within(screen.getByRole('region', { name: 'Experience' })).getByRole('list'),
    )
      .getAllByRole('heading', { level: 3 })
      .map((h) => h.textContent);
    expect(roles).toEqual(['Senior Engineer (current role)', 'Engineer']);
    expect(screen.getByText('2023 — Present')).toBeInTheDocument();

    const contact = screen.getByRole('region', { name: "Let's work together" });
    expect(within(contact).getByRole('link', { name: 'hello@example.com' })).toHaveAttribute(
      'href',
      'mailto:hello@example.com',
    );
  });

  it('sets the page title and meta description', async () => {
    stubHome();
    renderApp('/');

    await screen.findByRole('heading', { level: 1 });
    await waitFor(() => expect(document.title).toBe('Nadia Rahman — Full-stack developer'));
    expect(document.querySelector('meta[name="description"]')).toHaveAttribute(
      'content',
      'I build calm, fast web apps.',
    );
  });

  it('opens a featured post at /posts/:slug', async () => {
    const user = userEvent.setup();
    stubHome();
    const { router } = renderApp('/');

    await user.click(
      await screen.findByRole('button', { name: 'Read article: Shipping a portfolio' }),
    );
    expect(router.state.location.pathname).toBe('/posts/shipping-a-portfolio');
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });
});

describe('Home page loading', () => {
  it('shows skeletons while the requests are pending', () => {
    stubHome({ profile: 'pending', featured: 'pending', journal: 'pending' });
    const { container } = renderApp('/');

    expect(container.querySelectorAll('[aria-busy="true"]').length).toBeGreaterThanOrEqual(4);
    expect(screen.getByText('Loading profile…')).toBeInTheDocument();
    expect(screen.getByText('Loading featured posts…')).toBeInTheDocument();
    expect(screen.getByText('Loading journal stories…')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
    expect(document.title).toBe('Portfolio');
  });
});

describe('Home page errors', () => {
  it('shows a friendly page error when the profile fails, and recovers on retry', async () => {
    const user = userEvent.setup();
    let profileReply: Reply = fail(500, 'INTERNAL_ERROR', 'Something went wrong');
    const fetchMock = stubHome({ profile: () => profileReply });
    renderApp('/');

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent("We couldn't load this page");
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();

    profileReply = ok(PROFILE);
    await user.click(within(alert).getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent('Nadia Rahman');
    const profileCalls = fetchMock.mock.calls.filter(([url]) => String(url).endsWith('/profile'));
    expect(profileCalls).toHaveLength(2);
  });

  it('says the site is not set up yet when there is no profile', async () => {
    stubHome({ profile: fail(404, 'PROFILE_NOT_FOUND', 'Profile not found') });
    renderApp('/');

    expect(await screen.findByRole('alert')).toHaveTextContent("This portfolio isn't set up yet");
  });

  it('keeps the rest of the page when only the journal fails, and retries it', async () => {
    const user = userEvent.setup();
    let journalReply: Reply = fail(500, 'INTERNAL_ERROR', 'Something went wrong');
    stubHome({ journal: () => journalReply });
    renderApp('/');

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent("Couldn't load the journal");
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Skills' })).toBeInTheDocument();

    journalReply = ok(JOURNAL_POSTS);
    await user.click(within(alert).getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('link', { name: 'A week in Kyoto' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('Home page empty states', () => {
  it('hides the carousel without featured posts and tiles with empty lists', async () => {
    stubHome({
      featured: ok([]),
      journal: ok([]),
      profile: ok({ ...PROFILE, skills: [], services: [], projects: [] }),
    });
    renderApp('/');

    await screen.findByRole('heading', { level: 1 });
    await waitFor(() => expect(screen.queryByText('Loading featured posts…')).toBeNull());
    await waitFor(() => expect(screen.queryByText('Loading journal stories…')).toBeNull());

    expect(screen.queryByRole('region', { name: 'Featured posts' })).toBeNull();
    expect(screen.queryByRole('heading', { name: /From my/ })).toBeNull();
    expect(screen.queryByRole('region', { name: 'Skills' })).toBeNull();
    expect(screen.queryByRole('region', { name: 'Services' })).toBeNull();
    expect(screen.queryByRole('region', { name: 'Projects' })).toBeNull();
    // Always shown: About, Experience (has items) and contact.
    expect(screen.getByRole('region', { name: 'About' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: "Let's work together" })).toBeInTheDocument();
  });
});
