import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    slug: z.string(),
    order: z.number(),
    indexLabel: z.string(),
    title: z.string(),
    shortTag: z.string(),
    category: z.enum(['Security', 'AI & RAG', 'Full-stack & Backend']),
    featuredTier: z.enum(['flagship', 'selected']),
    summary: z.string(),
    openingQuestion: z.string().optional(),
    projectType: z.string(),
    role: z.string(),
    teamNote: z.string().optional(),
    timeframe: z.string(),
    stack: z.array(z.string()),
    repoUrl: z.url().nullable(),
    repoLabel: z.string().optional(),
    liveUrl: z.url().nullable(),
    liveLabel: z.string().optional(),
    homeVisual: z.enum(['clouddrift', 'pipelineguard', 'evara', 'eventgenie']),
    ctaLabel: z.string(),
    highlights: z.array(z.string()),
    keyFacts: z.array(
      z.object({
        label: z.string(),
        value: z.string(),
        note: z.string().optional(),
      })
    ),
    evidenceLinkTargets: z
      .object({
        architecture: z.boolean().optional(),
        investigation: z.boolean().optional(),
        workflowEngine: z.boolean().optional(),
        verification: z.boolean().optional(),
      })
      .optional(),
    seoTitle: z.string(),
    seoDescription: z.string(),
  }),
});

export const collections = { projects };
