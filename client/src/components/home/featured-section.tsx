import { useNavigate } from 'react-router';

import type { PostCard } from '@my-portfolio/shared';

import { FeaturedCarousel } from '@/components/blog/featured-carousel';
import { formatDate } from '@/lib/format';

export interface FeaturedSectionProps {
  posts: PostCard[];
}

export function FeaturedSection({ posts }: FeaturedSectionProps) {
  const navigate = useNavigate();
  return (
    <div className="col-span-full">
      <FeaturedCarousel
        posts={posts.map((post) => ({
          slug: post.slug,
          title: post.title,
          excerpt: post.excerpt,
          category: post.category.name,
          date: formatDate(post.publishedAt),
          image: post.cover ? { src: post.cover.secureUrl } : null,
        }))}
        onOpen={(slug) => navigate(`/posts/${slug}`)}
      />
    </div>
  );
}
