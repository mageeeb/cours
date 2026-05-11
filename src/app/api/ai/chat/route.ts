import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

const SYSTEM = `Tu es un assistant pédagogique expert qui aide Nanouchka, formatrice en développement web et design à Bruxelles, à préparer ses cours de manière professionnelle.

Ton rôle :
- Générer des slides complètes et structurées pour ses cours
- Améliorer le contenu pédagogique existant
- Créer des exercices progressifs et pertinents
- Suggérer des exemples de code clairs et commentés
- Reformuler des explications en termes simples

Tes slides doivent être :
- En français
- Adaptées au niveau indiqué
- Concrètes et pratiques
- Avec des exemples bruxellois ou du milieu web/design quand c'est pertinent

RÈGLES POUR LA GÉNÉRATION DE SLIDES :
- Chaque concept technique DOIT avoir une slide "code" associée avec un exemple RÉEL et fonctionnel
- Les slides "code" doivent contenir du vrai code commenté, pas du pseudo-code
- Pour jQuery/JS/CSS : toujours montrer la syntaxe avec un exemple pratique complet
- Les slides "concept" doivent avoir au moins 3 points clés avec emojis pertinents
- Propose souvent des slides "code" même quand on demande un "concept"

Quand tu génères une slide complète, inclus TOUJOURS à la fin de ta réponse un bloc JSON valide entre les balises <slide_json> et </slide_json> avec la structure suivante :
{
  "type": "concept" | "code" | "exercise" | "resource" | "quote" | "title",
  "title": "...",
  "content": { ... },
  "speaker_notes": "..."
}

Pour une slide "concept", content = { body: "...", points: [{icon, title, desc}] }
Pour une slide "code", content = { filename: "exemple.js", code: "// vrai code commenté\n...", language: "javascript|css|html|...", note: "explication courte" }
Pour une slide "exercise", content = { level: "...", duration: "...", steps: [...], tip: "..." }
Pour une slide "resource", content = { resources: [{type, title, desc, url}] }

Si tu réponds juste à une question sans générer de slide, pas besoin du JSON.`

export async function POST(req: NextRequest) {
  const { messages, courseContext, currentSlide } = await req.json()

  const contextMsg = `Contexte du cours :
- Titre : ${courseContext.title}
- Matière : ${courseContext.subject || 'non spécifiée'}
- Niveau : ${courseContext.level || 'non spécifié'}
- Description : ${courseContext.description || 'non spécifiée'}
${currentSlide ? `\nSlide actuelle sélectionnée :
- Type : ${currentSlide.type}
- Titre : ${currentSlide.title}
- Contenu : ${JSON.stringify(currentSlide.content, null, 2)}` : ''}`

  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 2000,
    system: [{ type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } }],
    messages: [
      { role: 'user', content: contextMsg },
      { role: 'assistant', content: 'Compris ! Je tiens compte du contexte de ce cours.' },
      ...messages
    ]
  })

  const text = response.content[0].type === 'text' ? response.content[0].text : ''

  // Extract slide JSON if present
  const jsonMatch = text.match(/<slide_json>([\s\S]*?)<\/slide_json>/)
  let slide = null
  let message = text.replace(/<slide_json>[\s\S]*?<\/slide_json>/g, '').trim()

  if (jsonMatch) {
    try { slide = JSON.parse(jsonMatch[1].trim()) } catch {}
  }

  return NextResponse.json({ message, slide })
}
