import Anthropic from '@anthropic-ai/sdk'
import { GenerateEmailParams } from '@/types'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export async function generateColdEmail(params: GenerateEmailParams): Promise<{
  subject: string
  body: string
  error?: string
}> {
  try {
    const { lead, campaign, goal, tone = 'professional' } = params

    const toneGuide = {
      professional: 'formal, polished, and business-focused',
      friendly: 'warm, conversational, and approachable',
      direct: 'concise, bold, and straight to the point',
    }[tone]

    const prompt = `You are an expert B2B cold email copywriter. Generate a personalized cold outreach email.

LEAD INFORMATION:
- Name: ${lead.first_name} ${lead.last_name}
- Title: ${lead.title}
- Company: ${lead.company}
- Industry: ${lead.industry || 'Not specified'}
- Company Size: ${lead.company_size || 'Not specified'}
- Location: ${lead.location || 'Not specified'}

CAMPAIGN GOAL: ${campaign?.goal || goal || 'Schedule a discovery call to explore potential collaboration'}

TONE: ${toneGuide}

REQUIREMENTS:
1. Subject line: compelling, personalized, under 60 characters, no spam words
2. Opening: reference something specific about their company/role (not generic)
3. Value proposition: clearly state what problem you solve for their specific situation
4. Social proof: one brief credibility point (keep vague/general since we don't know the sender)
5. CTA: one clear, low-friction ask (e.g., "open to a 15-min call this week?")
6. Length: 100-150 words max for the body
7. NO: fake urgency, excessive exclamation marks, generic phrases like "I hope this finds you well"

Respond ONLY in this exact JSON format:
{
  "subject": "your subject line here",
  "body": "your email body here with \\n for line breaks"
}`

    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1024,
      messages: [{ role: 'user', content: prompt }],
    })

    const content = message.content[0]
    if (content.type !== 'text') throw new Error('Unexpected response type')

    const cleanJson = content.text.replace(/```json\n?|\n?```/g, '').trim()
    const parsed = JSON.parse(cleanJson)

    if (!parsed.subject || !parsed.body) throw new Error('Invalid email format returned')

    return { subject: parsed.subject, body: parsed.body }
  } catch (error: unknown) {
    const err = error as Error
    return {
      subject: '',
      body: '',
      error: err?.message || 'Failed to generate email',
    }
  }
}

export async function generateBulkEmails(params: GenerateEmailParams[]): Promise<{
  results: Array<{ leadId: string; subject: string; body: string; error?: string }>
}> {
  const results = []
  for (const param of params) {
    const result = await generateColdEmail(param)
    results.push({ leadId: param.lead.id, ...result })
    // Rate limiting - small delay between requests
    await new Promise(r => setTimeout(r, 300))
  }
  return { results }
}

export async function improveEmail(originalEmail: string, feedback: string): Promise<{
  improved: string
  error?: string
}> {
  try {
    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1024,
      messages: [{
        role: 'user',
        content: `Improve this cold email based on the feedback provided.

ORIGINAL EMAIL:
${originalEmail}

FEEDBACK: ${feedback}

Return ONLY the improved email text, no explanations.`,
      }],
    })

    const content = message.content[0]
    if (content.type !== 'text') throw new Error('Unexpected response type')

    return { improved: content.text }
  } catch (error: unknown) {
    const err = error as Error
    return { improved: '', error: err?.message || 'Failed to improve email' }
  }
}
