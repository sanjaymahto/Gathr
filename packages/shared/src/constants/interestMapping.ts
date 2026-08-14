import { type DefaultCategorySlug } from './categories'
import { KnownCategorySlug } from './categorySlugs'

/**
 * Maps fine-grained onboarding interest slugs → coarse feed categories used on articles.
 * Ranking and For You use this so "REACT" boosts FRONTEND articles, etc.
 */
const INTEREST_TO_FEED_CATEGORIES: Record<string, DefaultCategorySlug[]> = {
  // AI cluster
  AI: [KnownCategorySlug.AI],
  MACHINE_LEARNING: [KnownCategorySlug.AI],
  DEEP_LEARNING: [KnownCategorySlug.AI],
  LLMS: [KnownCategorySlug.AI],
  GENERATIVE_AI: [KnownCategorySlug.AI],
  PROMPT_ENGINEERING: [KnownCategorySlug.AI],
  COMPUTER_VISION: [KnownCategorySlug.AI],
  NLP: [KnownCategorySlug.AI],
  DATA_SCIENCE: [KnownCategorySlug.AI],
  DATA_ENGINEERING: [KnownCategorySlug.BACKEND],
  ANALYTICS: [KnownCategorySlug.AI],
  QUANTUM_COMPUTING: [KnownCategorySlug.AI],
  ROBOTICS: [KnownCategorySlug.AI],

  // Frontend cluster
  FRONTEND: [KnownCategorySlug.FRONTEND],
  WEB_DEVELOPMENT: [KnownCategorySlug.FRONTEND],
  MOBILE_DEVELOPMENT: [KnownCategorySlug.FRONTEND],
  IOS: [KnownCategorySlug.FRONTEND],
  ANDROID: [KnownCategorySlug.FRONTEND],
  REACT: [KnownCategorySlug.FRONTEND],
  NEXT_JS: [KnownCategorySlug.FRONTEND],
  TYPESCRIPT: [KnownCategorySlug.FRONTEND, KnownCategorySlug.BACKEND],
  JAVASCRIPT: [KnownCategorySlug.FRONTEND, KnownCategorySlug.BACKEND],
  UX_DESIGN: [KnownCategorySlug.FRONTEND],
  UI_DESIGN: [KnownCategorySlug.FRONTEND],
  PRODUCT_DESIGN: [KnownCategorySlug.FRONTEND, KnownCategorySlug.STARTUPS],
  ACCESSIBILITY: [KnownCategorySlug.FRONTEND],
  AR_VR: [KnownCategorySlug.FRONTEND],
  GAME_DEVELOPMENT: [KnownCategorySlug.FRONTEND],

  // Backend cluster
  BACKEND: [KnownCategorySlug.BACKEND],
  FULL_STACK: [KnownCategorySlug.FRONTEND, KnownCategorySlug.BACKEND],
  PYTHON: [KnownCategorySlug.BACKEND, KnownCategorySlug.AI],
  RUST: [KnownCategorySlug.BACKEND],
  GO: [KnownCategorySlug.BACKEND],
  JAVA: [KnownCategorySlug.BACKEND],
  SWIFT: [KnownCategorySlug.FRONTEND, KnownCategorySlug.BACKEND],
  KOTLIN: [KnownCategorySlug.FRONTEND, KnownCategorySlug.BACKEND],
  NODE_JS: [KnownCategorySlug.BACKEND],
  APIS: [KnownCategorySlug.BACKEND],
  DATABASES: [KnownCategorySlug.BACKEND],
  POSTGRESQL: [KnownCategorySlug.BACKEND],
  REDIS: [KnownCategorySlug.BACKEND],
  GRAPHQL: [KnownCategorySlug.BACKEND, KnownCategorySlug.FRONTEND],
  DEVOPS: [KnownCategorySlug.BACKEND],
  CLOUD_COMPUTING: [KnownCategorySlug.BACKEND],
  AWS: [KnownCategorySlug.BACKEND],
  AZURE: [KnownCategorySlug.BACKEND],
  GCP: [KnownCategorySlug.BACKEND],
  KUBERNETES: [KnownCategorySlug.BACKEND],
  DOCKER: [KnownCategorySlug.BACKEND],
  INFRASTRUCTURE: [KnownCategorySlug.BACKEND, KnownCategorySlug.ARCHITECTURE],
  SITE_RELIABILITY: [KnownCategorySlug.BACKEND],
  OBSERVABILITY: [KnownCategorySlug.BACKEND],
  SECURITY: [KnownCategorySlug.BACKEND],
  PRIVACY: [KnownCategorySlug.BACKEND],
  BLOCKCHAIN: [KnownCategorySlug.BACKEND],
  CRYPTOCURRENCY: [KnownCategorySlug.BACKEND, KnownCategorySlug.STARTUPS],
  IOT: [KnownCategorySlug.BACKEND],

  // Architecture cluster
  ARCHITECTURE: [KnownCategorySlug.ARCHITECTURE],
  SYSTEM_DESIGN: [KnownCategorySlug.SYSTEM_DESIGN],
  DISTRIBUTED_SYSTEMS: [KnownCategorySlug.SYSTEM_DESIGN, KnownCategorySlug.ARCHITECTURE],
  MICROSERVICES: [KnownCategorySlug.ARCHITECTURE, KnownCategorySlug.BACKEND],
  PERFORMANCE: [KnownCategorySlug.ARCHITECTURE, KnownCategorySlug.BACKEND],
  PROGRAMMING: [KnownCategorySlug.BACKEND, KnownCategorySlug.FRONTEND],
  ALGORITHMS: [KnownCategorySlug.PAPERS, KnownCategorySlug.BACKEND],
  COMPUTER_SCIENCE: [KnownCategorySlug.PAPERS],
  OPEN_SOURCE: [KnownCategorySlug.GENERAL],
  DEVELOPER_TOOLS: [KnownCategorySlug.GENERAL],
  TESTING: [KnownCategorySlug.BACKEND, KnownCategorySlug.FRONTEND],

  // Startups / product
  STARTUPS: [KnownCategorySlug.STARTUPS],
  ENTREPRENEURSHIP: [KnownCategorySlug.STARTUPS],
  VENTURE_CAPITAL: [KnownCategorySlug.STARTUPS],
  BUSINESS: [KnownCategorySlug.STARTUPS],
  MARKETING: [KnownCategorySlug.STARTUPS],
  GROWTH: [KnownCategorySlug.STARTUPS],
  PRODUCT_MANAGEMENT: [KnownCategorySlug.STARTUPS],
  FINTECH: [KnownCategorySlug.STARTUPS],
  HEALTH_TECH: [KnownCategorySlug.STARTUPS],
  CLIMATE_TECH: [KnownCategorySlug.STARTUPS],
  EDTECH: [KnownCategorySlug.STARTUPS],

  // Research
  PAPERS: [KnownCategorySlug.PAPERS],
  SCIENCE: [KnownCategorySlug.PAPERS],
  MATH: [KnownCategorySlug.PAPERS],

  // Soft / general
  CAREER: [KnownCategorySlug.GENERAL],
  LEADERSHIP: [KnownCategorySlug.GENERAL],
  ENGINEERING_MANAGEMENT: [KnownCategorySlug.GENERAL],
  REMOTE_WORK: [KnownCategorySlug.GENERAL],
  PRODUCTIVITY: [KnownCategorySlug.GENERAL],
  WRITING: [KnownCategorySlug.GENERAL],
  TECHNOLOGY: [KnownCategorySlug.GENERAL],
  GENERAL: [KnownCategorySlug.GENERAL],
}

/** Resolve onboarding interests into the feed category slugs used on articles. */
export const resolveFeedCategoriesFromInterests = (interests: string[]): string[] => {
  const categories = new Set<string>()

  for (const interest of interests) {
    const mapped = INTEREST_TO_FEED_CATEGORIES[interest]
    if (mapped) {
      for (const category of mapped) categories.add(category)
    } else if (interest) {
      // Unknown interest that already matches a feed category slug
      categories.add(interest)
    }
  }

  return [...categories]
}
