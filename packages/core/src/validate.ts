import { loadAllPostsSync } from './query.js';
import { defaultSchema } from './types.js';
import type { BlogConfig, Post, FrontmatterSchema } from './types.js';

/**
 * Validates the configured content directory by attempting to load and parse
 * every markdown post using the same schema and slug rules as createBlog().
 * Throws when the directory is missing, frontmatter is invalid, or slugs collide.
 */
export function validateContentSync<TSchema extends FrontmatterSchema = typeof defaultSchema>(
  config: BlogConfig<TSchema>,
): Post<TSchema>[] {
  return loadAllPostsSync(config);
}

/** Async variant of {@link validateContentSync}. */
export async function validateContent<TSchema extends FrontmatterSchema = typeof defaultSchema>(
  config: BlogConfig<TSchema>,
): Promise<Post<TSchema>[]> {
  return validateContentSync(config);
}
