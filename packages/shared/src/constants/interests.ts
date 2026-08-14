export const MAX_INTERESTS = 50
export const MIN_INTERESTS = 3
/** Minimum shared-interest ratio (viewer coverage) to surface a writer's posts in the feed. */
export const INTEREST_FEED_OVERLAP_THRESHOLD = 0.7

export const MAX_MUTED_KEYWORDS = 30
export const MAX_MUTED_SOURCES = 100
/** Consecutive fetch failures before a source is auto-paused (ERROR). */
export const SOURCE_FAILURE_PAUSE_THRESHOLD = 3
/** Ranking multiplier applied when source.boost === 1 */
export const SOURCE_BOOST_MULTIPLIER = 1.2

/** Medium-style topic catalog for onboarding / profile interest picking. */
export const INTEREST_TOPIC_DEFINITIONS = [
  // Core tech (overlap with feed categories for ranking)
  { slug: 'AI', label: 'Artificial Intelligence' },
  { slug: 'MACHINE_LEARNING', label: 'Machine Learning' },
  { slug: 'DEEP_LEARNING', label: 'Deep Learning' },
  { slug: 'LLMS', label: 'Large Language Models' },
  { slug: 'GENERATIVE_AI', label: 'Generative AI' },
  { slug: 'PROMPT_ENGINEERING', label: 'Prompt Engineering' },
  { slug: 'COMPUTER_VISION', label: 'Computer Vision' },
  { slug: 'NLP', label: 'Natural Language Processing' },
  { slug: 'DATA_SCIENCE', label: 'Data Science' },
  { slug: 'DATA_ENGINEERING', label: 'Data Engineering' },
  { slug: 'ANALYTICS', label: 'Analytics' },

  { slug: 'FRONTEND', label: 'Frontend' },
  { slug: 'BACKEND', label: 'Backend' },
  { slug: 'FULL_STACK', label: 'Full Stack' },
  { slug: 'WEB_DEVELOPMENT', label: 'Web Development' },
  { slug: 'MOBILE_DEVELOPMENT', label: 'Mobile Development' },
  { slug: 'IOS', label: 'iOS' },
  { slug: 'ANDROID', label: 'Android' },
  { slug: 'REACT', label: 'React' },
  { slug: 'NEXT_JS', label: 'Next.js' },
  { slug: 'TYPESCRIPT', label: 'TypeScript' },
  { slug: 'JAVASCRIPT', label: 'JavaScript' },
  { slug: 'PYTHON', label: 'Python' },
  { slug: 'RUST', label: 'Rust' },
  { slug: 'GO', label: 'Go' },
  { slug: 'JAVA', label: 'Java' },
  { slug: 'SWIFT', label: 'Swift' },
  { slug: 'KOTLIN', label: 'Kotlin' },
  { slug: 'NODE_JS', label: 'Node.js' },

  { slug: 'ARCHITECTURE', label: 'Software Architecture' },
  { slug: 'SYSTEM_DESIGN', label: 'System Design' },
  { slug: 'DISTRIBUTED_SYSTEMS', label: 'Distributed Systems' },
  { slug: 'MICROSERVICES', label: 'Microservices' },
  { slug: 'APIS', label: 'APIs' },
  { slug: 'DATABASES', label: 'Databases' },
  { slug: 'POSTGRESQL', label: 'PostgreSQL' },
  { slug: 'REDIS', label: 'Redis' },
  { slug: 'GRAPHQL', label: 'GraphQL' },

  { slug: 'DEVOPS', label: 'DevOps' },
  { slug: 'CLOUD_COMPUTING', label: 'Cloud Computing' },
  { slug: 'AWS', label: 'AWS' },
  { slug: 'AZURE', label: 'Azure' },
  { slug: 'GCP', label: 'Google Cloud' },
  { slug: 'KUBERNETES', label: 'Kubernetes' },
  { slug: 'DOCKER', label: 'Docker' },
  { slug: 'INFRASTRUCTURE', label: 'Infrastructure' },
  { slug: 'SITE_RELIABILITY', label: 'Site Reliability' },
  { slug: 'OBSERVABILITY', label: 'Observability' },
  { slug: 'SECURITY', label: 'Cybersecurity' },
  { slug: 'PRIVACY', label: 'Privacy' },

  { slug: 'PROGRAMMING', label: 'Programming' },
  { slug: 'ALGORITHMS', label: 'Algorithms' },
  { slug: 'COMPUTER_SCIENCE', label: 'Computer Science' },
  { slug: 'OPEN_SOURCE', label: 'Open Source' },
  { slug: 'DEVELOPER_TOOLS', label: 'Developer Tools' },
  { slug: 'TESTING', label: 'Testing' },
  { slug: 'PERFORMANCE', label: 'Performance' },
  { slug: 'ACCESSIBILITY', label: 'Accessibility' },

  { slug: 'UX_DESIGN', label: 'UX Design' },
  { slug: 'UI_DESIGN', label: 'UI Design' },
  { slug: 'PRODUCT_DESIGN', label: 'Product Design' },
  { slug: 'PRODUCT_MANAGEMENT', label: 'Product Management' },

  { slug: 'STARTUPS', label: 'Startups' },
  { slug: 'ENTREPRENEURSHIP', label: 'Entrepreneurship' },
  { slug: 'VENTURE_CAPITAL', label: 'Venture Capital' },
  { slug: 'BUSINESS', label: 'Business' },
  { slug: 'MARKETING', label: 'Marketing' },
  { slug: 'GROWTH', label: 'Growth' },
  { slug: 'FINTECH', label: 'FinTech' },
  { slug: 'HEALTH_TECH', label: 'Health Tech' },
  { slug: 'CLIMATE_TECH', label: 'Climate Tech' },
  { slug: 'EDTECH', label: 'EdTech' },

  { slug: 'BLOCKCHAIN', label: 'Blockchain' },
  { slug: 'CRYPTOCURRENCY', label: 'Cryptocurrency' },
  { slug: 'QUANTUM_COMPUTING', label: 'Quantum Computing' },
  { slug: 'ROBOTICS', label: 'Robotics' },
  { slug: 'IOT', label: 'Internet of Things' },
  { slug: 'AR_VR', label: 'AR / VR' },
  { slug: 'GAME_DEVELOPMENT', label: 'Game Development' },

  { slug: 'PAPERS', label: 'Research Papers' },
  { slug: 'SCIENCE', label: 'Science' },
  { slug: 'MATH', label: 'Mathematics' },
  { slug: 'CAREER', label: 'Career' },
  { slug: 'LEADERSHIP', label: 'Leadership' },
  { slug: 'ENGINEERING_MANAGEMENT', label: 'Engineering Management' },
  { slug: 'REMOTE_WORK', label: 'Remote Work' },
  { slug: 'PRODUCTIVITY', label: 'Productivity' },
  { slug: 'WRITING', label: 'Writing' },
  { slug: 'TECHNOLOGY', label: 'Technology' },
  { slug: 'GENERAL', label: 'General' },
] as const

export type InterestTopicSlug = (typeof INTEREST_TOPIC_DEFINITIONS)[number]['slug']

export const INTEREST_TOPIC_SLUGS = INTEREST_TOPIC_DEFINITIONS.map(
  (topic) => topic.slug,
) as InterestTopicSlug[]

const INTEREST_LABEL_BY_SLUG = Object.fromEntries(
  INTEREST_TOPIC_DEFINITIONS.map((topic) => [topic.slug, topic.label]),
) as Record<string, string>

const INTEREST_SLUG_PATTERN = /^[A-Z][A-Z0-9_]{0,39}$/

export const isValidInterestSlug = (slug: string): boolean => INTEREST_SLUG_PATTERN.test(slug)

export const slugifyInterest = (label: string): string => {
  const slug = label
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/_+/g, '_')
    .slice(0, 40)

  return slug
}

export const interestLabelFromSlug = (slug: string): string => {
  const known = INTEREST_LABEL_BY_SLUG[slug]
  if (known) return known

  return slug
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

export const normalizeInterestSlug = (value: string): string | null => {
  const trimmed = value.trim()
  if (!trimmed) return null

  if (isValidInterestSlug(trimmed)) return trimmed

  const slug = slugifyInterest(trimmed)
  return isValidInterestSlug(slug) ? slug : null
}
