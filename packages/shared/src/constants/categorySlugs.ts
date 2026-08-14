import { DEFAULT_CATEGORY_SLUGS } from './categories'

export const KnownCategorySlug = {
  AI: 'AI',
  FRONTEND: 'FRONTEND',
  BACKEND: 'BACKEND',
  ARCHITECTURE: 'ARCHITECTURE',
  SYSTEM_DESIGN: 'SYSTEM_DESIGN',
  STARTUPS: 'STARTUPS',
  PAPERS: 'PAPERS',
  GENERAL: 'GENERAL',
} as const satisfies Record<string, (typeof DEFAULT_CATEGORY_SLUGS)[number]>
