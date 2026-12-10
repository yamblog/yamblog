---
'@yamblog/astro': major
---

**zod 4 and Astro 6+.** The `zod` peer dependency is `^4.0.0` (was `^3.22.4`) and the `astro` peer range is now `>=6.0.0` (was `>=4.0.0`), because Astro 5 validates loader schemas with zod 3.

- `yamblogLoader({ schema })` takes a zod 4 schema. `createSchema()` rebuilds it with Astro's own zod, now also keeping `z.looseObject()` extra keys, tuple rest items, multi-value `z.literal([...])` and enum record keys.
- The Astro 5 `schema()` hook is gone; the loader only provides `createSchema()`.
- **`failOnError` now defaults to `true`**, as announced in 1.4: invalid frontmatter, duplicate slugs or a missing content directory fail the build. Pass `failOnError: false` to keep the 1.x log-and-continue behaviour. The 1.x warning about the future default is removed.
