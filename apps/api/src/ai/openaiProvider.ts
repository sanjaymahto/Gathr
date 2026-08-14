import OpenAI from 'openai'
import { env } from '../config/env'
import type { AiProvider, SummarizeInput, SummarizeOutput } from './provider'
import { MockAiProvider } from './mockProvider'

export class OpenAiProvider implements AiProvider {
  private client: OpenAI

  constructor() {
    this.client = new OpenAI({
      apiKey: env.openaiApiKey,
      baseURL: env.openaiBaseUrl,
    })
  }

  async summarize(input: SummarizeInput): Promise<SummarizeOutput> {
    const prompt = `Summarize this tech article and explain why it matters to software engineers.

Title: ${input.title}
Excerpt: ${input.excerpt ?? 'N/A'}
Category: ${input.category ?? 'General'}

Respond in JSON with keys: summary (2-3 sentences), whyItMatters (1-2 sentences).`

    const response = await this.client.chat.completions.create({
      model: env.openaiModel,
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
    })

    const content = response.choices[0]?.message?.content
    if (!content) {
      throw new Error('Empty AI response')
    }

    const parsed = JSON.parse(content) as { summary: string; whyItMatters: string }

    return {
      summary: parsed.summary,
      whyItMatters: parsed.whyItMatters,
      model: env.openaiModel,
    }
  }
}

export const createAiProvider = (): AiProvider => {
  if (env.openaiApiKey) {
    return new OpenAiProvider()
  }
  return new MockAiProvider()
}
