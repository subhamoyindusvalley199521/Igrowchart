import type { MetadataRoute } from 'next';
import { courseTopics } from '@/lib/course-topics';
import { seoPages, siteUrl } from '@/lib/seo';

export default function sitemap(): MetadataRoute.Sitemap {
  const updatedAt = new Date();
  const publicPages: MetadataRoute.Sitemap = [
    { url: siteUrl, lastModified: updatedAt, changeFrequency: 'weekly', priority: 1 },
    { url: `${siteUrl}/courses`, lastModified: updatedAt, changeFrequency: 'weekly', priority: 0.8 },
    ...Object.values(seoPages).map((page) => ({
      url: new URL(page.path, siteUrl).toString(),
      lastModified: updatedAt,
      changeFrequency: 'weekly' as const,
      priority: page.path.startsWith('/crypto/') ? 0.7 : 0.8,
    })),
    ...courseTopics.map((topic) => ({
      url: `${siteUrl}/courses/${topic.slug}`,
      lastModified: updatedAt,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
  ];

  return publicPages;
}
