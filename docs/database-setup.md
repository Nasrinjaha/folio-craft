# লোকাল ডাটাবেস সেটআপ: pgAdmin + Prisma মাইগ্রেশন

এই গাইডে ধাপে ধাপে দেখানো হয়েছে কীভাবে নিজের কম্পিউটারে PostgreSQL ডাটাবেস বানাবেন (pgAdmin দিয়ে), তারপর Prisma দিয়ে পুরো স্কিমা (১৪টা টেবিল) মাইগ্রেট করবেন।

ডাটা মডেল, ডিলিট রুল আর কনস্ট্রেইন্টের পুরো ব্যাখ্যা আছে [database.md](database.md)-এ। এই গাইড শুধু **কীভাবে বানাতে হয়** সেটা দেখায়। দুটোর মধ্যে অমিল দেখলে database.md-কে সঠিক ধরুন।

> কমান্ড, কোড আর ফাইলের নাম ইংরেজিতেই রাখা হয়েছে, কারণ সেগুলো হুবহু টাইপ করতে হবে।

---

## ধাপ ০: যা যা লাগবে

| জিনিস | ভার্সন | কেন |
| --- | --- | --- |
| Node.js | ২২ বা তার বেশি | রুট `package.json`-এ `engines.node >= 22` দেওয়া আছে |
| PostgreSQL | ১৩ বা তার বেশি (সর্বশেষটা নেওয়াই ভালো) | ডাটাবেস। ১৩ থেকে `citext` এক্সটেনশন "trusted", তাই সুপারইউজার ছাড়াই চালু করা যায় |
| pgAdmin 4 | PostgreSQL ইনস্টলারের সাথেই আসে | ডাটাবেস দেখা ও পরিচালনার জন্য গ্রাফিক্যাল টুল |
| Prisma | ৭ (প্রজেক্টে `7.10.x` ইনস্টল করা) | স্কিমা, মাইগ্রেশন আর টাইপ-সেফ কুয়েরি |

প্রজেক্টে আগে থেকেই যা আছে:

- `server/prisma.config.ts`: `DATABASE_URL` এখান থেকে পড়া হয় (Prisma 7-এ URL আর `schema.prisma`-তে থাকে না)।
- `server/prisma/schema.prisma`: এখনো খালি, শুধু generator আর datasource আছে। ধাপ ৫-এ এটা পূরণ করবেন।
- `server/package.json`-এর স্ক্রিপ্ট: `db:migrate` (`prisma migrate dev`), `db:generate`, `db:deploy`, `db:studio`।

---

## ধাপ ১: PostgreSQL আর pgAdmin ইনস্টল করা

1. postgresql.org থেকে Windows-এর ইনস্টলার (EDB) নামান।
2. ইনস্টলের সময় এই কম্পোনেন্টগুলো টিক দেওয়া রাখুন: **PostgreSQL Server**, **pgAdmin 4**, **Command Line Tools**।
3. `postgres` সুপারইউজারের জন্য একটা পাসওয়ার্ড চাইবে। এটা **মনে রাখুন**, pgAdmin-এ ঢুকতে লাগবে।
4. পোর্ট ডিফল্ট `5432` রাখুন।
5. শেষে Stack Builder চালু করতে চাইলে বাদ দিতে পারেন, দরকার নেই।

ইনস্টল ঠিক হয়েছে কি না দেখতে টার্মিনালে:

```powershell
psql --version
```

---

## ধাপ ২: pgAdmin-এ সার্ভারের সাথে যুক্ত হওয়া

1. **pgAdmin 4** খুলুন। প্রথমবার একটা master password চাইতে পারে (এটা pgAdmin-এর নিজের, ডাটাবেসের না)।
2. বাঁ পাশের **Servers**-এ ক্লিক করুন। ইনস্টলার সাধারণত **PostgreSQL 1x** নামে একটা সার্ভার আগেই যোগ করে রাখে। ক্লিক করলে `postgres`-এর পাসওয়ার্ড চাইবে।
3. না থাকলে: **Servers → ডান ক্লিক → Register → Server**
   - **General → Name:** `Local`
   - **Connection → Host:** `localhost`, **Port:** `5432`, **Username:** `postgres`, **Password:** ইনস্টলের সময়ের পাসওয়ার্ড
   - **Save**

---

## ধাপ ৩: অ্যাপের জন্য আলাদা ইউজার (Role) বানানো

অ্যাপ `postgres` সুপারইউজার দিয়ে চালানো ঠিক না। তাই একটা আলাদা ইউজার বানাবো।

1. সার্ভারের নিচে **Login/Group Roles → ডান ক্লিক → Create → Login/Group Role…**
2. **General → Name:** `portfolio_app`
3. **Definition → Password:** একটা শক্ত পাসওয়ার্ড দিন (এটা `.env`-এ লাগবে)।
4. **Privileges** ট্যাবে:
   - **Can login?** → চালু
   - **Create databases?** → চালু (কেন, নিচে দেখুন)
   - **Superuser?** → বন্ধ
5. **Save**

> **Create databases কেন লাগবে?** `prisma migrate dev` চালানোর সময় Prisma কিছুক্ষণের জন্য একটা **shadow database** বানায়। সেখানে সব মাইগ্রেশন চালিয়ে দেখে স্কিমায় কোনো গরমিল আছে কি না, তারপর সেটা মুছে ফেলে। এই অনুমতি না থাকলে `P3014` এরর আসে। এটা শুধু লোকাল ডেভেলপমেন্টের জন্য; প্রোডাকশনে `migrate deploy` চলে, সেখানে shadow database লাগে না।

একই কাজ Query Tool দিয়েও করা যায় (**Tools → Query Tool**, `postgres` ডাটাবেসে):

```sql
CREATE ROLE portfolio_app WITH LOGIN CREATEDB PASSWORD 'এখানে-শক্ত-পাসওয়ার্ড';
```

---

## ধাপ ৪: ডাটাবেস বানানো

1. **Databases → ডান ক্লিক → Create → Database…**
2. **General → Database:** `my_portfolio`
3. **General → Owner:** `portfolio_app`
4. **Definition → Encoding:** `UTF8` (ডিফল্ট)
5. **Save**

অথবা Query Tool-এ:

```sql
CREATE DATABASE my_portfolio OWNER portfolio_app ENCODING 'UTF8';
```

> **টেবিল এখানে নিজে হাতে বানাবেন না।** pgAdmin-এ শুধু ইউজার আর খালি ডাটাবেস বানানো হলো। সব টেবিল, enum, ইনডেক্স আর কনস্ট্রেইন্ট Prisma মাইগ্রেশন দিয়ে বানানো হবে, যাতে সবকিছু কোডে লেখা থাকে আর অন্য কম্পিউটারে (বা প্রোডাকশনে) হুবহু একই ডাটাবেস বানানো যায়।

`citext` এক্সটেনশনও (বড়-ছোট হাতের অক্ষর না মেনে ইমেইল তুলনা করার জন্য) মাইগ্রেশনের ভেতরেই চালু করা হবে (ধাপ ৭)। আলাদা করে কিছু করতে হবে না।

---

## ধাপ ৫: `.env` ফাইল সেট করা

1. `server/.env.example` কপি করে `server/.env` বানান:

   ```powershell
   cd server
   Copy-Item .env.example .env
   ```

2. `server/.env`-এ `DATABASE_URL` বদলে দিন:

   ```env
   DATABASE_URL="postgresql://portfolio_app:এখানে-শক্ত-পাসওয়ার্ড@localhost:5432/my_portfolio?schema=public"
   ```

   গঠনটা হলো: `postgresql://<ইউজার>:<পাসওয়ার্ড>@<হোস্ট>:<পোর্ট>/<ডাটাবেস>?schema=public`

> **পাসওয়ার্ডে বিশেষ চিহ্ন থাকলে** (`@`, `#`, `/`, `:`, `%` ইত্যাদি) সেগুলো URL-encode করতে হবে। যেমন `@` → `%40`, `#` → `%23`। নইলে Prisma ভুল জায়গায় URL কেটে ফেলবে।

> `.env` ফাইল `.gitignore`-এ আছে, তাই git-এ যাবে না। কখনো কমিট করবেন না। (বিস্তারিত: [security.md](security.md))

---

## ধাপ ৬: `schema.prisma` লেখা

`server/prisma/schema.prisma` ফাইলের পুরো লেখা নিচের মতো করে দিন। এটা [database.md](database.md)-এর ER ডায়াগ্রাম আর নিয়মগুলো হুবহু মেনে লেখা।

নামকরণের নিয়ম:

- Prisma মডেল PascalCase (`PostBlock`), ফিল্ড camelCase (`readTimeMin`)।
- ডাটাবেসে টেবিল আর কলাম snake_case (`post_block`, `read_time_min`)। এজন্য `@@map` আর `@map` ব্যবহার করা হয়েছে।
- প্রতিটা টেবিলে `id` (প্রাইমারি কী), `created_at` আর `updated_at` আছে।

```prisma
// Prisma schema: https://pris.ly/d/prisma-schema
// Data model and rules: docs/database.md

generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
}

datasource db {
  provider = "postgresql"
}

// ─── Enums ──────────────────────────────────────────────

/// Used by both Post.postType and Category.section, so the composite
/// foreign key post(category_id, post_type) → category(id, section) type-checks.
enum Section {
  BLOG
  JOURNAL
}

enum PostStatus {
  DRAFT
  PUBLISHED
}

enum BlockType {
  P
  H2
  PRE
  QUOTE
  MD
  IMAGE
}

enum Tone {
  BLUE
  SKY
  STEEL
}

enum SubscriberSource {
  BLOG
  POST
  ABOUT
}

// ─── Owner and auth ─────────────────────────────────────

model SiteOwner {
  id               Int       @id @default(autoincrement())
  name             String
  initials         String
  role             String
  tagline          String
  intro            String
  quote            String?
  email            String    @unique @db.Citext
  photoMediaId     Int?      @map("photo_media_id")
  resumeUrl        String?   @map("resume_url")
  latestTrip       String?   @map("latest_trip")
  passwordHash     String    @map("password_hash")
  failedLoginCount Int       @default(0) @map("failed_login_count")
  lockedUntil      DateTime? @map("locked_until") @db.Timestamptz(6)
  createdAt        DateTime  @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt        DateTime  @updatedAt @map("updated_at") @db.Timestamptz(6)

  photo           Media?           @relation(fields: [photoMediaId], references: [id], onDelete: SetNull)
  sessions        AdminSession[]
  socialLinks     SocialLink[]
  profileFacts    ProfileFact[]
  storyParagraphs StoryParagraph[]
  skills          Skill[]
  projects        Project[]
  experiences     Experience[]
  services        Service[]
  posts           Post[]
  subscribers     Subscriber[]

  @@index([photoMediaId])
  @@map("site_owner")
}

model AdminSession {
  id         Int      @id @default(autoincrement())
  ownerId    Int      @map("owner_id")
  tokenHash  String   @unique @map("token_hash")
  expiresAt  DateTime @map("expires_at") @db.Timestamptz(6)
  lastUsedAt DateTime @default(now()) @map("last_used_at") @db.Timestamptz(6)
  ipAddress  String?  @map("ip_address")
  userAgent  String?  @map("user_agent")
  createdAt  DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt  DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  owner SiteOwner @relation(fields: [ownerId], references: [id], onDelete: Cascade)

  @@index([ownerId])
  @@index([expiresAt])
  @@map("admin_session")
}

model Media {
  id                 Int      @id @default(autoincrement())
  cloudinaryPublicId String   @unique @map("cloudinary_public_id")
  secureUrl          String   @map("secure_url")
  width              Int
  height             Int
  format             String
  bytes              Int
  altText            String   @map("alt_text")
  createdAt          DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt          DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  ownerPhotos   SiteOwner[]
  postCovers    Post[]
  projectImages Project[]
  postBlocks    PostBlock[]

  @@map("media")
}

// ─── Profile lists ──────────────────────────────────────

model SocialLink {
  id          Int      @id @default(autoincrement())
  ownerId     Int      @map("owner_id")
  platform    String
  handleOrUrl String   @map("handle_or_url")
  sortOrder   Int      @default(0) @map("sort_order")
  createdAt   DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt   DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  owner SiteOwner @relation(fields: [ownerId], references: [id], onDelete: Restrict)

  @@index([ownerId])
  @@map("social_link")
}

model ProfileFact {
  id        Int      @id @default(autoincrement())
  ownerId   Int      @map("owner_id")
  icon      String
  label     String
  value     String
  sortOrder Int      @default(0) @map("sort_order")
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  owner SiteOwner @relation(fields: [ownerId], references: [id], onDelete: Restrict)

  @@index([ownerId])
  @@map("profile_fact")
}

model StoryParagraph {
  id        Int      @id @default(autoincrement())
  ownerId   Int      @map("owner_id")
  position  Int
  content   String
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  owner SiteOwner @relation(fields: [ownerId], references: [id], onDelete: Restrict)

  @@unique([ownerId, position])
  @@map("story_paragraph")
}

model Skill {
  id        Int      @id @default(autoincrement())
  ownerId   Int      @map("owner_id")
  name      String   @unique
  icon      String
  tone      Tone
  sortOrder Int      @default(0) @map("sort_order")
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  owner SiteOwner @relation(fields: [ownerId], references: [id], onDelete: Restrict)

  @@index([ownerId])
  @@map("skill")
}

model Project {
  id           Int      @id @default(autoincrement())
  ownerId      Int      @map("owner_id")
  imageMediaId Int?     @map("image_media_id")
  name         String
  projectType  String   @map("project_type")
  color        String
  url          String?
  sortOrder    Int      @default(0) @map("sort_order")
  createdAt    DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt    DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  owner SiteOwner @relation(fields: [ownerId], references: [id], onDelete: Restrict)
  image Media?    @relation(fields: [imageMediaId], references: [id], onDelete: SetNull)

  @@index([ownerId])
  @@index([imageMediaId])
  @@map("project")
}

model Experience {
  id           Int      @id @default(autoincrement())
  ownerId      Int      @map("owner_id")
  role         String
  organization String
  startYear    Int      @map("start_year")
  endYear      Int?     @map("end_year")
  description  String?
  isCurrent    Boolean  @map("is_current")
  createdAt    DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt    DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  owner SiteOwner @relation(fields: [ownerId], references: [id], onDelete: Restrict)

  @@index([ownerId])
  @@map("experience")
}

model Service {
  id        Int      @id @default(autoincrement())
  ownerId   Int      @map("owner_id")
  label     String
  icon      String
  tone      Tone
  sortOrder Int      @default(0) @map("sort_order")
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  owner SiteOwner @relation(fields: [ownerId], references: [id], onDelete: Restrict)

  @@index([ownerId])
  @@map("service")
}

// ─── Writing ────────────────────────────────────────────

model Category {
  id        Int      @id @default(autoincrement())
  name      String
  section   Section
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  posts Post[]

  @@unique([id, section]) // target of the composite FK from post
  @@unique([name, section])
  @@map("category")
}

model Post {
  id           Int        @id @default(autoincrement())
  ownerId      Int        @map("owner_id")
  categoryId   Int        @map("category_id")
  coverMediaId Int?       @map("cover_media_id")
  slug         String     @unique
  postType     Section    @map("post_type")
  status       PostStatus @default(DRAFT)
  title        String
  excerpt      String
  publishedAt  DateTime?  @map("published_at") @db.Date
  readTimeMin  Int        @map("read_time_min")
  isFeatured   Boolean    @default(false) @map("is_featured")
  location     String?
  createdAt    DateTime   @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt    DateTime   @updatedAt @map("updated_at") @db.Timestamptz(6)

  owner    SiteOwner   @relation(fields: [ownerId], references: [id], onDelete: Restrict)
  // Composite FK: a post's type must match its category's section.
  category Category    @relation(fields: [categoryId, postType], references: [id, section], onDelete: Restrict, onUpdate: Restrict)
  cover    Media?      @relation(fields: [coverMediaId], references: [id], onDelete: SetNull)
  blocks   PostBlock[]

  @@index([status, postType, publishedAt(sort: Desc)])
  @@index([categoryId, postType])
  @@index([ownerId])
  @@index([coverMediaId])
  @@map("post")
}

model PostBlock {
  id        Int       @id @default(autoincrement())
  postId    Int       @map("post_id")
  mediaId   Int?      @map("media_id")
  position  Int
  blockType BlockType @map("block_type")
  content   String?
  createdAt DateTime  @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt DateTime  @updatedAt @map("updated_at") @db.Timestamptz(6)

  post  Post   @relation(fields: [postId], references: [id], onDelete: Cascade)
  media Media? @relation(fields: [mediaId], references: [id], onDelete: Restrict)

  @@unique([postId, position])
  @@index([mediaId])
  @@map("post_block")
}

// ─── Readers ────────────────────────────────────────────

model Subscriber {
  id           Int              @id @default(autoincrement())
  ownerId      Int              @map("owner_id")
  email        String           @unique @db.Citext
  source       SubscriberSource
  subscribedAt DateTime         @default(now()) @map("subscribed_at") @db.Timestamptz(6)
  isActive     Boolean          @default(true) @map("is_active")
  createdAt    DateTime         @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt    DateTime         @updatedAt @map("updated_at") @db.Timestamptz(6)

  owner SiteOwner @relation(fields: [ownerId], references: [id], onDelete: Restrict)

  @@index([ownerId])
  @@map("subscriber")
}
```

কয়েকটা জিনিস খেয়াল করুন:

- **`Section` enum দুই জায়গায়:** `Post.postType` আর `Category.section` একই enum ব্যবহার করে। এতে কম্পোজিট ফরেন কী `post (category_id, post_type) → category (id, section)` Prisma নিজেই বানাতে পারে, ফলে ব্লগের পোস্ট কখনো জার্নালের ক্যাটাগরিতে যেতে পারবে না। `onUpdate: Restrict` দেওয়া আছে, যাতে ক্যাটাগরির section বদলালে পোস্টের ধরন চুপচাপ বদলে না যায়।
- **`@db.Citext`:** `site_owner.email` আর `subscriber.email` কেস-ইনসেনসিটিভ। এজন্য `citext` এক্সটেনশন লাগবে (ধাপ ৭)।
- **`autoincrement()`:** Prisma এটাকে Postgres-এ `SERIAL` হিসেবে বানায়। database.md-তে "integer identity" বলা আছে; কাজের দিক থেকে দুটো একই।
- **ডিলিট রুল:** `onDelete` মানগুলো database.md-এর "Delete rules" টেবিল অনুযায়ী।

স্কিমা ঠিক আছে কি না দেখুন (`server` ফোল্ডার থেকে):

```powershell
npx prisma format
npx prisma validate
```

`format` ফাইল সুন্দর করে সাজায়, `validate` ভুল থাকলে বলে দেয়।

---

## ধাপ ৭: প্রথম মাইগ্রেশন বানানো (শুধু ফাইল, এখনো চালানো নয়)

Prisma কিছু জিনিস নিজে লিখতে পারে না: `citext` এক্সটেনশন চালু করা, `CHECK` কনস্ট্রেইন্ট, আর partial index। তাই আগে মাইগ্রেশন ফাইল বানিয়ে নেবো, তারপর হাতে সেগুলো যোগ করে চালাবো।

```powershell
cd server
npx prisma migrate dev --create-only --name init
```

`--create-only` মানে Prisma শুধু SQL ফাইল বানাবে, ডাটাবেসে চালাবে না। নতুন ফাইলটা থাকবে এখানে:

```
server/prisma/migrations/<তারিখ-সময়>_init/migration.sql
```

### ৭.১: একদম উপরে `citext` চালু করা

`migration.sql` খুলে **প্রথম লাইনে** (সব `CREATE TYPE` / `CREATE TABLE`-এর আগে) এটা বসান:

```sql
-- Case-insensitive emails (site_owner.email, subscriber.email)
CREATE EXTENSION IF NOT EXISTS citext;
```

এটা উপরে না থাকলে `type "citext" does not exist` এরর আসবে।

### ৭.২: একদম নিচে CHECK কনস্ট্রেইন্ট আর partial index যোগ করা

ফাইলের **শেষে** এটা যোগ করুন। এগুলো database.md-এর "Constraints" আর "Indexes" অংশ থেকে নেওয়া:

```sql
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
```

> **"অন্তত একটা ব্লক" নিয়মটা এখানে নেই।** প্রতিটা পোস্টে অন্তত একটা `post_block` থাকার নিয়ম Postgres-এ সহজে CHECK দিয়ে লেখা যায় না। এটা Zod স্কিমা আর সার্ভিসের ট্রানজ্যাকশন দিয়ে নিশ্চিত করা হয় (database.md দেখুন)।

---

## ধাপ ৮: মাইগ্রেশন চালানো

```powershell
npm run db:migrate
```

(এটা আসলে `prisma migrate dev` চালায়।) Prisma যা করবে:

1. shadow database বানিয়ে সব মাইগ্রেশন সেখানে চালিয়ে পরীক্ষা করবে।
2. `my_portfolio` ডাটাবেসে `init` মাইগ্রেশন চালাবে।
3. `_prisma_migrations` টেবিলে লিখে রাখবে কোন মাইগ্রেশন চালানো হয়ে গেছে।

যদি নতুন মাইগ্রেশনের নাম চায়, সেটা মানে আপনার স্কিমা আর মাইগ্রেশন ফাইলের মধ্যে কিছু অমিল আছে। তখন থামুন (Ctrl+C) আর ধাপ ৬-৭ আবার দেখুন।

---

## ধাপ ৯: Prisma Client বানানো

Prisma 7-এ `migrate dev` নিজে থেকে client বানায় না। তাই আলাদা করে চালান:

```powershell
npm run db:generate
```

এতে `server/src/generated/prisma`-তে টাইপ-সেফ client তৈরি হবে। এই ফোল্ডার `.gitignore`-এ আছে; প্রতিবার `npm install` (postinstall) বা স্কিমা বদলালে আবার বানানো হয়।

> **মনে রাখুন:** স্কিমা বদলানোর পর সবসময় দুটো কমান্ড: `npm run db:migrate`, তারপর `npm run db:generate`।

---

## ধাপ ১০: pgAdmin-এ যাচাই করা

1. pgAdmin-এ **my_portfolio → Schemas → public → Tables**-এ ডান ক্লিক করে **Refresh** দিন।
2. এই **১৫টা** টেবিল দেখার কথা: ১৪টা অ্যাপের টেবিল আর `_prisma_migrations`

   `admin_session`, `category`, `experience`, `media`, `post`, `post_block`, `profile_fact`, `project`, `service`, `site_owner`, `skill`, `social_link`, `story_paragraph`, `subscriber`, `_prisma_migrations`

3. **Types**-এর নিচে enum-গুলো: `BlockType`, `PostStatus`, `Section`, `SubscriberSource`, `Tone`।
4. **Extensions**-এর নিচে `citext`।
5. যেকোনো টেবিল (যেমন `post`) → **Constraints**-এ CHECK আর ফরেন কী-গুলো দেখা যাবে।

Query Tool দিয়ে দ্রুত যাচাই:

```sql
-- সব টেবিল
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public' ORDER BY table_name;

-- post টেবিলের সব CHECK কনস্ট্রেইন্ট
SELECT conname, pg_get_constraintdef(oid)
FROM pg_constraint
WHERE conrelid = 'post'::regclass AND contype = 'c';

-- কম্পোজিট ফরেন কী কাজ করছে কি না (এটা এরর দেওয়া উচিত)
-- ব্লগ ক্যাটাগরিতে জার্নাল পোস্ট ঢোকানোর চেষ্টা → foreign key violation
```

চাইলে Prisma Studio দিয়েও ডাটা দেখতে পারেন:

```powershell
npm run db:studio
```

---

## ধাপ ১১: কোড থেকে ডাটাবেসে যুক্ত হওয়া

Prisma 7-এ client সরাসরি URL নেয় না, একটা **driver adapter** (`@prisma/adapter-pg`) দিয়ে যুক্ত হয়। পুরো অ্যাপে একটাই client থাকবে, আর ডেভেলপমেন্টে hot reload-এর সময় নতুন connection pool যেন না খোলে সেজন্য `globalThis`-এ রাখা হবে। উদাহরণ (ফাইলের জায়গা প্রস্তাবিত: `server/src/lib/prisma.ts`):

```ts
import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from '../generated/prisma/client.js';

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });

export const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
```

> লেখার আগে Context7 দিয়ে Prisma 7-এর বর্তমান ডকুমেন্টেশন মিলিয়ে নিন (CLAUDE.md-এর নিয়ম)।

---

## ধাপ ১২: টেস্টের জন্য আলাদা ডাটাবেস

সার্ভারের টেস্ট (`npm run test -w server`) আসল Postgres-এ চলে, কিন্তু **আলাদা একটা ডাটাবেসে**। প্রতিটা টেস্টের আগে সব টেবিল খালি করা হয়, তাই কখনো `my_portfolio` (ডেভেলপমেন্টের ডাটাবেস) ব্যবহার করবেন না।

1. pgAdmin-এ ধাপ ৪-এর মতো আরেকটা ডাটাবেস বানান:
   - **Database:** `my_portfolio_test`
   - **Owner:** `portfolio_app`

   অথবা Query Tool-এ:

   ```sql
   CREATE DATABASE my_portfolio_test OWNER portfolio_app ENCODING 'UTF8';
   ```

2. `server/.env.test.example` কপি করে `server/.env.test` বানান, আর পাসওয়ার্ড বসান:

   ```powershell
   cd server
   Copy-Item .env.test.example .env.test
   ```

   ```env
   DATABASE_URL="postgresql://portfolio_app:এখানে-শক্ত-পাসওয়ার্ড@localhost:5432/my_portfolio_test?schema=public"
   ```

3. টেস্ট চালান:

   ```powershell
   npm run test -w server
   ```

   শুরুতে টেস্ট নিজেই `prisma migrate deploy` চালিয়ে টেস্ট ডাটাবেসে সব মাইগ্রেশন বসিয়ে নেয়। আলাদা করে মাইগ্রেট করতে হয় না।

> **নিরাপত্তা:** ডাটাবেসের নাম `_test` দিয়ে শেষ না হলে টেস্ট চালু হতেই রাজি হবে না। এতে ভুল করে ডেভেলপমেন্টের ডাটাবেস খালি হয়ে যাওয়ার সুযোগ থাকে না।

> `.env.test` ফাইলও `.gitignore`-এ আছে (`.env.*`), তাই git-এ যাবে না।

---

## পরে স্কিমা বদলাতে হলে

| কাজ | কমান্ড | কখন |
| --- | --- | --- |
| নতুন মাইগ্রেশন | `npx prisma migrate dev --name <কী-বদলালেন>` | `schema.prisma` বদলানোর পর |
| হাতে SQL যোগ করতে হলে | `npx prisma migrate dev --create-only --name <নাম>`, SQL যোগ করুন, তারপর `npm run db:migrate` | নতুন CHECK, partial index ইত্যাদি |
| Client আবার বানানো | `npm run db:generate` | প্রতিটা মাইগ্রেশনের পর |
| মাইগ্রেশনের অবস্থা দেখা | `npx prisma migrate status` | কোনটা চলেছে, কোনটা বাকি জানতে |
| লোকাল ডাটাবেস রিসেট | `npx prisma migrate reset` | **সব ডাটা মুছে যায়।** শুধু লোকালে |
| প্রোডাকশনে চালানো | `npm run db:deploy` (`prisma migrate deploy`) | ডিপ্লয়ের সময়; shadow DB লাগে না |

নিয়ম:

- **একবার চালানো মাইগ্রেশন ফাইল কখনো এডিট করবেন না।** বদল লাগলে নতুন মাইগ্রেশন বানান। পুরনো ফাইল বদলালে Prisma checksum মেলাতে পারবে না আর ডাটাবেস রিসেট করতে চাইবে।
- `prisma/migrations` ফোল্ডার git-এ কমিট হবে; এটাই ডাটাবেসের ইতিহাস।
- লোকালে `prisma db push` ব্যবহার করবেন না: এটা মাইগ্রেশন ফাইল বানায় না, আর হাতে লেখা CHECK কনস্ট্রেইন্টগুলো বাদ পড়ে যায়।

---

## সাধারণ সমস্যা ও সমাধান

| এরর | মানে | সমাধান |
| --- | --- | --- |
| `P1000: Authentication failed` | ইউজার বা পাসওয়ার্ড ভুল | `.env`-এর `DATABASE_URL` দেখুন; পাসওয়ার্ডে বিশেষ চিহ্ন থাকলে URL-encode করুন |
| `P1001: Can't reach database server` | Postgres চলছে না, বা পোর্ট ভুল | Windows **Services**-এ `postgresql-x64-1x` চালু আছে কি না দেখুন; পোর্ট `5432` কি না মিলিয়ে নিন |
| `P1003: Database does not exist` | `my_portfolio` বানানো হয়নি বা নাম ভুল | ধাপ ৪ দেখুন |
| `P3014: Prisma Migrate could not create the shadow database` | ইউজারের `CREATEDB` অনুমতি নেই | ধাপ ৩: **Create databases?** চালু করুন, বা `ALTER ROLE portfolio_app CREATEDB;` |
| `type "citext" does not exist` | এক্সটেনশন লাইন উপরে নেই | ধাপ ৭.১: `CREATE EXTENSION` সবার আগে রাখুন |
| `permission denied to create extension "citext"` | Postgres ১৩-এর কম, বা ডাটাবেসের owner অন্য কেউ | Postgres ১৩+ ব্যবহার করুন, আর ডাটাবেসের owner `portfolio_app` কি না দেখুন; না হলে `postgres` দিয়ে একবার `CREATE EXTENSION citext;` চালান |
| `The datasource.url property is required` | `DATABASE_URL` খালি | `server/.env` আছে কি না, আর কমান্ড `server` ফোল্ডার থেকে চালাচ্ছেন কি না দেখুন |
| মাইগ্রেশন checksum mismatch / drift | চালানো মাইগ্রেশন এডিট করা হয়েছে, বা pgAdmin-এ হাতে টেবিল বদলানো হয়েছে | লোকালে `npx prisma migrate reset`; ভবিষ্যতে টেবিল শুধু মাইগ্রেশন দিয়ে বদলান |

---

## সংক্ষেপে পুরো প্রক্রিয়া

```
pgAdmin                       টার্মিনাল (server ফোল্ডারে)
───────                       ──────────────────────────
১. Role: portfolio_app        ৫. .env-এ DATABASE_URL
   (LOGIN, CREATEDB)          ৬. schema.prisma লিখুন → prisma format, validate
২. Database: my_portfolio     ৭. migrate dev --create-only --name init
   (owner = portfolio_app)       → উপরে CREATE EXTENSION citext
                                 → নিচে CHECK + partial index
                              ৮. npm run db:migrate
                              ৯. npm run db:generate
১০. pgAdmin-এ Refresh → ১৫টা টেবিল যাচাই
```
