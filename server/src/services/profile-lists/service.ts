// The one service behind every profile list (docs/api.md#profile-lists). Every query is scoped to
// the owner: an item that isn't theirs is 404 RECORD_NOT_FOUND, the same as a missing one.
import type { ValidationIssue } from '@my-portfolio/shared';

import { Prisma } from '../../generated/prisma/client.js';
import { AppError, ValidationError } from '../../lib/app-error.js';
import { prisma } from '../../lib/prisma.js';
import type { AnyProfileListConfig, Db, ProfileModel } from './config.js';

/**
 * The few delegate methods the service uses, with loose argument types. Prisma's own signatures
 * are generic per model; each call below builds its arguments from the config's `select` and
 * `orderBy`, which are typed with `satisfies Prisma.<Model>Select` where they're written.
 */
interface ListDelegate {
  findMany(args: object): Promise<unknown[]>;
  findFirst(args: object): Promise<unknown>;
  create(args: object): Promise<unknown>;
  update(args: object): Promise<unknown>;
  delete(args: object): Promise<unknown>;
  aggregate(args: object): Promise<{ _max: Record<string, number | null> }>;
}

function delegate(db: Db, model: ProfileModel): ListDelegate {
  return db[model] as unknown as ListDelegate;
}

function notFound(config: AnyProfileListConfig): AppError {
  return new AppError(404, 'RECORD_NOT_FOUND', `That ${config.label} doesn't exist`);
}

function orderMismatch(): AppError {
  return new AppError(409, 'CONFLICT', 'The list changed. Reload and try again.');
}

async function findOwned(
  db: Db,
  config: AnyProfileListConfig,
  ownerId: number,
  id: number,
): Promise<object> {
  const row = await delegate(db, config.model).findFirst({
    where: { id, ownerId },
    select: config.select,
  });
  if (!row) throw notFound(config);
  return config.toItem(row);
}

async function checkMedia(
  db: Db,
  config: AnyProfileListConfig,
  input: Record<string, unknown>,
): Promise<void> {
  if (!config.mediaField) return;
  const mediaId = input[config.mediaField];
  if (typeof mediaId !== 'number') return;
  const media = await db.media.findUnique({ where: { id: mediaId }, select: { id: true } });
  if (!media) {
    throw new ValidationError([
      { path: [config.mediaField], message: 'That image no longer exists' },
    ]);
  }
}

/** A unique clash (P2002) on the config's unique field becomes a field error. */
function mapWriteError(config: AnyProfileListConfig, error: unknown): unknown {
  if (
    config.uniqueField &&
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  ) {
    const details: ValidationIssue[] = [
      { path: [config.uniqueField.field], message: config.uniqueField.message },
    ];
    return new AppError(409, 'CONFLICT', config.uniqueField.message, details);
  }
  return error;
}

async function readList(db: Db, config: AnyProfileListConfig, ownerId: number): Promise<object[]> {
  const rows = await delegate(db, config.model).findMany({
    where: { ownerId },
    select: config.select,
    orderBy: config.orderBy,
  });
  return rows.map(config.toItem);
}

export function listItems(config: AnyProfileListConfig, ownerId: number): Promise<object[]> {
  return readList(prisma, config, ownerId);
}

/** Adds the item at the end of the list (order = current max + 1). */
export async function createItem(
  config: AnyProfileListConfig,
  ownerId: number,
  input: Record<string, unknown>,
): Promise<object> {
  try {
    return await prisma.$transaction(async (tx) => {
      await checkMedia(tx, config, input);
      const data: Record<string, unknown> = { ...input, ownerId };
      if (config.orderField) {
        const { _max } = await delegate(tx, config.model).aggregate({
          where: { ownerId },
          _max: { [config.orderField]: true },
        });
        data[config.orderField] = (_max[config.orderField] ?? -1) + 1;
      }
      const row = await delegate(tx, config.model).create({ data, select: config.select });
      return config.toItem(row);
    });
  } catch (error) {
    throw mapWriteError(config, error);
  }
}

export async function updateItem(
  config: AnyProfileListConfig,
  ownerId: number,
  id: number,
  input: Record<string, unknown>,
): Promise<object> {
  try {
    return await prisma.$transaction(async (tx) => {
      const current = await findOwned(tx, config, ownerId, id);
      if (config.validateMerged) {
        const issues = config.validateMerged({ ...current, ...input });
        if (issues.length > 0) throw new ValidationError(issues);
      }
      await checkMedia(tx, config, input);
      const row = await delegate(tx, config.model).update({
        where: { id },
        data: input,
        select: config.select,
      });
      return config.toItem(row);
    });
  } catch (error) {
    throw mapWriteError(config, error);
  }
}

export async function deleteItem(
  config: AnyProfileListConfig,
  ownerId: number,
  id: number,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await findOwned(tx, config, ownerId, id);
    await delegate(tx, config.model).delete({ where: { id } });
  });
}

/**
 * Saves a new order in one transaction. `ids` must be exactly the owner's items (a list changed in
 * another tab is a 409). Story paragraphs have a unique (owner_id, position) and position >= 0, so
 * positions are first moved past the current maximum, then set to 0..n-1.
 */
export async function reorderItems(
  config: AnyProfileListConfig,
  ownerId: number,
  ids: number[],
): Promise<object[]> {
  const orderField = config.orderField;
  if (!orderField) throw new AppError(404, 'NOT_FOUND', 'This list is sorted automatically');

  return prisma.$transaction(async (tx) => {
    const list = delegate(tx, config.model);
    const owned = (await list.findMany({
      where: { ownerId },
      select: { id: true },
    })) as { id: number }[];
    const ownedIds = new Set(owned.map((row) => row.id));
    if (ownedIds.size !== ids.length || ids.some((id) => !ownedIds.has(id))) {
      throw orderMismatch();
    }

    if (orderField === 'position') {
      const { _max } = await list.aggregate({ where: { ownerId }, _max: { position: true } });
      const offset = (_max.position ?? 0) + 1;
      for (const [index, id] of ids.entries()) {
        await list.update({ where: { id }, data: { position: offset + index } });
      }
    }
    for (const [index, id] of ids.entries()) {
      await list.update({ where: { id }, data: { [orderField]: index } });
    }

    return readList(tx, config, ownerId);
  });
}
