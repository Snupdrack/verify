import { NextRequest, NextResponse } from "next/server";
import ZAI from 'z-ai-web-dev-sdk'

// ============================================================
// TYPES
// ============================================================

interface CompanyData {
  name: string
  rfc: string
  entityType: string
  legalStatus: string
  registrationDate: string
  address: string
  activity: string
  taxSituation: string
  lastFiling: string
}

interface NewsItem {
  title: string
  source: string
  date: string
  sentiment: 'positive' | 'neutral' | 'negative'
  snippet: string
  url: string
}

interface Director {
  name: string
  role: string
  linkedInUrl: string
  verified: boolean
  otherCompanies: number
  riskFlag: boolean
}

// ============================================================
// SDK HELPERS
// ============================================================

let zaiInstance: InstanceType<typeof ZAI> | null = null

async function getZAI() {
  if (!zaiInstance) {
    zaiInstance = await ZAI.create()
  }
  return zaiInstance
}

async function webSearch(query: string, num = 8) {
  const zai = await getZAI()
  const results = await zai.functions.invoke('web_search', { query, num })
  return results as Array<{
    url: string
    name: string
    snippet: string
    host_name: string
    rank: number
    date: string
  }>
}

async function readPage(url: string) {
  try {
    const zai = await getZAI()
    const result = await zai.functions.invoke('page_reader', { url })
    if (result?.data?.html) {
      const text = result.data.html
        .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
        .replace(/<[^>]*>/g, ' ')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/\s+/g, ' ')
        .trim()
      return { title: result.data.title || '', text, url }
    }
    return null
  } catch {
    return null
  }
}

async function askLLM(systemPrompt: string, userPrompt: string): Promise<string> {
  const zai = await getZAI()
  const completion = await zai.chat.completions.create({
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    temperature: 0.2,
  })
  return completion.choices[0]?.message?.content || ''
}

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

// ============================================================
// MODULE 1: LEGAL
// ============================================================

async function scrapeLegal(query: string, emitLog: (msg: string) => void) {
  const mod = 'legal'
  emitLog(`[${mod}] Iniciando módulo Legal para: "${query}"...`)
  await delay(300)

  emitLog(`[${mod}] Consultando registros gubernamentales (SAT, SIGER, Economía)...`)
  const govSearchResults = await webSearch(
    `"${query}" RFC sitio:sat.gob.mx OR sitio:economia.gob.mx OR sitio:gob.mx RFC registro`,
    8
  )
  emitLog(`[${mod}] Encontrados ${govSearchResults.length} resultados en fuentes gubernamentales`)

  emitLog(`[${mod}] Buscando datos de registro de la empresa en fuentes públicas...`)
  await delay(400)

  const generalSearch = await webSearch(
    `"${query}" RFC registro empresa México sociedad anónima`,
    5
  )

  const govUrls = govSearchResults
    .filter(r => r.url.includes('gob.mx') || r.url.includes('sat.'))
    .slice(0, 3)

  let govPageContent = ''
  for (const result of govUrls) {
    emitLog(`[${mod}] Leyendo: ${result.name?.substring(0, 50)}...`)
    const page = await readPage(result.url)
    if (page && page.text.length > 100) {
      govPageContent += `\n--- FUENTE: ${result.url} ---\n${page.text.substring(0, 3000)}\n`
    }
    await delay(200)
  }

  const allSnippets = [...govSearchResults, ...generalSearch]
    .map(r => `[${r.host_name}] ${r.name}: ${r.snippet}`)
    .join('\n')

  emitLog(`[${mod}] Procesando datos con LLM para extracción estructurada...`)
  await delay(300)

  const legalDataRaw = await askLLM(
    `Eres un analista legal experto en derecho corporativo mexicano. Extrae información legal de la empresa buscada.
Responde ÚNICAMENTE en JSON válido con esta estructura exacta:
{
  "name": "Nombre legal completo de la empresa",
  "rfc": "RFC si se encuentra, sino 'No disponible'",
  "entityType": "Tipo de sociedad (S.A. de C.V., S.A.P.I., etc.) o 'No determinado'",
  "legalStatus": "ACTIVO, SUSPENDIDO, LIQUIDACION, o 'No verificado'",
  "registrationDate": "Fecha de registro o 'No disponible'",
  "address": "Domicilio fiscal o 'No disponible'",
  "activity": "Actividad económica principal o 'No determinada'",
  "taxSituation": "Situación fiscal (Al corriente, Con adeudo, etc.) o 'No disponible'",
  "lastFiling": "Última declaración o 'No disponible'",
  "verified": true/false,
  "verificationSource": "Fuente de la verificación"
}
Si no encuentras información específica, usa los snippets de búsqueda para inferir lo que puedas. Si no hay datos, indica "No disponible".`,
    `Empresa buscada: "${query}"
    
Resultados de búsqueda gubernamental:
${allSnippets}

Contenido de páginas gubernamentales:
${govPageContent.substring(0, 5000)}`
  )

  let company: CompanyData
  let verified = false
  let verificationSource = 'Búsqueda en fuentes públicas'

  try {
    const cleaned = legalDataRaw.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
    const parsed = JSON.parse(cleaned)
    company = {
      name: parsed.name || query,
      rfc: parsed.rfc || 'No disponible',
      entityType: parsed.entityType || 'No determinado',
      legalStatus: parsed.legalStatus || 'No verificado',
      registrationDate: parsed.registrationDate || 'No disponible',
      address: parsed.address || 'No disponible',
      activity: parsed.activity || 'No determinada',
      taxSituation: parsed.taxSituation || 'No disponible',
      lastFiling: parsed.lastFiling || 'No disponible',
    }
    verified = parsed.verified || false
    verificationSource = parsed.verificationSource || 'Búsqueda en fuentes públicas'
    emitLog(`[${mod}] ✅ Datos legales extraídos: ${company.name} — Estatus: ${company.legalStatus}`)
  } catch {
    emitLog(`[${mod}] ⚠️ No se pudo parsear la respuesta del LLM. Usando datos parciales.`)
    company = {
      name: query,
      rfc: 'No disponible',
      entityType: 'No determinado',
      legalStatus: 'No verificado',
      registrationDate: 'No disponible',
      address: 'No disponible',
      activity: 'No determinada',
      taxSituation: 'No disponible',
      lastFiling: 'No disponible',
    }
  }

  return { company, verified, verificationSource }
}

// ============================================================
// MODULE 2: OSINT
// ============================================================

async function scrapeOSINT(query: string, emitLog: (msg: string) => void) {
  const mod = 'osint'
  emitLog(`[${mod}] Iniciando módulo OSINT - Reputación y Noticias para: "${query}"...`)
  await delay(300)

  emitLog(`[${mod}] Buscando menciones negativas: fraude, demanda, quiebra, estafa...`)
  const negativeSearch = await webSearch(
    `"${query}" fraude OR demanda OR quiebra OR estafa OR lavado OR multa OR sanción`,
    8
  )
  emitLog(`[${mod}] Encontrados ${negativeSearch.length} resultados de menciones negativas`)

  emitLog(`[${mod}] Buscando menciones positivas y generales...`)
  await delay(300)
  const positiveSearch = await webSearch(
    `"${query}" éxito OR expansión OR certificación OR premio OR crecimiento`,
    5
  )

  const negativeUrls = negativeSearch.slice(0, 3)
  let articleDetails: Array<{ title: string; content: string; url: string }> = []

  for (const result of negativeUrls) {
    emitLog(`[${mod}] Analizando artículo: ${result.name?.substring(0, 50)}...`)
    const page = await readPage(result.url)
    if (page && page.text.length > 100) {
      articleDetails.push({
        title: page.title || result.name,
        content: page.text.substring(0, 2000),
        url: result.url,
      })
    }
    await delay(200)
  }

  emitLog(`[${mod}] Ejecutando análisis de sentimiento con LLM...`)
  await delay(300)

  const allResults = [...negativeSearch, ...positiveSearch]
  const snippetsForLLM = allResults
    .map(r => `[${r.host_name}] ${r.name}: ${r.snippet} (fecha: ${r.date})`)
    .join('\n')

  const articlesForLLM = articleDetails
    .map(a => `--- ARTÍCULO: ${a.title} (${a.url}) ---\n${a.content.substring(0, 1500)}`)
    .join('\n\n')

  const osintDataRaw = await askLLM(
    `Eres un analista de inteligencia OSINT especializado en reputación corporativa. Analiza las menciones de la empresa y responde ÚNICAMENTE en JSON válido:
{
  "news": [
    {
      "title": "Título del artículo",
      "source": "Nombre del medio",
      "date": "Fecha del artículo o 'Fecha no disponible'",
      "sentiment": "positive" | "neutral" | "negative",
      "snippet": "Resumen de 1-2 oraciones del contenido",
      "url": "URL original"
    }
  ],
  "riskKeywords": ["palabra1", "palabra2"],
  "overallSentiment": "positive" | "neutral" | "negative" | "mixed",
  "reputationSummary": "Resumen de 2-3 oraciones sobre la reputación general"
}
Incluye hasta 8 artículos más relevantes. Clasifica el sentimiento de cada uno. Identifica palabras clave de riesgo.`,
    `Empresa: "${query}"

Snippets de búsqueda:
${snippetsForLLM}

Contenido de artículos analizados:
${articlesForLLM.substring(0, 6000)}`
  )

  let news: NewsItem[] = []
  let riskKeywords: string[] = []

  try {
    const cleaned = osintDataRaw.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
    const parsed = JSON.parse(cleaned)
    news = (parsed.news || []).map((n: any) => ({
      title: n.title || 'Sin título',
      source: n.source || 'Fuente desconocida',
      date: n.date || 'Fecha no disponible',
      sentiment: n.sentiment || 'neutral',
      snippet: n.snippet || '',
      url: n.url || '#',
    }))
    riskKeywords = parsed.riskKeywords || []

    const negCount = news.filter(n => n.sentiment === 'negative').length
    if (negCount > 0) {
      emitLog(`[${mod}] ⚠️ ALERTA: ${negCount} menciones negativas detectadas en medios`)
    }
    emitLog(`[${mod}] ✅ OSINT completo: ${news.length} artículos procesados y clasificados`)
  } catch {
    emitLog(`[${mod}] ⚠️ Error parseando OSINT. Usando datos de búsqueda directa.`)
    news = allResults.slice(0, 8).map(r => ({
      title: r.name || 'Sin título',
      source: r.host_name || 'Fuente desconocida',
      date: r.date || 'Fecha no disponible',
      sentiment: (negativeSearch.includes(r) ? 'negative' : 'neutral') as NewsItem['sentiment'],
      snippet: r.snippet || '',
      url: r.url,
    }))
  }

  const negativeMentions = news.filter(n => n.sentiment === 'negative').length
  const positiveMentions = news.filter(n => n.sentiment === 'positive').length

  return {
    totalMentions: news.length,
    negativeMentions,
    positiveMentions,
    news,
    riskKeywords,
  }
}

// ============================================================
// MODULE 3: CORPORATE
// ============================================================

async function scrapeCorporate(query: string, emitLog: (msg: string) => void) {
  const mod = 'corporate'
  emitLog(`[${mod}] Iniciando módulo de Estructura Corporativa para: "${query}"...`)
  await delay(300)

  emitLog(`[${mod}] Buscando directivos y dueños en LinkedIn y fuentes corporativas...`)
  const linkedInSearch = await webSearch(
    `"${query}" director OR CEO OR fundador OR presidente OR socio site:linkedin.com`,
    6
  )
  emitLog(`[${mod}] Encontrados ${linkedInSearch.length} perfiles de directivos`)

  emitLog(`[${mod}] Buscando estructura corporativa y accionistas...`)
  await delay(300)
  const corpSearch = await webSearch(
    `"${query}" accionistas OR socios OR directivos OR consejo administración estructura corporativa`,
    5
  )

  let profileDetails: Array<{ title: string; content: string; url: string }> = []
  const liUrls = linkedInSearch.slice(0, 3)

  for (const result of liUrls) {
    emitLog(`[${mod}] Leyendo perfil: ${result.name?.substring(0, 50)}...`)
    const page = await readPage(result.url)
    if (page && page.text.length > 50) {
      profileDetails.push({
        title: page.title || result.name,
        content: page.text.substring(0, 2000),
        url: result.url,
      })
    }
    await delay(200)
  }

  emitLog(`[${mod}] Extrayendo estructura de directivos con LLM...`)
  await delay(300)

  const allResults = [...linkedInSearch, ...corpSearch]
  const snippetsForLLM = allResults
    .map(r => `[${r.host_name}] ${r.name}: ${r.snippet}`)
    .join('\n')

  const profilesForLLM = profileDetails
    .map(p => `--- PERFIL: ${p.title} (${p.url}) ---\n${p.content.substring(0, 1500)}`)
    .join('\n\n')

  const corpDataRaw = await askLLM(
    `Eres un analista corporativo especializado en estructuras de negocios. Extrae la información de directivos de la empresa.
Responde ÚNICAMENTE en JSON válido:
{
  "directors": [
    {
      "name": "Nombre completo del directivo",
      "role": "Cargo en la empresa",
      "linkedInUrl": "URL de LinkedIn o cadena vacía",
      "verified": true/false,
      "otherCompanies": número de otras empresas vinculadas (0 si no se sabe),
      "riskFlag": true/false
    }
  ],
  "totalCompaniesLinked": número total de sociedades vinculadas a todos los directivos,
  "networkRisk": "low" | "medium" | "high",
  "structureSummary": "Resumen de 2-3 oraciones sobre la estructura corporativa"
}
Marca riskFlag=true si el directivo tiene múltiples sociedades (más de 3), o si hay indicios de estructuras complejas.
Si no encuentras información de directivos, devuelve directors como array vacío.`,
    `Empresa: "${query}"

Resultados de búsqueda de directivos:
${snippetsForLLM}

Contenido de perfiles encontrados:
${profilesForLLM.substring(0, 5000)}`
  )

  let directors: Director[] = []
  let totalCompaniesLinked = 0
  let networkRisk: 'low' | 'medium' | 'high' = 'low'

  try {
    const cleaned = corpDataRaw.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
    const parsed = JSON.parse(cleaned)
    directors = (parsed.directors || []).map((d: any) => ({
      name: d.name || 'Desconocido',
      role: d.role || 'Cargo no determinado',
      linkedInUrl: d.linkedInUrl || '',
      verified: d.verified || false,
      otherCompanies: d.otherCompanies || 0,
      riskFlag: d.riskFlag || false,
    }))
    totalCompaniesLinked = parsed.totalCompaniesLinked || directors.reduce((acc: number, d: Director) => acc + d.otherCompanies, 0)
    networkRisk = parsed.networkRisk || 'low'

    const flagged = directors.filter(d => d.riskFlag).length
    if (flagged > 0) {
      emitLog(`[${mod}] 🚩 ${flagged} directivos con banderas de riesgo detectadas`)
    }
    emitLog(`[${mod}] ✅ Mapeo corporativo completo: ${directors.length} directivos identificados`)
  } catch {
    emitLog(`[${mod}] ⚠️ Error parseando datos corporativos. Usando datos parciales.`)
  }

  return { directors, totalCompaniesLinked, networkRisk }
}

// ============================================================
// MAIN
// ============================================================

export async function POST(request: NextRequest) {
  const { query } = await request.json()

  if (!query || typeof query !== 'string') {
    return NextResponse.json({ error: 'Query is required' }, { status: 400 })
  }

  const logs: string[] = []
  const emitLog = (msg: string) => {
    logs.push(msg)
    console.log(msg)
  }

  emitLog(`🚀 Iniciando Background Check REAL para: "${query}"`)
  emitLog(`⚙️ Conectando a fuentes de datos reales (web_search + page_reader + LLM)...`)
  emitLog(`📋 Lanzando 3 módulos de scraping en paralelo...`)

  try {
    const [legalResult, osintResult, corporateResult] = await Promise.all([
      scrapeLegal(query, emitLog).catch(e => {
        emitLog(`[legal] ❌ Error en módulo Legal: ${(e as Error).message}`)
        return null
      }),
      scrapeOSINT(query, emitLog).catch(e => {
        emitLog(`[osint] ❌ Error en módulo OSINT: ${(e as Error).message}`)
        return null
      }),
      scrapeCorporate(query, emitLog).catch(e => {
        emitLog(`[corporate] ❌ Error en módulo Corporativo: ${(e as Error).message}`)
        return null
      }),
    ])

    // Calculate risk score
    emitLog(`📊 Calculando score de riesgo consolidado...`)
    let riskScore = 0
    const riskFactors: string[] = []

    if (legalResult) {
      if (legalResult.company.legalStatus === 'SUSPENDIDO' || legalResult.company.legalStatus === 'LIQUIDACION') {
        riskScore += 30
        riskFactors.push(`Estatus legal: ${legalResult.company.legalStatus}`)
      } else if (legalResult.company.legalStatus === 'ACTIVO') {
        riskScore -= 5
      } else if (legalResult.company.legalStatus === 'No verificado') {
        riskScore += 20
        riskFactors.push('No se pudo verificar el estatus legal de la empresa')
      }
      if (legalResult.company.taxSituation.toLowerCase().includes('adeudo') || legalResult.company.taxSituation.toLowerCase().includes('crédito fiscal')) {
        riskScore += 20
        riskFactors.push('Adeudo fiscal detectado')
      } else if (legalResult.company.taxSituation.toLowerCase().includes('corriente')) {
        riskScore -= 5
      }
      if (!legalResult.verified) {
        riskScore += 15
        riskFactors.push('Entidad no verificada en registros oficiales')
      }
    } else {
      riskScore += 25
      riskFactors.push('No se pudo obtener información legal')
    }

    if (osintResult) {
      riskScore += osintResult.negativeMentions * 5
      riskScore -= osintResult.positiveMentions * 2
      if (osintResult.negativeMentions >= 3) {
        riskFactors.push(`${osintResult.negativeMentions} menciones negativas en medios de comunicación`)
      }
      if (osintResult.riskKeywords.length > 0) {
        riskFactors.push(`Palabras clave de riesgo detectadas: ${osintResult.riskKeywords.slice(0, 3).join(', ')}`)
      }
    } else {
      riskScore += 10
      riskFactors.push('No se pudo obtener información de reputación')
    }

    if (corporateResult) {
      if (corporateResult.networkRisk === 'high') {
        riskScore += 20
        riskFactors.push('Estructura corporativa de alto riesgo (múltiples sociedades vinculadas)')
      } else if (corporateResult.networkRisk === 'medium') {
        riskScore += 10
        riskFactors.push('Estructura corporativa con riesgo moderado')
      }
      const flaggedDirectors = corporateResult.directors.filter(d => d.riskFlag)
      if (flaggedDirectors.length > 0) {
        riskFactors.push(`${flaggedDirectors.length} directivos con banderas de riesgo: ${flaggedDirectors.map(d => d.name).join(', ')}`)
      }
    }

    riskScore = Math.max(0, Math.min(100, riskScore))
    
    let riskLevel = 'low'
    if (riskScore >= 70) riskLevel = 'high'
    else if (riskScore >= 40) riskLevel = 'medium'

    const finalResult = {
      legal: legalResult,
      osint: osintResult,
      corporate: corporateResult,
      riskScore,
      riskLevel,
      riskFactors: riskFactors.length > 0 ? riskFactors : ['No se detectaron factores de riesgo significativos'],
    }

    emitLog(`✅ Verificación completada. Score de Riesgo: ${riskScore}/100 — Nivel: ${riskLevel.toUpperCase()}`)

    return NextResponse.json({ result: finalResult, logs })
  } catch (error: any) {
    emitLog(`❌ Error fatal: ${error.message}`)
    return NextResponse.json({ error: error.message, logs }, { status: 500 })
  }
}
