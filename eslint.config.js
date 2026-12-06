//  @ts-check

import { tanstackConfig } from '@tanstack/eslint-config'

export default [
  ...tanstackConfig,
  {
    rules: {
      'import/no-cycle': 'off',
      'import/order': 'off',
      'sort-imports': 'off',
      '@typescript-eslint/array-type': 'off',
      '@typescript-eslint/require-await': 'off',
      'pnpm/json-enforce-catalog': 'off',
    },
  },
  {
    // Pure helpers copied from HomeCookVenture/src/lib; kept identical to mobile, so
    // don't rewrite their logic to satisfy the stricter web lint rules.
    files: [
      'src/lib/format.ts',
      'src/lib/catalog.ts',
      'src/lib/ordering.ts',
      'src/lib/realtime.ts',
      'src/lib/reach-analytics.ts',
      'src/lib/catalog-constants.ts',
      'src/lib/operating-hours.ts',
      'src/lib/ordering-schedule.ts',
      'src/lib/kitchen-location.ts',
      'src/lib/custom-requests.ts',
    ],
    rules: { '@typescript-eslint/no-unnecessary-condition': 'off' },
  },
  {
    ignores: [
      'eslint.config.js',
      'prettier.config.js',
      '.output/**',
      '.tanstack/**',
      '.nitro/**',
    ],
  },
]
