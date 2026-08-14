export type SummarizeInput = {
  title: string
  excerpt?: string | null
  category?: string
}

export type SummarizeOutput = {
  summary: string
  whyItMatters: string
  model: string
}

export interface AiProvider {
  summarize(input: SummarizeInput): Promise<SummarizeOutput>
}
