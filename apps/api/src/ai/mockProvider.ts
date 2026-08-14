import type { AiProvider, SummarizeInput, SummarizeOutput } from './provider'

const getSentences = (text: string, count = 2): string => {
  const sentences = text.match(/[^.!?]+[.!?]+/g) ?? [text]
  return sentences.slice(0, count).join(' ').trim()
}

export class MockAiProvider implements AiProvider {
  async summarize(input: SummarizeInput): Promise<SummarizeOutput> {
    const base = input.excerpt?.trim() || input.title
    const summary = getSentences(base) || input.title
    const category = input.category ?? 'tech'
    const keywords = input.title.split(' ').slice(0, 4).join(' ')

    return {
      summary,
      whyItMatters: `Relevant to ${category} — ${keywords} could impact how teams build and ship software.`,
      model: 'mock',
    }
  }
}
