// Admin post routes. `validate` has already replaced req.query / req.params / req.body with parsed
// values, and requireAdmin has set req.owner.
import type { Request, Response } from 'express';

import type {
  AdminPostBlock,
  AdminPostDetail,
  AdminPostListItem,
  ApiSuccess,
  CreatePostInput,
  ListAdminPostsQuery,
  PostIdParams,
  ReplaceBlocksInput,
  UpdatePostInput,
} from '@my-portfolio/shared';

import { AppError } from '../lib/app-error.js';
import {
  createAdminPost,
  deleteAdminPost,
  getAdminPost,
  listAdminPosts,
  replaceAdminPostBlocks,
  updateAdminPost,
} from '../services/admin-posts.js';

function ownerId(req: Request): number {
  if (!req.owner) throw new AppError(401, 'UNAUTHORIZED', 'Please log in');
  return req.owner.id;
}

function postId(req: Request): number {
  return (req.params as unknown as PostIdParams).id;
}

// GET /api/v1/admin/posts
export async function getPosts(
  req: Request,
  res: Response<ApiSuccess<AdminPostListItem[]>>,
): Promise<void> {
  const { posts, meta } = await listAdminPosts(
    ownerId(req),
    req.query as unknown as ListAdminPostsQuery,
  );
  res.json({ success: true, data: posts, meta });
}

// GET /api/v1/admin/posts/:id
export async function getPost(
  req: Request,
  res: Response<ApiSuccess<AdminPostDetail>>,
): Promise<void> {
  res.json({ success: true, data: await getAdminPost(ownerId(req), postId(req)) });
}

// POST /api/v1/admin/posts
export async function postPost(
  req: Request,
  res: Response<ApiSuccess<AdminPostDetail>>,
): Promise<void> {
  const post = await createAdminPost(ownerId(req), req.body as CreatePostInput);
  res.status(201).json({ success: true, data: post });
}

// PATCH /api/v1/admin/posts/:id
export async function patchPost(
  req: Request,
  res: Response<ApiSuccess<AdminPostDetail>>,
): Promise<void> {
  const post = await updateAdminPost(ownerId(req), postId(req), req.body as UpdatePostInput);
  res.json({ success: true, data: post });
}

// PUT /api/v1/admin/posts/:id/blocks
export async function putBlocks(
  req: Request,
  res: Response<ApiSuccess<AdminPostBlock[]>>,
): Promise<void> {
  const { blocks } = req.body as ReplaceBlocksInput;
  res.json({
    success: true,
    data: await replaceAdminPostBlocks(ownerId(req), postId(req), blocks),
  });
}

// DELETE /api/v1/admin/posts/:id
export async function deletePost(
  req: Request,
  res: Response<ApiSuccess<{ deleted: true }>>,
): Promise<void> {
  await deleteAdminPost(ownerId(req), postId(req));
  res.json({ success: true, data: { deleted: true } });
}
