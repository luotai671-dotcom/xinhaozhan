import { getCollection, type CollectionEntry } from 'astro:content';
import categoriesData from '@/data/categories.json';
import sectionsData from '@/data/homepage-sections.json';

export interface LoadedArticle {
  id: string;
  collection: 'articles' | 'reviews' | 'tutorials' | 'knowledge';
  url: string;
  title: string;
  summary: string;
  publishedAt: string;
  updatedAt: string;
  category: string;
  categoryName: string;
  sectionId: string;
  sectionTitle: string;
  primaryKeyword: string;
  secondaryKeyword: string;
  tertiaryKeyword: string;
  tag: string;
  readTime: string;
}

export async function getAllPublishedArticles(): Promise<LoadedArticle[]> {
  const [articles, reviews, tutorials, knowledge] = await Promise.all([
    getCollection('articles'),
    getCollection('reviews'),
    getCollection('tutorials'),
    getCollection('knowledge'),
  ]);

  const categoryMap = new Map(categoriesData.map((c) => [c.slug, c.name]));

  const normalize = <T extends LoadedArticle['collection']>(
    entries: CollectionEntry<T>[],
    collection: T
  ): LoadedArticle[] =>
    entries.map((entry) => ({
      id: entry.id,
      collection,
      url: `/${collection}/${entry.id}/`,
      title: entry.data.title,
      summary: entry.data.summary,
      publishedAt: entry.data.publishedAt,
      updatedAt: entry.data.updatedAt,
      category: entry.data.category,
      categoryName: categoryMap.get(entry.data.category) || entry.data.category,
      sectionId: entry.data.sectionId,
      sectionTitle: entry.data.sectionTitle,
      primaryKeyword: entry.data.primaryKeyword,
      secondaryKeyword: entry.data.secondaryKeyword,
      tertiaryKeyword: entry.data.tertiaryKeyword,
      tag: entry.data.tag,
      readTime: entry.data.readTime,
    }));

  return [
    ...normalize(articles, 'articles'),
    ...normalize(reviews, 'reviews'),
    ...normalize(tutorials, 'tutorials'),
    ...normalize(knowledge, 'knowledge'),
  ].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getHomepageSectionsWithArticles() {
  const allArticles = await getAllPublishedArticles();
  const bySection = new Map<string, LoadedArticle[]>();

  for (const art of allArticles) {
    const list = bySection.get(art.sectionId) || [];
    list.push(art);
    bySection.set(art.sectionId, list);
  }

  return sectionsData.map((sec) => ({
    ...sec,
    realArticles: (bySection.get(sec.id) || []).slice(0, 5),
  }));
}
