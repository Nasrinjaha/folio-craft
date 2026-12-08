import { describe, expect, it } from 'vitest';

import { ApiError } from '@/lib/api';
import { formatDate, formatReadTime, formatYears } from '@/lib/format';
import { FALLBACK_ICON, ICON_NAMES, iconFor } from '@/lib/icon-registry';
import { safeExternalUrl, socialLinkView } from '@/lib/links';
import { shouldRetry } from '@/lib/query-client';

describe('format', () => {
  it('formats calendar dates without a timezone shift', () => {
    expect(formatDate('2026-11-20')).toBe('Nov 20, 2026');
    expect(formatDate('2026-01-01')).toBe('Jan 1, 2026');
    expect(formatDate('not-a-date')).toBe('not-a-date');
  });

  it('formats read time and year ranges', () => {
    expect(formatReadTime(6)).toBe('6 min read');
    expect(formatYears(2022, null, true)).toBe('2022 — Present');
    expect(formatYears(2020, 2023, false)).toBe('2020 — 2023');
    expect(formatYears(2019, 2019, false)).toBe('2019');
  });
});

describe('links', () => {
  it('allows only http, https and mailto URLs', () => {
    expect(safeExternalUrl('https://example.com')).toBe('https://example.com/');
    expect(safeExternalUrl('mailto:a@b.co')).toBe('mailto:a@b.co');
    expect(safeExternalUrl('javascript:alert(1)')).toBeNull();
    expect(safeExternalUrl('data:text/html,hi')).toBeNull();
    expect(safeExternalUrl('not a url')).toBeNull();
    expect(safeExternalUrl(null)).toBeNull();
  });

  it('turns handles into profile URLs and refuses unsafe stored URLs', () => {
    expect(socialLinkView({ id: 1, platform: 'github', handleOrUrl: '@nadia' })).toEqual({
      platform: 'github',
      label: 'GitHub',
      href: 'https://github.com/nadia',
    });
    expect(socialLinkView({ id: 2, platform: 'linkedin', handleOrUrl: 'nadia-r' }).href).toBe(
      'https://www.linkedin.com/in/nadia-r',
    );
    expect(socialLinkView({ id: 3, platform: 'mail', handleOrUrl: 'a@b.co' }).href).toBe(
      'mailto:a@b.co',
    );
    expect(
      socialLinkView({ id: 4, platform: 'mail', handleOrUrl: 'x@y.z?body=<script>' }).href,
    ).toMatch(/^mailto:/);
    expect(socialLinkView({ id: 5, platform: 'at-sign', handleOrUrl: 'nadia' })).toEqual({
      platform: 'at-sign',
      label: '@nadia',
      href: null,
    });
    // A "github" handle can't smuggle a javascript: URL in.
    expect(
      socialLinkView({ id: 6, platform: 'github', handleOrUrl: 'javascript:alert(1)' }).href,
    ).toBe('https://github.com/javascript%3Aalert(1)');
  });
});

describe('icon registry', () => {
  it('maps stored names and falls back for unknown ones', () => {
    expect(ICON_NAMES).toContain('atom');
    expect(iconFor('atom')).not.toBe(FALLBACK_ICON);
    expect(iconFor('no-such-icon')).toBe(FALLBACK_ICON);
    expect(iconFor('constructor')).toBe(FALLBACK_ICON);
  });
});

describe('query retry policy', () => {
  it('retries network and server errors once, never client errors', () => {
    expect(shouldRetry(0, new ApiError(0, 'NETWORK_ERROR', 'x'))).toBe(true);
    expect(shouldRetry(0, new ApiError(503, 'INTERNAL_ERROR', 'x'))).toBe(true);
    expect(shouldRetry(1, new ApiError(503, 'INTERNAL_ERROR', 'x'))).toBe(false);
    expect(shouldRetry(0, new ApiError(404, 'PROFILE_NOT_FOUND', 'x'))).toBe(false);
  });
});
