// src/lib/ai/description-generator.ts
//
// EveKart Stores — AI Product Description Generator
//
// Admin-only, on-demand tool: given a product title + category + a few
// attributes (and optionally an image), generates an SEO-optimized title,
// short description, full description, and bullet points. This is a
// deliberate contrast to the recommendation engine — here an LLM call is
// the RIGHT tool, because it's a one-time admin action (not a hot path),
// the cost is amortized across the product's entire lifetime, and natural
// language generation is what LLMs are actually good at.
//
// Uses Anthropic's Messages API directly (no SDK dependency) so it stays
// consistent with the rest of this codebase's lightweight fetch-based
// integrations (see src/lib/integrations/razorpay, /shiprocket).

interface GenerateDescriptionParams {
  title: string
  category: string
  collection?: string
  keyAttributes?: string[]  // e.g. ["100% cotton", "machine washable", "available in 5 colors"]
  priceRange?: 'budget' | 'mid-range' | 'premium'
  imageBase64?: string      // optional — if provided, Claude can describe what it sees
  language?: string         // 'en', 'hi', 'ta', etc. — defaults to English
}

export interface GeneratedDescription {
  seoTitle: string
  shortDescription: string
  description: string       // HTML, ready to drop into the product's description field
  bulletPoints: string[]
  suggestedTags: string[]
}

const ANTHROPIC_API_URL = 'https://api.anthropic.com/v1/messages'

export async function generateProductDescription(params: GenerateDescriptionParams): Promise<GeneratedDescription> {
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    throw new Error('ANTHROPIC_API_KEY not configured. Add it to your .env.local to use the AI description generator.')
  }

  const attributesLine = params.keyAttributes?.length
    ? `Key attributes: ${params.keyAttributes.join(', ')}.`
    : ''
  const priceLine = params.priceRange
    ? `Position this as a ${params.priceRange} product.`
    : ''
  const languageLine = params.language && params.language !== 'en'
    ? `Write the output in ${params.language}, but keep all JSON keys in English.`
    : ''

  const systemPrompt = `You are a product copywriter for EveKart Stores, an Indian e-commerce platform. You write accurate, conversion-focused product descriptions. You NEVER invent specific factual claims (exact measurements, certifications, technical specs) that weren't provided to you — if attributes are missing, write generic-but-honest marketing language instead of fabricating numbers. You always respond with ONLY valid JSON, no markdown fences, no preamble.`

  const userPrompt = `Generate a product listing for:
Title: ${params.title}
Category: ${params.category}${params.collection ? ` > ${params.collection}` : ''}
${attributesLine}
${priceLine}
${languageLine}

Respond with ONLY this exact JSON structure, nothing else:
{
  "seoTitle": "60 chars max, includes the product name and a key benefit, optimized for Google search",
  "shortDescription": "1-2 sentences, shown on product cards and search results",
  "description": "3-4 paragraphs as HTML using <p> tags, persuasive but honest, no fabricated specifications",
  "bulletPoints": ["5-6 short scannable feature bullets, each under 12 words"],
  "suggestedTags": ["6-8 lowercase single or two-word search tags for this product"]
}`

  const messages: Array<{ role: 'user'; content: unknown }> = [
    {
      role: 'user',
      content: params.imageBase64
        ? [
            { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: params.imageBase64 } },
            { type: 'text', text: userPrompt + '\n\nUse the attached product image to inform the description, but still do not invent specs not visible or stated.' },
          ]
        : userPrompt,
    },
  ]

  const response = await fetch(ANTHROPIC_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-6',
      max_tokens: 1200,
      system: systemPrompt,
      messages,
    }),
  })

  if (!response.ok) {
    const errBody = await response.text().catch(() => '')
    throw new Error(`AI generation failed (${response.status}): ${errBody.slice(0, 200)}`)
  }

  const data = await response.json()
  const textBlock = data.content?.find((b: { type: string }) => b.type === 'text')
  if (!textBlock?.text) throw new Error('AI response contained no text content')

  // Strip markdown fences defensively in case the model wraps the JSON anyway
  const cleaned = textBlock.text.replace(/^```json\s*|```\s*$/g, '').trim()

  let parsed: GeneratedDescription
  try {
    parsed = JSON.parse(cleaned)
  } catch {
    throw new Error('AI response was not valid JSON. Try again, or edit the description manually.')
  }

  // Defensive shape validation — never hand back a half-formed object to the admin UI
  if (!parsed.seoTitle || !parsed.description || !Array.isArray(parsed.bulletPoints)) {
    throw new Error('AI response was missing required fields. Try again.')
  }

  return {
    seoTitle: parsed.seoTitle.slice(0, 70), // hard-cap even if the model overshoots
    shortDescription: parsed.shortDescription ?? '',
    description: parsed.description,
    bulletPoints: parsed.bulletPoints.slice(0, 8),
    suggestedTags: (parsed.suggestedTags ?? []).slice(0, 10).map((t: string) => t.toLowerCase()),
  }
}
