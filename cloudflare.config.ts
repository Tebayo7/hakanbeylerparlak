export default {
  worker: {
    name: 'hakanbeylerparlak',
    entrypoint: '@tanstack/react-start/server-entry',
    compatibilityDate: '2026-12-08',
    compatibilityFlags: ['nodejs_compat'],
    env: {
      DB: {
        type: 'd1',
        name: 'hakanbeyler-db',
        id: '4cab02a0-1999-4abf-967d-0f9045cb92e1',
      },
      BUCKET: {
        type: 'r2',
        name: 'hakanbeylerparlak-r2',
      },
    },
  },
}
