import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
export const collections = {
  writing: defineCollection({
    loader: glob({ base: './src/content/writing', pattern: '**/*.{md,mdx}' }),
    schema: z.object({
      title: z.string().min(1), description: z.string().min(1),
      date: z.coerce.date(), tags: z.array(z.string()).default([]),
      draft: z.boolean().default(false)
    })
  })
};
