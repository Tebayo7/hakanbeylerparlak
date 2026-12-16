export default {
  worker: {
    name: 'hakanbeylerparlak',
    entrypoint: '@tanstack/react-start/server-entry',
    compatibilityDate: '2026-12-08',
    compatibilityFlags: ['nodejs_compat'],
    d1: [
      {
        binding: 'DB',
        databaseName: 'hakanbeyler-db',
        databaseId: '4cab02a0-1999-4abf-967d-0f9045cb92e1',
      },
    ],
    r2: [
      {
        binding: 'BUCKET',
        bucketName: 'hakanbeylerparlak-r2',
      },
    ],
  },
}
