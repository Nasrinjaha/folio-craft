// Public post routes. `validate` has already replaced req.query / req.params with parsed values.
import type { Request, Response } from 'express';

import type {
  ApiSuccess,
  ListPostsQuery,
  PostCard,
  PostDetail,
  PostSlugParams,
} from '@my-portfolio/shared';

import { getPublishedPost, getRelatedPosts, listPublishedPosts } from '../services/posts.js';

// GET /api/v1/posts
export async function listPosts(
  req: Request,
  res: Response<ApiSuccess<PostCard[]>>,
): Promise<void> {
  const { posts, meta } = await listPublishedPosts(req.query as unknown as ListPostsQuery);
  res.json({ success: true, data: posts, meta });
}

// GET /api/v1/posts/:slug
export async function getPost(req: Request, res: Response<ApiSuccess<PostDetail>>): Promise<void> {
  const { slug } = req.params as PostSlugParams;
  res.json({ success: true, data: await getPublishedPost(slug) });
}

// GET /api/v1/posts/:slug/related
export async function getRelated(
  req: Request,
  res: Response<ApiSuccess<PostCard[]>>,
): Promise<void> {
  const { slug } = req.params as PostSlugParams;
  res.json({ success: true, data: await getRelatedPosts(slug) });
}
