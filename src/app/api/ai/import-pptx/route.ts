import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

async function extractTextFromTxBody(txBody: unknown): Promise<string> {
  if (!txBody || typeof txBody !== 'object') return ''
  const tb = txBody as Record<string, unknown>
  const rawParas = tb['a:p']
  const paras = Array.isArray(rawParas) ? rawParas : rawParas ? [rawParas] : []
  return paras.map((para: unknown) => {
    if (!para || typeof para !== 'object') return ''
    const p = para as Record<string, unknown>
    const rawRuns = p['a:r']
    const runs = Array.isArray(rawRuns) ? rawRuns : rawRuns ? [rawRuns] : []
    return runs.map((r: unknown) => {
      if (!r || typeof r !== 'object') return ''
      return ((r as Record<string, unknown>)['a:t'] as string) || ''
    }).join('')
  }).filter(Boolean).join('\n')
}

async function parsePptx(buffer: Buffer): Promise<{ title: string; body: string }[]> {
  const JSZip = (await import('jszip')).default
  const { XMLParser } = await import('fast-xml-parser')

  const zip = await JSZip.loadAsync(buffer)

  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '@_',
    isArray: (name: string) => ['p:sp', 'a:p', 'a:r'].includes(name),
  })

  const slideFiles = Object.keys(zip.files)
    .filter(name => /^ppt\/slides\/slide\d+\.xml$/.test(name))
    .sort((a, b) => {
      const numA = parseInt(a.match(/\d+/)?.[0] ?? '0')
      const numB = parseInt(b.match(/\d+/)?.[0] ?? '0')
      return numA - numB
    })

  console.log('[PPTX] slide files found:', slideFiles)

  const slides: { title: string; body: string }[] = []

  for (const slideFile of slideFiles) {
    const xml = await zip.files[slideFile].async('string')
    const parsed = parser.parse(xml) as Record<string, unknown>

    const sld = (parsed['p:sld'] ?? parsed['sld']) as Record<string, unknown> | undefined
    const cSld = sld?.['p:cSld'] as Record<string, unknown> | undefined
    const spTree = cSld?.['p:spTree'] as Record<string, unknown> | undefined
    const rawSps = spTree?.['p:sp']
    const sps = Array.isArray(rawSps) ? rawSps : rawSps ? [rawSps] : []

    let title = ''
    const bodyParts: string[] = []

    for (const sp of sps) {
      if (!sp || typeof sp !== 'object') continue
      const s = sp as Record<string, unknown>
      const nvSpPr = s['p:nvSpPr'] as Record<string, unknown> | undefined
      const nvPr = nvSpPr?.['p:nvPr'] as Record<string, unknown> | undefined
      const ph = nvPr?.['p:ph'] as Record<string, unknown> | undefined
      const phType = ph?.['@_type'] as string | undefined
      const isTitle = phType === 'title' || phType === 'ctrTitle'

      const txBody = s['p:txBody']
      const text = await extractTextFromTxBody(txBody)
      if (!text.trim()) continue

      if (isTitle) title = text.trim()
      else bodyParts.push(text.trim())
    }

    if (title || bodyParts.length) {
      slides.push({ title: title || `Slide ${slides.length + 1}`, body: bodyParts.join('\n') })
    }
  }

  return slides
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData()
    const file = formData.get('file') as File | null
    const courseContextRaw = formData.get('courseContext') as string | null

    if (!file) return NextResponse.json({ error: 'Fichier manquant' }, { status: 400 })

    const buffer = Buffer.from(await file.arrayBuffer())
    console.log('[PPTX] buffer size:', buffer.length, 'filename:', file.name)

    const rawSlides = await parsePptx(buffer)
    console.log('[PPTX] slides extraites:', rawSlides.length)

    if (!rawSlides.length) {
      return NextResponse.json({ error: 'Aucune slide trouvée dans le fichier' }, { status: 400 })
    }

    const courseContext = courseContextRaw ? JSON.parse(courseContextRaw) : {}

    function buildPrompt(batch: { title: string; body: string }[], offset: number) {
      const slidesText = batch.map((s, i) =>
        `[SLIDE ${offset + i + 1}]\nTitre: ${s.title}\nContenu: ${s.body || '(vide)'}`
      ).join('\n\n')
      return `Tu convertis des slides PowerPoint en JSON structuré pour une plateforme de cours de développement web.
Cours : "${courseContext.title || ''}" — ${courseContext.subject || ''} — ${courseContext.level || ''}.

RÈGLES IMPORTANTES :
- Si une slide parle d'une syntaxe, méthode, sélecteur ou fonction → type "code" avec un VRAI exemple de code complet et fonctionnel
- Si le contenu contient du code ou pseudo-code → type "code" obligatoirement
- Pour les slides "concept", génère TOUJOURS au moins 3 points clés pertinents avec icônes emoji
- Pour les slides "code" : écris du vrai code commenté, pas du pseudo-code. Ajoute une note explicative.
- Pour les cours jQuery/JS/CSS : PRIORITÉ aux slides code avec exemples pratiques réels
- N'invente pas de contenu, mais enrichis avec des exemples concrets basés sur le titre/contenu

${slidesText}

Réponds UNIQUEMENT avec un tableau JSON valide, sans markdown ni texte autour :
[{"type":"concept|code|exercise|title|quote|resource","title":"...","content":{...},"speaker_notes":"..."}]

Structures content par type :
- concept: { "body": "explication claire", "points": [{"icon":"emoji","title":"...","desc":"..."}] }
- code: { "filename": "exemple.js", "code": "// code réel et commenté\n...", "language": "javascript", "note": "explication courte" }
- exercise: { "level": "Débutant|Intermédiaire|Avancé", "duration": "X min", "steps": ["étape 1",...], "tip": "conseil" }
- title: { "overline": "module", "subtitle": "description", "meta": [{"label":"Niveau","value":"..."}] }
- quote: { "quote": "...", "author": "..." }
- resource: { "resources": [{"type":"Doc","title":"...","desc":"...","url":"..."}] }`
    }

    // Traitement par batches de 15 slides
    const BATCH_SIZE = 15
    const allSlides: unknown[] = []

    for (let i = 0; i < rawSlides.length; i += BATCH_SIZE) {
      const batch = rawSlides.slice(i, i + BATCH_SIZE)
      const response = await client.messages.create({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 4000,
        messages: [{ role: 'user', content: buildPrompt(batch, i) }],
      })

      const text = response.content[0].type === 'text' ? response.content[0].text : ''
      const cleaned = text.replace(/^```(?:json)?\s*/m, '').replace(/\s*```\s*$/m, '').trim()
      const jsonMatch = cleaned.match(/\[[\s\S]*\]/)

      if (jsonMatch) {
        try {
          const batchSlides = JSON.parse(jsonMatch[0])
          allSlides.push(...batchSlides)
        } catch (e) {
          console.error(`[PPTX] JSON parse error batch ${i}:`, e)
        }
      }
    }

    console.log('[PPTX] total slides générées:', allSlides.length)
    return NextResponse.json({ slides: allSlides })
  } catch (err) {
    console.error('[PPTX] erreur:', err)
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
