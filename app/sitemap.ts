import { MetadataRoute } from 'next'

import { SITE_URL, BASE_PATH } from 'lib/site'

export const baseUrl = SITE_URL
export { BASE_PATH }
export const dynamic = 'force-static'

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1,
    },
  ]
}