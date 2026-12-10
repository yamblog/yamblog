---
'@yamblog/core': major
---

**zod 4.** `@yamblog/core` is now built on zod 4: the `zod` peer dependency is `^4.0.0` (was `^3.22.4`). Schemas you pass to `createBlog` / `defineBlog` / `validateContent` must be zod 4 schemas (`import { z } from 'zod'` with zod 4 installed).

- `defaultSchema` has the same fields, types and defaults as before (`tags: []`, `author: 'Anonymous'`, `featured: false`, `draft: false`). `Post`, `Blog` and every method return the same shapes.
- Custom schemas: any zod 4 object schema works, including `z.strictObject()`, `z.looseObject()` and `defaultSchema.extend({ … })`. New exported type `FrontmatterSchema` names that constraint; `DefaultFrontmatter` is now exported too.
- Invalid frontmatter errors are formatted with `z.prettifyError` (one `✖ message → at field` line per issue) instead of the raw JSON issue list. The first line (`Invalid frontmatter in post "slug" (file.md):`) is unchanged.
- Update your own schema code for zod 4: `z.string().url()` → `z.url()` (also `z.email()`, `z.uuid()`, `z.iso.date()`), `z.record(valueSchema)` → `z.record(z.string(), valueSchema)`, `{ message: '…' }` / `errorMap` → `{ error: '…' }`, `.strict()` / `.passthrough()` → `z.strictObject()` / `z.looseObject()`, `.merge(other)` → `.extend(other.shape)`. `.default(value)` now has to match the field's output type and is applied without running the field's parser (use `.prefault(value)` for the zod 3 behaviour).
