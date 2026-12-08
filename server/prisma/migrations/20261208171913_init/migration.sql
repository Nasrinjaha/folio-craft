-- Case-insensitive emails (site_owner.email, subscriber.email)
CREATE EXTENSION IF NOT EXISTS citext;

-- CreateEnum
CREATE TYPE "Section" AS ENUM ('BLOG', 'JOURNAL');

-- CreateEnum
CREATE TYPE "PostStatus" AS ENUM ('DRAFT', 'PUBLISHED');

-- CreateEnum
CREATE TYPE "BlockType" AS ENUM ('P', 'H2', 'PRE', 'QUOTE', 'IMAGE');

-- CreateEnum
CREATE TYPE "Tone" AS ENUM ('BLUE', 'SKY', 'STEEL');

-- CreateEnum
CREATE TYPE "SubscriberSource" AS ENUM ('BLOG', 'POST', 'ABOUT');

-- CreateTable
CREATE TABLE "site_owner" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "initials" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "tagline" TEXT NOT NULL,
    "intro" TEXT NOT NULL,
    "quote" TEXT,
    "email" CITEXT NOT NULL,
    "photo_media_id" INTEGER,
    "resume_url" TEXT,
    "latest_trip" TEXT,
    "password_hash" TEXT NOT NULL,
    "failed_login_count" INTEGER NOT NULL DEFAULT 0,
    "locked_until" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "site_owner_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_session" (
    "id" SERIAL NOT NULL,
    "owner_id" INTEGER NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "last_used_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "admin_session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "media" (
    "id" SERIAL NOT NULL,
    "cloudinary_public_id" TEXT NOT NULL,
    "secure_url" TEXT NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "format" TEXT NOT NULL,
    "bytes" INTEGER NOT NULL,
    "alt_text" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "media_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "social_link" (
    "id" SERIAL NOT NULL,
    "owner_id" INTEGER NOT NULL,
    "platform" TEXT NOT NULL,
    "handle_or_url" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "social_link_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "profile_fact" (
    "id" SERIAL NOT NULL,
    "owner_id" INTEGER NOT NULL,
    "icon" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "profile_fact_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "story_paragraph" (
    "id" SERIAL NOT NULL,
    "owner_id" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "story_paragraph_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "skill" (
    "id" SERIAL NOT NULL,
    "owner_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "icon" TEXT NOT NULL,
    "tone" "Tone" NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "skill_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project" (
    "id" SERIAL NOT NULL,
    "owner_id" INTEGER NOT NULL,
    "image_media_id" INTEGER,
    "name" TEXT NOT NULL,
    "project_type" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "url" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "project_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "experience" (
    "id" SERIAL NOT NULL,
    "owner_id" INTEGER NOT NULL,
    "role" TEXT NOT NULL,
    "organization" TEXT NOT NULL,
    "start_year" INTEGER NOT NULL,
    "end_year" INTEGER,
    "description" TEXT,
    "is_current" BOOLEAN NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "experience_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "service" (
    "id" SERIAL NOT NULL,
    "owner_id" INTEGER NOT NULL,
    "label" TEXT NOT NULL,
    "icon" TEXT NOT NULL,
    "tone" "Tone" NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "service_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "category" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "section" "Section" NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "post" (
    "id" SERIAL NOT NULL,
    "owner_id" INTEGER NOT NULL,
    "category_id" INTEGER NOT NULL,
    "cover_media_id" INTEGER,
    "slug" TEXT NOT NULL,
    "post_type" "Section" NOT NULL,
    "status" "PostStatus" NOT NULL DEFAULT 'DRAFT',
    "title" TEXT NOT NULL,
    "excerpt" TEXT NOT NULL,
    "published_at" DATE,
    "read_time_min" INTEGER NOT NULL,
    "is_featured" BOOLEAN NOT NULL DEFAULT false,
    "location" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "post_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "post_block" (
    "id" SERIAL NOT NULL,
    "post_id" INTEGER NOT NULL,
    "media_id" INTEGER,
    "position" INTEGER NOT NULL,
    "block_type" "BlockType" NOT NULL,
    "content" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "post_block_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subscriber" (
    "id" SERIAL NOT NULL,
    "owner_id" INTEGER NOT NULL,
    "email" CITEXT NOT NULL,
    "source" "SubscriberSource" NOT NULL,
    "subscribed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "subscriber_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "site_owner_email_key" ON "site_owner"("email");

-- CreateIndex
CREATE INDEX "site_owner_photo_media_id_idx" ON "site_owner"("photo_media_id");

-- CreateIndex
CREATE UNIQUE INDEX "admin_session_token_hash_key" ON "admin_session"("token_hash");

-- CreateIndex
CREATE INDEX "admin_session_owner_id_idx" ON "admin_session"("owner_id");

-- CreateIndex
CREATE INDEX "admin_session_expires_at_idx" ON "admin_session"("expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "media_cloudinary_public_id_key" ON "media"("cloudinary_public_id");

-- CreateIndex
CREATE INDEX "social_link_owner_id_idx" ON "social_link"("owner_id");

-- CreateIndex
CREATE INDEX "profile_fact_owner_id_idx" ON "profile_fact"("owner_id");

-- CreateIndex
CREATE UNIQUE INDEX "story_paragraph_owner_id_position_key" ON "story_paragraph"("owner_id", "position");

-- CreateIndex
CREATE UNIQUE INDEX "skill_name_key" ON "skill"("name");

-- CreateIndex
CREATE INDEX "skill_owner_id_idx" ON "skill"("owner_id");

-- CreateIndex
CREATE INDEX "project_owner_id_idx" ON "project"("owner_id");

-- CreateIndex
CREATE INDEX "project_image_media_id_idx" ON "project"("image_media_id");

-- CreateIndex
CREATE INDEX "experience_owner_id_idx" ON "experience"("owner_id");

-- CreateIndex
CREATE INDEX "service_owner_id_idx" ON "service"("owner_id");

-- CreateIndex
CREATE UNIQUE INDEX "category_id_section_key" ON "category"("id", "section");

-- CreateIndex
CREATE UNIQUE INDEX "category_name_section_key" ON "category"("name", "section");

-- CreateIndex
CREATE UNIQUE INDEX "post_slug_key" ON "post"("slug");

-- CreateIndex
CREATE INDEX "post_status_post_type_published_at_idx" ON "post"("status", "post_type", "published_at" DESC);

-- CreateIndex
CREATE INDEX "post_category_id_post_type_idx" ON "post"("category_id", "post_type");

-- CreateIndex
CREATE INDEX "post_owner_id_idx" ON "post"("owner_id");

-- CreateIndex
CREATE INDEX "post_cover_media_id_idx" ON "post"("cover_media_id");

-- CreateIndex
CREATE INDEX "post_block_media_id_idx" ON "post_block"("media_id");

-- CreateIndex
CREATE UNIQUE INDEX "post_block_post_id_position_key" ON "post_block"("post_id", "position");

-- CreateIndex
CREATE UNIQUE INDEX "subscriber_email_key" ON "subscriber"("email");

-- CreateIndex
CREATE INDEX "subscriber_owner_id_idx" ON "subscriber"("owner_id");

-- AddForeignKey
ALTER TABLE "site_owner" ADD CONSTRAINT "site_owner_photo_media_id_fkey" FOREIGN KEY ("photo_media_id") REFERENCES "media"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_session" ADD CONSTRAINT "admin_session_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "site_owner"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "social_link" ADD CONSTRAINT "social_link_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "site_owner"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_fact" ADD CONSTRAINT "profile_fact_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "site_owner"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "story_paragraph" ADD CONSTRAINT "story_paragraph_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "site_owner"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "skill" ADD CONSTRAINT "skill_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "site_owner"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project" ADD CONSTRAINT "project_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "site_owner"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project" ADD CONSTRAINT "project_image_media_id_fkey" FOREIGN KEY ("image_media_id") REFERENCES "media"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "experience" ADD CONSTRAINT "experience_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "site_owner"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service" ADD CONSTRAINT "service_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "site_owner"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "post" ADD CONSTRAINT "post_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "site_owner"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "post" ADD CONSTRAINT "post_category_id_post_type_fkey" FOREIGN KEY ("category_id", "post_type") REFERENCES "category"("id", "section") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "post" ADD CONSTRAINT "post_cover_media_id_fkey" FOREIGN KEY ("cover_media_id") REFERENCES "media"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "post_block" ADD CONSTRAINT "post_block_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "post"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "post_block" ADD CONSTRAINT "post_block_media_id_fkey" FOREIGN KEY ("media_id") REFERENCES "media"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscriber" ADD CONSTRAINT "subscriber_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "site_owner"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ─── Hand-written: CHECK constraints (see docs/database.md#constraints) ───

ALTER TABLE post
  ADD CONSTRAINT post_read_time_positive       CHECK (read_time_min > 0),
  ADD CONSTRAINT post_location_journal_only    CHECK (location IS NULL OR post_type = 'JOURNAL'),
  ADD CONSTRAINT post_featured_blog_only       CHECK (is_featured = false OR post_type = 'BLOG'),
  ADD CONSTRAINT post_published_has_date       CHECK (status <> 'PUBLISHED' OR published_at IS NOT NULL);

ALTER TABLE post_block
  ADD CONSTRAINT post_block_position_nonneg    CHECK (position >= 0),
  ADD CONSTRAINT post_block_media_iff_image    CHECK ((media_id IS NOT NULL) = (block_type = 'IMAGE')),
  ADD CONSTRAINT post_block_content_required   CHECK (block_type = 'IMAGE' OR content IS NOT NULL);

ALTER TABLE story_paragraph
  ADD CONSTRAINT story_paragraph_position_nonneg CHECK (position >= 0);

ALTER TABLE social_link  ADD CONSTRAINT social_link_sort_nonneg  CHECK (sort_order >= 0);
ALTER TABLE profile_fact ADD CONSTRAINT profile_fact_sort_nonneg CHECK (sort_order >= 0);
ALTER TABLE skill        ADD CONSTRAINT skill_sort_nonneg        CHECK (sort_order >= 0);
ALTER TABLE project      ADD CONSTRAINT project_sort_nonneg      CHECK (sort_order >= 0);
ALTER TABLE service      ADD CONSTRAINT service_sort_nonneg      CHECK (sort_order >= 0);

ALTER TABLE experience
  ADD CONSTRAINT experience_years_order        CHECK (end_year IS NULL OR start_year <= end_year),
  ADD CONSTRAINT experience_current_iff_no_end CHECK ((end_year IS NULL) = is_current);

ALTER TABLE media
  ADD CONSTRAINT media_dimensions_positive     CHECK (width > 0 AND height > 0 AND bytes > 0),
  ADD CONSTRAINT media_format_allowed          CHECK (format IN ('jpg', 'png', 'webp', 'avif'));

ALTER TABLE site_owner
  ADD CONSTRAINT site_owner_failed_login_nonneg CHECK (failed_login_count >= 0);

ALTER TABLE admin_session
  ADD CONSTRAINT admin_session_expires_after_create CHECK (expires_at > created_at);

-- ─── Hand-written: partial index for the home carousel ───

CREATE INDEX post_featured_published_idx
  ON post (published_at DESC)
  WHERE is_featured AND status = 'PUBLISHED';

