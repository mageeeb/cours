import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export async function POST(req: NextRequest) {
  const { title, subject } = await req.json()

  const response = await client.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 500,
    messages: [{
      role: 'user',
      content: `Génère des métadonnées pour un cours de développement web/design intitulé "${title}"${subject ? ` sur la matière "${subject}"` : ''}.

Réponds UNIQUEMENT avec un JSON valide (pas de markdown, pas de backticks) :
{
  "description": "1-2 phrases décrivant les objectifs pédagogiques",
  "tags": ["tag1", "tag2", "tag3"],
  "level": "Débutant" | "Intermédiaire" | "Avancé",
  "duration": 60
}`
    }]
  })

  const text = response.content[0].type === 'text' ? response.content[0].text : '{}'
  try {
    const clean = text.replace(/```json?|```/g, '').trim()
    return NextResponse.json(JSON.parse(clean))
  } catch {
    return NextResponse.json({ description: '', tags: [], level: 'Intermédiaire', duration: 60 })
  }
}
