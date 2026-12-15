import { defineCloudflareConfig } from '@cloudflare/vite-plugin'

export default defineCloudflareConfig({
  name: 'hakanbeylerparlak',
  main: '@tanstack/react-start/server-entry',
  compatibilityDate: '2026-12-08',
  compatibilityFlags: ['nodejs_compat'],
  d1Databases: [
    {
      binding: 'DB',
      databaseName: 'hakanbeyler-db',
      databaseId: '4cab02a0-1999-4abf-967d-0f9045cb92e1',
    },
  ],
  r2Buckets: [
    {
      binding: 'BUCKET',
      bucketName: 'hakanbeylerparlak-r2',
    },
  ],
})
