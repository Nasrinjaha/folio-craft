// Admin profile and profile-list handlers (docs/api.md#profile, #profile-lists). `validate` has
// already parsed params and body, and requireAdmin has set req.owner.
import type { Request, RequestHandler, Response } from 'express';

import type {
  AdminProfile,
  ApiSuccess,
  ProfileItemIdParams,
  ReorderInput,
  UpdateProfileInput,
} from '@my-portfolio/shared';

import { AppError } from '../lib/app-error.js';
import { getAdminProfile, updateAdminProfile } from '../services/admin-profile.js';
import type { AnyProfileListConfig } from '../services/profile-lists/config.js';
import {
  createItem,
  deleteItem,
  listItems,
  reorderItems,
  updateItem,
} from '../services/profile-lists/service.js';

function ownerId(req: Request): number {
  if (!req.owner) throw new AppError(401, 'UNAUTHORIZED', 'Please log in');
  return req.owner.id;
}

function itemId(req: Request): number {
  return (req.params as unknown as ProfileItemIdParams).id;
}

// GET /api/v1/admin/profile
export async function getProfile(
  req: Request,
  res: Response<ApiSuccess<AdminProfile>>,
): Promise<void> {
  res.json({ success: true, data: await getAdminProfile(ownerId(req)) });
}

// PATCH /api/v1/admin/profile
export async function patchProfile(
  req: Request,
  res: Response<ApiSuccess<AdminProfile>>,
): Promise<void> {
  const profile = await updateAdminProfile(ownerId(req), req.body as UpdateProfileInput);
  res.json({ success: true, data: profile });
}

export interface ListHandlers {
  getAll: RequestHandler;
  create: RequestHandler;
  update: RequestHandler;
  remove: RequestHandler;
  reorder: RequestHandler;
}

/** The five handlers of one profile list: /api/v1/admin/<list>. */
export function listHandlers(config: AnyProfileListConfig): ListHandlers {
  return {
    // GET /<list>
    getAll: async (req, res: Response<ApiSuccess<object[]>>) => {
      res.json({ success: true, data: await listItems(config, ownerId(req)) });
    },
    // POST /<list>
    create: async (req, res: Response<ApiSuccess<object>>) => {
      const item = await createItem(config, ownerId(req), req.body as Record<string, unknown>);
      res.status(201).json({ success: true, data: item });
    },
    // PATCH /<list>/:id
    update: async (req, res: Response<ApiSuccess<object>>) => {
      const item = await updateItem(
        config,
        ownerId(req),
        itemId(req),
        req.body as Record<string, unknown>,
      );
      res.json({ success: true, data: item });
    },
    // DELETE /<list>/:id
    remove: async (req, res: Response<ApiSuccess<{ deleted: true }>>) => {
      await deleteItem(config, ownerId(req), itemId(req));
      res.json({ success: true, data: { deleted: true } });
    },
    // PUT /<list>/order
    reorder: async (req, res: Response<ApiSuccess<object[]>>) => {
      const { ids } = req.body as ReorderInput;
      res.json({ success: true, data: await reorderItems(config, ownerId(req), ids) });
    },
  };
}
