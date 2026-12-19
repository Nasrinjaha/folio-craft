// The reusable profile-list pattern (docs/architecture.md#profile-lists): one config per list says
// what differs (model, order column, select, schemas, extra checks); the router factory in
// routes/admin/profile.ts and the service in ./service.ts are written once and read it.
import type { ProfileListName, ValidationIssue } from '@my-portfolio/shared';
import type { ZodType } from 'zod';

import type { Prisma } from '../../generated/prisma/client.js';

export type Db = Prisma.TransactionClient;

/** The Prisma model behind each list; every one has `ownerId`. */
export type ProfileModel =
  'socialLink' | 'profileFact' | 'storyParagraph' | 'skill' | 'project' | 'experience' | 'service';

export interface ProfileListConfig<Row, Item> {
  /** The URL name: /api/v1/admin/<name>. */
  name: ProfileListName;
  model: ProfileModel;
  /** For messages: "skill", "story paragraph". */
  label: string;
  /** The column PUT /order writes; null means the list is sorted automatically (no /order). */
  orderField: 'sortOrder' | 'position' | null;
  /** Display order, also used by GET. */
  orderBy: object;
  /** An explicit allow-list of columns; never ownerId or timestamps. */
  select: object;
  toItem: (row: Row) => Item;
  createSchema: ZodType;
  updateSchema: ZodType;
  /** A column that points at a media library image, checked to exist before writing. */
  mediaField?: 'imageMediaId';
  /** A unique column: a clash becomes 409 CONFLICT with a field error on it. */
  uniqueField?: { field: string; message: string };
  /** Rules that need the stored row too, run on the merged values of a PATCH. */
  validateMerged?: (merged: Item) => ValidationIssue[];
}

/** A list config as the generic service and router see it. */
export type AnyProfileListConfig = ProfileListConfig<unknown, object>;

/**
 * Checks a config's row and item types where it is written, then widens it for the generic
 * service and router. The one cast is safe: the service only passes `toItem` rows it fetched with
 * this same config's `select`.
 */
export function defineList<Row, Item extends object>(
  config: ProfileListConfig<Row, Item>,
): AnyProfileListConfig {
  return {
    ...config,
    toItem: (row) => config.toItem(row as Row),
    validateMerged: config.validateMerged
      ? (merged) => config.validateMerged?.(merged as Item) ?? []
      : undefined,
  };
}
