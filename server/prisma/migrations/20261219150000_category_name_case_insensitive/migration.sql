-- Hand-written: case-insensitive unique category names per section (docs/database.md#constraints).
-- The public ?category= filter matches names ignoring case, so "Travel" and "travel" in one
-- section would be ambiguous. Prisma can't express an expression index, so it lives only here.
CREATE UNIQUE INDEX "category_name_ci_section_key" ON "category" (lower("name"), "section");
