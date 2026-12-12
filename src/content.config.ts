import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

const articleSchema = z.object({
  title: z.string(),
  summary: z.string(),
  publishedAt: z.string(),
  updatedAt: z.string(),
  category: z.string(),
  sectionId: z.string(),
  sectionTitle: z.string(),
  primaryKeyword: z.string(),
  secondaryKeyword: z.string(),
  tertiaryKeyword: z.string(),
  keywords: z.array(z.string()).min(1),
  tag: z.string().default('深度指南'),
  readTime: z.string().default('8 分钟'),
  author: z.string().default('机场信号站编辑部'),
  coverAlt: z.string().default('机场信号站技术评测配图'),
  faq: z
    .array(
      z.object({
        question: z.string(),
        answer: z.string(),
      })
    )
    .default([]),
  references: z
    .array(
      z.object({
        title: z.string(),
        url: z.string(),
      })
    )
    .default([]),
});

const brandReviewSchema = z.object({
  title: z.string(),
  brandName: z.string(),
  brandSlug: z.string(),
  rank: z.number(),
  summary: z.string(),
  publishedAt: z.string(),
  updatedAt: z.string(),
  lastVerifiedAt: z.string(),
  reviewType: z.string().default('资料型评测'),
  evidenceStatus: z.string().default('待真实实测'),
  primaryKeyword: z.string(),
  secondaryKeyword: z.string(),
  tertiaryKeyword: z.string(),
  brandKeywords: z.array(z.string()),
  faq: z
    .array(
      z.object({
        question: z.string(),
        answer: z.string(),
      })
    )
    .default([]),
  references: z
    .array(
      z.object({
        title: z.string(),
        url: z.string(),
      })
    )
    .default([]),
});

const aiToolSchema = z.object({
  title: z.string(),
  toolName: z.string(),
  officialName: z.string(),
  developer: z.string().default('官方团队'),
  categoryId: z.string(),
  categoryName: z.string(),
  officialUrl: z.string(),
  platforms: z.array(z.string()),
  pricingModel: z.string(),
  priceInfo: z.string(),
  summary: z.string(),
  publishedAt: z.string(),
  updatedAt: z.string(),
  lastVerifiedAt: z.string(),
  keywords: z.array(z.string()),
  faq: z
    .array(
      z.object({
        question: z.string(),
        answer: z.string(),
      })
    )
    .default([]),
  references: z
    .array(
      z.object({
        title: z.string(),
        url: z.string(),
      })
    )
    .default([]),
});

const softwareSchema = z.object({
  title: z.string(),
  platform: z.string(),
  platformName: z.string(),
  categoryId: z.string(),
  summary: z.string(),
  publishedAt: z.string(),
  updatedAt: z.string(),
  lastVerifiedAt: z.string(),
  keywords: z.array(z.string()),
  faq: z
    .array(
      z.object({
        question: z.string(),
        answer: z.string(),
      })
    )
    .default([]),
  references: z
    .array(
      z.object({
        title: z.string(),
        url: z.string(),
      })
    )
    .default([]),
});

export const collections = {
  articles: defineCollection({
    loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/articles' }),
    schema: articleSchema,
  }),
  reviews: defineCollection({
    loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/reviews' }),
    schema: articleSchema,
  }),
  tutorials: defineCollection({
    loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/tutorials' }),
    schema: articleSchema,
  }),
  knowledge: defineCollection({
    loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/knowledge' }),
    schema: articleSchema,
  }),
  'brand-reviews': defineCollection({
    loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/brand-reviews' }),
    schema: brandReviewSchema,
  }),
  'ai-tools': defineCollection({
    loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/ai-tools' }),
    schema: aiToolSchema,
  }),
  software: defineCollection({
    loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/software' }),
    schema: softwareSchema,
  }),
};
