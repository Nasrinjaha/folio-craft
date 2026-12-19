// Defensive shaping of API data. The API contract is PublicProfile / PostCard (docs/api.md), but the
// UI must not crash if a response arrives empty or partial: missing lists become [], missing nullable
// fields become null, and items too broken to render are dropped.
import type {
  BlockType,
  CategoryWithCount,
  ExperienceItem,
  MediaImage,
  PaginationMeta,
  PostBlockItem,
  PostCard,
  PostDetail,
  ProfileFactItem,
  ProjectItem,
  PublicProfile,
  ServiceItem,
  SkillItem,
  SocialLinkItem,
  StoryParagraphItem,
  Tone,
} from '@my-portfolio/shared';
import { richParagraphSchema } from '@my-portfolio/shared';

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function strOrNull(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function num(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function hasId(value: unknown): value is UnknownRecord & { id: number } {
  return isRecord(value) && typeof value.id === 'number';
}

/** Maps every item that has a numeric `id`; drops the rest. */
function listOf<T>(value: unknown, map: (item: UnknownRecord & { id: number }) => T): T[] {
  return asArray(value).filter(hasId).map(map);
}

const TONES = new Set<Tone>(['BLUE', 'SKY', 'STEEL']);

function tone(value: unknown): Tone {
  return typeof value === 'string' && TONES.has(value as Tone) ? (value as Tone) : 'BLUE';
}

function image(value: unknown): MediaImage | null {
  if (!isRecord(value) || typeof value.secureUrl !== 'string') return null;
  return {
    secureUrl: value.secureUrl,
    width: num(value.width),
    height: num(value.height),
    altText: str(value.altText),
  };
}

/** A usable PublicProfile, or null when there is no profile to show. */
export function normalizeProfile(data: unknown): PublicProfile | null {
  if (!isRecord(data)) return null;
  const name = str(data.name).trim();
  const role = str(data.role).trim();
  if (!name || !role) return null;

  return {
    name,
    initials: str(data.initials).trim() || name.charAt(0).toUpperCase(),
    role,
    tagline: str(data.tagline),
    intro: str(data.intro),
    quote: strOrNull(data.quote),
    email: str(data.email),
    latestTrip: strOrNull(data.latestTrip),
    resumeUrl: strOrNull(data.resumeUrl),
    photo: image(data.photo),
    socialLinks: listOf<SocialLinkItem>(data.socialLinks, (item) => ({
      id: item.id,
      platform: str(item.platform),
      handleOrUrl: str(item.handleOrUrl),
    })).filter((link) => link.handleOrUrl.trim() !== ''),
    facts: listOf<ProfileFactItem>(data.facts, (item) => ({
      id: item.id,
      icon: str(item.icon),
      label: str(item.label),
      value: str(item.value),
    })),
    storyParagraphs: listOf<StoryParagraphItem>(data.storyParagraphs, (item) => ({
      id: item.id,
      content: str(item.content),
    })),
    skills: listOf<SkillItem>(data.skills, (item) => ({
      id: item.id,
      name: str(item.name),
      icon: str(item.icon),
      tone: tone(item.tone),
    })),
    projects: listOf<ProjectItem>(data.projects, (item) => ({
      id: item.id,
      name: str(item.name),
      projectType: str(item.projectType),
      color: str(item.color),
      url: strOrNull(item.url),
      image: image(item.image),
    })),
    experiences: listOf<ExperienceItem>(data.experiences, (item) => ({
      id: item.id,
      role: str(item.role),
      organization: str(item.organization),
      startYear: num(item.startYear),
      endYear: typeof item.endYear === 'number' ? item.endYear : null,
      description: strOrNull(item.description),
      isCurrent: item.isCurrent === true,
    })),
    services: listOf<ServiceItem>(data.services, (item) => ({
      id: item.id,
      label: str(item.label),
      icon: str(item.icon),
      tone: tone(item.tone),
    })),
  };
}

function post(item: UnknownRecord & { id: number }): PostCard | null {
  const slug = str(item.slug);
  const title = str(item.title);
  const category = item.category;
  if (!slug || !title || !isRecord(category) || typeof category.name !== 'string') return null;

  return {
    id: item.id,
    slug,
    title,
    excerpt: str(item.excerpt),
    postType: item.postType === 'JOURNAL' ? 'JOURNAL' : 'BLOG',
    publishedAt: str(item.publishedAt),
    readTimeMin: num(item.readTimeMin, 1),
    isFeatured: item.isFeatured === true,
    location: strOrNull(item.location),
    category: { id: num(category.id), name: category.name },
    cover: image(item.cover),
  };
}

/** The renderable posts in a list response; [] when the response isn't a list. */
export function normalizePosts(data: unknown): PostCard[] {
  return asArray(data)
    .filter(hasId)
    .flatMap((item) => {
      const card = post(item);
      return card ? [card] : [];
    });
}

/** The renderable categories in a list response; [] when the response isn't a list. */
export function normalizeCategories(data: unknown): CategoryWithCount[] {
  return asArray(data)
    .filter(hasId)
    .flatMap((item) => {
      const name = str(item.name).trim();
      if (!name) return [];
      return [
        {
          id: item.id,
          name,
          section: item.section === 'JOURNAL' ? 'JOURNAL' : 'BLOG',
          postCount: num(item.postCount),
        } satisfies CategoryWithCount,
      ];
    });
}

/** Pagination meta, falling back to "everything on this page" if the server left it out. */
export function normalizeMeta(
  meta: unknown,
  fallback: { page: number; limit: number; count: number },
): PaginationMeta {
  if (!isRecord(meta)) {
    return { page: fallback.page, limit: fallback.limit, total: fallback.count };
  }
  return {
    page: Math.max(1, num(meta.page, fallback.page)),
    limit: Math.max(1, num(meta.limit, fallback.limit)),
    total: Math.max(0, num(meta.total, fallback.count)),
  };
}

const BLOCK_TYPES = new Set<BlockType>(['P', 'H2', 'PRE', 'QUOTE', 'MD', 'IMAGE']);

function block(item: UnknownRecord & { id: number }): PostBlockItem | null {
  const blockType = item.blockType;
  if (typeof blockType !== 'string' || !BLOCK_TYPES.has(blockType as BlockType)) return null;
  const type = blockType as BlockType;
  const content = strOrNull(item.content);

  if (type === 'IMAGE') {
    const media = image(item.media);
    return media
      ? { id: item.id, blockType: type, content: content?.trim() || null, rich: null, media }
      : null;
  }
  // Formatting that doesn't match the format is ignored: the plain `content` is shown instead.
  const parsed = type === 'P' ? richParagraphSchema.safeParse(item.rich) : null;
  const rich = parsed?.success ? parsed.data : null;
  // Text blocks keep their whitespace (PRE needs it) but must have something to show.
  if (!content || content.trim() === '') return null;
  return { id: item.id, blockType: type, content, rich, media: null };
}

/** A usable PostDetail, or null when there is no post to show. Broken blocks are dropped. */
export function normalizePostDetail(data: unknown): PostDetail | null {
  if (!hasId(data)) return null;
  const card = post(data);
  if (!card) return null;
  const blocks = listOf(data.blocks, block).filter((item): item is PostBlockItem => item !== null);
  return { ...card, blocks };
}
