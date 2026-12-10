/**
 * Converts the zod 4 schemas yamblog uses into what Astro 6+ expects from a
 * loader's `createSchema()`: a schema built with Astro's own zod (from
 * `astro/zod`) and a TypeScript source for the entry type.
 *
 * The schema is rebuilt rather than passed through so it always belongs to
 * the zod copy Astro validates with, even when the site's own `zod` is a
 * different 4.x release.
 *
 * Only the zod types that make sense for frontmatter are mapped. Anything
 * else becomes `unknown` / `z.any()`, which keeps the collection loading and
 * only loosens the type of that one field.
 */

type AnyDef = { type?: string; [key: string]: unknown };
type AnySchema = { _zod?: { def?: AnyDef }; def?: AnyDef; _def?: AnyDef; shape?: unknown };

// The subset of the zod 4 API used here. Typed loosely on purpose: it is
// whatever `astro/zod` exports at runtime.
/* eslint-disable @typescript-eslint/no-explicit-any */
export type LoaderZod = {
  string(): any;
  number(): any;
  boolean(): any;
  bigint(): any;
  date(): any;
  null(): any;
  undefined(): any;
  any(): any;
  unknown(): any;
  coerce: { date(): any; number(): any; string(): any; boolean(): any; bigint(): any };
  array(item: any): any;
  object(shape: Record<string, any>): any;
  looseObject(shape: Record<string, any>): any;
  enum(values: Record<string, string | number>): any;
  literal(value: unknown): any;
  union(options: any[]): any;
  record(key: any, value: any): any;
  tuple(items: any[], rest?: any): any;
};
/* eslint-enable @typescript-eslint/no-explicit-any */

function defOf(schema: unknown): AnyDef {
  const s = schema as AnySchema | null | undefined;
  return (s?._zod?.def ?? s?.def ?? s?._def ?? {}) as AnyDef;
}

function shapeOf(schema: unknown): Record<string, unknown> {
  const def = defOf(schema);
  const shape = def.shape ?? (schema as AnySchema).shape;
  return (shape && typeof shape === 'object' ? shape : {}) as Record<string, unknown>;
}

/** Whether an object schema keeps unknown keys (`.loose()`, `.catchall()`). */
function keepsUnknownKeys(schema: unknown): boolean {
  const catchall = defOf(schema).catchall;
  return catchall !== undefined && defOf(catchall).type !== 'never';
}

const IDENTIFIER = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

function propKey(key: string): string {
  return IDENTIFIER.test(key) ? key : JSON.stringify(key);
}

/** True when the field may be absent from the parsed output. */
function isOptional(schema: unknown): boolean {
  const def = defOf(schema);
  if (def.type === 'optional') return true;
  if (def.type === 'nullable' || def.type === 'readonly' || def.type === 'catch') {
    return isOptional(def.innerType);
  }
  if (def.type === 'pipe') return isOptional(def.out);
  return false;
}

function enumValues(def: AnyDef): Array<string | number> {
  return Object.values((def.entries ?? {}) as Record<string, string | number>);
}

/** Record key types Astro's zod can rebuild; anything else falls back to string keys. */
const RECORD_KEY_TYPES = new Set(['string', 'enum', 'literal']);

/** TypeScript source for the *output* type of a zod 4 schema. */
export function toTypeScript(schema: unknown): string {
  const def = defOf(schema);
  switch (def.type) {
    case 'string':
    case 'template_literal':
      return 'string';
    case 'number':
      return 'number';
    case 'boolean':
      return 'boolean';
    case 'bigint':
      return 'bigint';
    case 'date':
      return 'Date';
    case 'null':
      return 'null';
    case 'undefined':
    case 'void':
      return 'undefined';
    case 'literal':
      return (
        (def.values as unknown[])
          .map((v) => (v === undefined ? 'undefined' : typeof v === 'bigint' ? `${v}n` : JSON.stringify(v)))
          .join(' | ') || 'never'
      );
    case 'enum':
      return enumValues(def).map((v) => JSON.stringify(v)).join(' | ') || 'never';
    case 'array':
      return `Array<${toTypeScript(def.element)}>`;
    case 'tuple': {
      const items = (def.items as unknown[]).map(toTypeScript);
      if (def.rest) items.push(`...Array<${toTypeScript(def.rest)}>`);
      return `[${items.join(', ')}]`;
    }
    case 'optional':
      return `${toTypeScript(def.innerType)} | undefined`;
    case 'nullable':
      return `${toTypeScript(def.innerType)} | null`;
    case 'default':
    case 'prefault':
    case 'nonoptional':
    case 'catch':
    case 'readonly':
      return toTypeScript(def.innerType);
    case 'pipe':
      // `.transform()` is a pipe into a transform, whose output type is unknown at runtime.
      return toTypeScript(def.out);
    case 'union': {
      const options = def.options as unknown[];
      return options.map((o) => `(${toTypeScript(o)})`).join(' | ') || 'never';
    }
    case 'record': {
      const key = RECORD_KEY_TYPES.has(defOf(def.keyType).type ?? '') ? toTypeScript(def.keyType) : 'string';
      return `Record<${key}, ${toTypeScript(def.valueType)}>`;
    }
    case 'object': {
      const fields = Object.entries(shapeOf(schema)).map(
        ([key, value]) => `${propKey(key)}${isOptional(value) ? '?' : ''}: ${toTypeScript(value)}`,
      );
      if (keepsUnknownKeys(schema)) fields.push('[key: string]: unknown');
      return fields.length ? `{ ${fields.join('; ')} }` : 'Record<string, never>';
    }
    default:
      return 'unknown';
  }
}

/**
 * Rebuilds a zod 4 schema with another zod instance (Astro's zod).
 * Defaults, optionality and nullability are kept; refinements, checks and
 * transforms are dropped (the loader stores already-parsed data).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
export function toLoaderSchema(schema: unknown, z: LoaderZod): any {
  const def = defOf(schema);
  switch (def.type) {
    case 'string':
    case 'template_literal':
      return def.coerce ? z.coerce.string() : z.string();
    case 'number':
      return def.coerce ? z.coerce.number() : z.number();
    case 'boolean':
      return def.coerce ? z.coerce.boolean() : z.boolean();
    case 'bigint':
      return def.coerce ? z.coerce.bigint() : z.bigint();
    case 'date':
      return def.coerce ? z.coerce.date() : z.date();
    case 'null':
      return z.null();
    case 'undefined':
    case 'void':
      return z.undefined();
    case 'literal': {
      const values = def.values as unknown[];
      return z.literal(values.length === 1 ? values[0] : values);
    }
    case 'enum':
      return z.enum(def.entries as Record<string, string | number>);
    case 'array':
      return z.array(toLoaderSchema(def.element, z));
    case 'tuple': {
      const items = (def.items as unknown[]).map((item) => toLoaderSchema(item, z));
      return def.rest ? z.tuple(items, toLoaderSchema(def.rest, z)) : z.tuple(items);
    }
    case 'optional':
      return toLoaderSchema(def.innerType, z).optional();
    case 'nullable':
      return toLoaderSchema(def.innerType, z).nullable();
    case 'default': {
      // zod 4 exposes the default as a getter that returns a fresh copy.
      const holder = def;
      return toLoaderSchema(def.innerType, z).default(() => holder.defaultValue);
    }
    case 'prefault':
    case 'nonoptional':
    case 'catch':
    case 'readonly':
      return toLoaderSchema(def.innerType, z);
    case 'pipe': {
      const out = defOf(def.out);
      return out.type === 'transform' ? z.any() : toLoaderSchema(def.out, z);
    }
    case 'union': {
      const mapped = (def.options as unknown[]).map((o) => toLoaderSchema(o, z));
      return mapped.length >= 2 ? z.union(mapped) : (mapped[0] ?? z.any());
    }
    case 'record': {
      const key = RECORD_KEY_TYPES.has(defOf(def.keyType).type ?? '') ? toLoaderSchema(def.keyType, z) : z.string();
      return z.record(key, toLoaderSchema(def.valueType, z));
    }
    case 'object': {
      const shape: Record<string, any> = {};
      for (const [key, value] of Object.entries(shapeOf(schema))) shape[key] = toLoaderSchema(value, z);
      return keepsUnknownKeys(schema) ? z.looseObject(shape) : z.object(shape);
    }
    default:
      return z.any();
  }
}
/* eslint-enable @typescript-eslint/no-explicit-any */
