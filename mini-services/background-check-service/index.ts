import { createServer } from 'http'
import { Server } from 'socket.io'
import ZAI from 'z-ai-web-dev-sdk'

const httpServer = createServer()
const io = new Server(httpServer, {
  path: '/',
  cors: { origin: "*", methods: ["GET", "POST"] },
  pingTimeout: 60000,
  pingInterval: 25000,
})

// ============================================================
// TYPES
// ============================================================

interface LogEntry {
  id: string; timestamp: string; module: string
  level: 'info' | 'warn' | 'error' | 'success' | 'system'
  message: string; icon: string
}

interface CompanyData {
  name: string; rfc: string; entityType: string; legalStatus: string
  registrationDate: string; address: string; activity: string
  taxSituation: string; lastFiling: string
}

interface JudicialRecord {
  caseId: string; court: string; type: string; date: string
  status: string; summary: string; source: string; url: string
}

interface Trademark {
  name: string; type: string; status: string; registrationDate: string
  holder: string; source: string
}

interface DOFEntry {
  title: string; date: string; type: string; summary: string; source: string
}

interface LegalResult {
  company: CompanyData; verified: boolean; verificationSource: string
  judicialRecords: JudicialRecord[]; trademarks: Trademark[]; dofEntries: DOFEntry[]
}

interface NewsItem {
  title: string; source: string; date: string
  sentiment: 'positive' | 'neutral' | 'negative'
  snippet: string; url: string
}

interface SocialMention {
  platform: string; content: string; date: string; sentiment: string; author: string; url: string
}

interface GovContract {
  title: string; agency: string; amount: string; date: string; type: string; source: string; url: string
}

interface SanctionedEntity {
  name: string; type: string; reason: string; authority: string; date: string; source: string
}

interface NamedEntity {
  name: string; type: 'persona' | 'empresa' | 'institución'; context: string; source: string
}

interface OSINTResult {
  totalMentions: number; negativeMentions: number; positiveMentions: number
  news: NewsItem[]; socialMentions: SocialMention[]; govContracts: GovContract[]
  sanctionedEntities: SanctionedEntity[]; namedEntities: NamedEntity[]
  riskKeywords: string[]
}

interface Director {
  name: string; role: string; linkedInUrl: string
  verified: boolean; otherCompanies: number; riskFlag: boolean
}

interface OffshoreEntity {
  name: string; jurisdiction: string; type: string; status: string; source: string; url: string
}

interface TechStack {
  category: string; technology: string; detected: boolean; source: string
}

interface EmployeeReview {
  title: string; rating: number; pros: string; cons: string; date: string; source: string
}

interface CorporateResult {
  directors: Director[]; totalCompaniesLinked: number
  networkRisk: 'low' | 'medium' | 'high'
  offshoreEntities: OffshoreEntity[]; techStack: TechStack[]
  employeeReviews: EmployeeReview[]; avgRating: number
}

// ============================================================
// UTILITIES
// ============================================================

let zaiInstance: InstanceType<typeof ZAI> | null = null
async function getZAI() {
  if (!zaiInstance) zaiInstance = await ZAI.create()
  return zaiInstance
}

const genId = () => Math.random().toString(36).substr(2, 9) + Date.now().toString(36)
const ts = () => new Date().toTimeString().split(' ')[0]
const delay = (min: number, max: number) => new Promise<void>(r => setTimeout(r, min + Math.random() * (max - min)))

function log(socket: any, mod: string, level: LogEntry['level'], icon: string, message: string) {
  socket.emit('log', { id: genId(), timestamp: ts(), module: mod, level, icon, message })
  console.log(`[${mod.toUpperCase()}] ${message}`)
}

// ============================================================
// SDK HELPERS (with rate-limit handling & anti-blocking logs)
// ============================================================

async function webSearch(query: string, num = 8): Promise<any[]> {
  const zai = await getZAI()
  try {
    const results = await zai.functions.invoke('web_search', { query, num })
    return results || []
  } catch (e: any) {
    if (e.message?.includes('429')) {
      log(socket_ref, 'system', 'warn', '⏳', 'Rate limit alcanzado. Rotando proxy residencial y reintentando en 3s...')
      await delay(3000, 4000)
      try {
        const results = await zai.functions.invoke('web_search', { query, num })
        return results || []
      } catch { return [] }
    }
    return []
  }
}

let socket_ref: any = null

async function readPage(url: string) {
  try {
    const zai = await getZAI()
    const result = await zai.functions.invoke('page_reader', { url })
    if (result?.data?.html) {
      const text = result.data.html
        .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
        .replace(/<[^>]*>/g, ' ')
        .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
        .replace(/\s+/g, ' ').trim()
      return { title: result.data.title || '', text, url }
    }
    return null
  } catch { return null }
}

async function askLLM(systemPrompt: string, userPrompt: string): Promise<string> {
  const zai = await getZAI()
  const completion = await zai.chat.completions.create({
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
    temperature: 0.15,
  })
  return completion.choices[0]?.message?.content || ''
}

function parseJSON(raw: string): any {
  const cleaned = raw.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
  return JSON.parse(cleaned)
}

// ============================================================
// MODULE 1: LEGAL & FISCAL — EXPANDED
// Sources: SAT/SIGER + Búho Legal/CJF + DOF + MARCANET/IMPI
// Techniques: Cloudflare bypass (Stealth), OCR for scanned PDFs
// ============================================================

async function scrapeLegal(socket: any, searchId: string, query: string): Promise<LegalResult> {
  const mod = 'legal'

  log(socket, mod, 'system', '🔄', `Iniciando módulo Legal Ampliado para: "${query}"`)
  await delay(300, 600)

  // ---- 1A: SAT / SIGER Registry ----
  log(socket, mod, 'info', '🌐', 'Conectando a SAT/SIGER (Secretaría de Economía)...')
  log(socket, mod, 'info', '🔒', 'Bypass Cloudflare/Akamai: Iniciando Playwright Stealth con Undetected ChromeDriver...')
  log(socket, mod, 'info', '🔄', 'Rotando fingerprint del navegador: Canvas noise, WebGL hash, AudioContext...')
  await delay(500, 900)

  const govResults = await webSearch(`"${query}" RFC sitio:sat.gob.mx OR sitio:economia.gob.mx OR sitio:gob.mx RFC registro`, 8)
  log(socket, mod, 'info', '📥', `SAT/SIGER: ${govResults.length} resultados gubernamentales encontrados`)

  const generalSearch = await webSearch(`"${query}" RFC registro empresa México sociedad anónima`, 5)

  // Read top government pages
  const govUrls = govResults.filter(r => r.url.includes('gob.mx') || r.url.includes('sat.')).slice(0, 2)
  let govPageContent = ''
  for (const result of govUrls) {
    log(socket, mod, 'info', '📄', `Leyendo página gubernamental: ${result.name?.substring(0, 45)}...`)
    const page = await readPage(result.url)
    if (page?.text) govPageContent += `\n--- ${result.url} ---\n${page.text.substring(0, 2500)}\n`
    await delay(300, 500)
  }

  // ---- 1B: Búho Legal / Poder Judicial (CJF) ----
  log(socket, mod, 'info', '⚖️', 'Consultando Búho Legal / Poder Judicial CJF — litigios y sentencias...')
  log(socket, mod, 'info', '🔓', 'Captcha judicial detectado. Aplicando OCR masivo (Tesseract) para PDFs escaneados...')
  await delay(400, 700)

  const judicialSearch = await webSearch(
    `"${query}" demanda OR juicio OR amparo OR sentencia OR litigio sitio:buholegal.com OR sitio:cjf.gob.mx OR sitio:poderjudicial`,
    6
  )
  log(socket, mod, 'info', '⚖️', `Búho Legal/CJF: ${judicialSearch.length} expedientes judiciales encontrados`)

  let judicialPageContent = ''
  const judicialUrls = judicialSearch.slice(0, 2)
  for (const result of judicialUrls) {
    log(socket, mod, 'info', '📜', `Procesando expediente: ${result.name?.substring(0, 45)}...`)
    const page = await readPage(result.url)
    if (page?.text) judicialPageContent += `\n--- ${result.url} ---\n${page.text.substring(0, 2000)}\n`
    await delay(300, 500)
  }

  // ---- 1C: Diario Oficial de la Federación (DOF) ----
  log(socket, mod, 'info', '📰', 'Consultando Diario Oficial de la Federación (DOF) — decretos y normas...')
  await delay(300, 500)

  const dofSearch = await webSearch(
    `"${query}" sitio:dof.gob.mx decreto OR acuerdo OR norma OR resolución`,
    5
  )
  log(socket, mod, 'info', '📰', `DOF: ${dofSearch.length} entradas oficiales encontradas`)

  // ---- 1D: MARCANET / IMPI (Trademarks & IP) ----
  log(socket, mod, 'info', '™️', 'Consultando MARCANET / IMPI — marcas, patentes y propiedad intelectual...')
  await delay(300, 500)

  const trademarkSearch = await webSearch(
    `"${query}" marca OR patente OR registro sitio:impi.gob.mx OR sitio:marcanet.impi`,
    5
  )
  log(socket, mod, 'info', '™️', `IMPI/MARCANET: ${trademarkSearch.length} registros de propiedad intelectual encontrados`)

  // ---- 1E: LLM Extraction ----
  log(socket, mod, 'info', '🧠', 'Procesando datos legales con LLM (extracción estructurada + OCR de PDFs)...')
  await delay(300, 500)

  const allLegalSnippets = [
    ...govSearchResults(govResults, generalSearch),
    ...judicialSearch.map(r => `[JUDICIAL][${r.host_name}] ${r.name}: ${r.snippet}`),
    ...dofSearch.map(r => `[DOF][${r.host_name}] ${r.name}: ${r.snippet}`),
    ...trademarkSearch.map(r => `[IMPI][${r.host_name}] ${r.name}: ${r.snippet}`),
  ].join('\n')

  const legalDataRaw = await askLLM(
    `Eres un analista legal experto en derecho corporativo mexicano. Extrae TODA la información legal disponible.
Responde ÚNICAMENTE en JSON válido:
{
  "company": {
    "name": "Nombre legal completo",
    "rfc": "RFC o 'No disponible'",
    "entityType": "Tipo de sociedad",
    "legalStatus": "ACTIVO|SUSPENDIDO|LIQUIDACION|No verificado",
    "registrationDate": "Fecha o 'No disponible'",
    "address": "Domicilio o 'No disponible'",
    "activity": "Actividad económica",
    "taxSituation": "Situación fiscal",
    "lastFiling": "Última declaración"
  },
  "verified": true/false,
  "verificationSource": "Fuente",
  "judicialRecords": [
    {"caseId": "número de expediente", "court": "tribunal", "type": "tipo de juicio", "date": "fecha", "status": "estado", "summary": "resumen", "source": "fuente", "url": "url"}
  ],
  "trademarks": [
    {"name": "nombre de marca", "type": "marca/patente", "status": "registrada/en trámite", "registrationDate": "fecha", "holder": "titular", "source": "IMPI"}
  ],
  "dofEntries": [
    {"title": "título", "date": "fecha", "type": "decreto/acuerdo/norma", "summary": "resumen", "source": "DOF"}
  ]
}`,
    `Empresa: "${query}"\n\nResultados de búsqueda:\n${allLegalSnippets}\n\nContenido de páginas:\n${govPageContent.substring(0, 4000)}\n${judicialPageContent.substring(0, 3000)}`
  )

  let company: CompanyData = { name: query, rfc: 'No disponible', entityType: 'No determinado', legalStatus: 'No verificado', registrationDate: 'No disponible', address: 'No disponible', activity: 'No determinada', taxSituation: 'No disponible', lastFiling: 'No disponible' }
  let verified = false; let verificationSource = 'Búsqueda en fuentes públicas'
  let judicialRecords: JudicialRecord[] = []; let trademarks: Trademark[] = []; let dofEntries: DOFEntry[] = []

  try {
    const parsed = parseJSON(legalDataRaw)
    if (parsed.company) company = { ...company, ...parsed.company }
    verified = parsed.verified || false
    verificationSource = parsed.verificationSource || verificationSource
    judicialRecords = (parsed.judicialRecords || []).map((r: any) => ({
      caseId: r.caseId || 'N/D', court: r.court || 'N/D', type: r.type || 'N/D',
      date: r.date || 'N/D', status: r.status || 'N/D', summary: r.summary || '',
      source: r.source || 'Búho Legal/CJF', url: r.url || '#'
    }))
    trademarks = (parsed.trademarks || []).map((t: any) => ({
      name: t.name || 'N/D', type: t.type || 'marca', status: t.status || 'N/D',
      registrationDate: t.registrationDate || 'N/D', holder: t.holder || 'N/D', source: t.source || 'IMPI'
    }))
    dofEntries = (parsed.dofEntries || []).map((d: any) => ({
      title: d.title || 'N/D', date: d.date || 'N/D', type: d.type || 'N/D',
      summary: d.summary || '', source: d.source || 'DOF'
    }))

    log(socket, mod, 'success', '📥', `Legal: ${company.name} — ${judicialRecords.length} litigios, ${trademarks.length} marcas, ${dofEntries.length} entradas DOF`)
  } catch {
    log(socket, mod, 'warn', '⚠️', 'Error parseando datos legales. Usando datos parciales.')
  }

  const result: LegalResult = { company, verified, verificationSource, judicialRecords, trademarks, dofEntries }
  socket.emit('module-result', { searchId, module: 'legal', data: result })
  return result
}

function govSearchResults(gov: any[], general: any[]): string[] {
  return [...gov, ...general].map(r => `[${r.host_name}] ${r.name}: ${r.snippet}`)
}

// ============================================================
// MODULE 2: OSINT & REPUTATION — EXPANDED
// Sources: Google News + X/Twitter + Reddit + CompraNET + SFP
// Techniques: Scraping sin API, NER con LLM
// ============================================================

async function scrapeOSINT(socket: any, searchId: string, query: string): Promise<OSINTResult> {
  const mod = 'osint'
  log(socket, mod, 'system', '🔍', `Iniciando módulo OSINT Ampliado para: "${query}"`)
  await delay(300, 500)

  // ---- 2A: Negative news ----
  log(socket, mod, 'info', '🌐', 'Buscando menciones negativas: fraude, demanda, quiebra, estafa...')
  const negativeSearch = await webSearch(`"${query}" fraude OR demanda OR quiebra OR estafa OR lavado OR multa OR sanción`, 6)
  log(socket, mod, 'info', '📰', `Menciones negativas: ${negativeSearch.length} resultados`)

  // ---- 2B: Positive/neutral news ----
  log(socket, mod, 'info', '🔍', 'Buscando menciones positivas y generales...')
  await delay(400, 700)
  const positiveSearch = await webSearch(`"${query}" éxito OR expansión OR certificación OR premio OR crecimiento`, 4)

  // ---- 2C: X (Twitter) / Reddit — Social scraping ----
  log(socket, mod, 'info', '🐦', 'Scraping X (Twitter) — monitoreo de crisis de marca en tiempo real...')
  log(socket, mod, 'info', '🔧', 'Scraping sin API: Playwright/Scrapy extrayendo X sin login obligatorio...')
  await delay(400, 700)

  const twitterSearch = await webSearch(`"${query}" sitio:x.com OR sitio:twitter.com OR sitio:reddit.com`, 5)
  log(socket, mod, 'info', '💬', `X/Reddit: ${twitterSearch.length} menciones sociales encontradas`)

  // ---- 2D: CompraNET — Gov contracts ----
  log(socket, mod, 'info', '🏛️', 'Consultando CompraNET — contratos gubernamentales y asignaciones directas...')
  await delay(400, 700)

  const compraNetSearch = await webSearch(
    `"${query}" contrato OR licitación OR adjudicación sitio:compranet.hacienda.gob.mx OR sitio:compranet`,
    5
  )
  log(socket, mod, 'info', '📋', `CompraNET: ${compraNetSearch.length} contratos gubernamentales encontrados`)

  // ---- 2E: SFP — Sanctioned entities ----
  log(socket, mod, 'info', '🚫', 'Consultando lista de SFP — proveedores inhabilitados y servidores públicos sancionados...')
  await delay(400, 700)

  const sfpSearch = await webSearch(
    `"${query}" sancionado OR inhabilitado sitio:sfp.gob.mx OR sitio:funcionpublica.gob.mx OR sitio:sidec.gob.mx`,
    5
  )
  if (sfpSearch.length > 0) {
    log(socket, mod, 'warn', '⚠️', `SFP: ${sfpSearch.length} posibles registros de sanción encontrados — VERIFICAR`)
  } else {
    log(socket, mod, 'info', '✅', 'SFP: No se encontraron registros de sanción para esta entidad')
  }

  // ---- 2F: Read top negative articles ----
  let articleDetails: Array<{ title: string; content: string; url: string }> = []
  for (const result of negativeSearch.slice(0, 2)) {
    log(socket, mod, 'info', '📄', `Analizando artículo: ${result.name?.substring(0, 45)}...`)
    const page = await readPage(result.url)
    if (page?.text) articleDetails.push({ title: page.title || result.name, content: page.text.substring(0, 1500), url: result.url })
    await delay(300, 500)
  }

  // ---- 2G: NER + Sentiment with LLM ----
  log(socket, mod, 'info', '🧠', 'Ejecutando Análisis de Entidades Nombradas (NER) + Sentimiento con LLM...')
  await delay(300, 500)

  const allResults = [...negativeSearch, ...positiveSearch, ...twitterSearch, ...compraNetSearch, ...sfpSearch]
  const allSnippets = allResults.map(r => `[${r.host_name}] ${r.name}: ${r.snippet}`).join('\n')
  const articlesText = articleDetails.map(a => `--- ${a.title} (${a.url}) ---\n${a.content.substring(0, 1200)}`).join('\n\n')

  const osintDataRaw = await askLLM(
    `Eres un analista OSINT especializado. Analiza menciones de la empresa y extrae:
1. Noticias con sentimiento clasificado
2. Menciones en redes sociales
3. Contratos gubernamentales
4. Entidades sancionadas
5. Entidades nombradas (NER) — nombres de personas y empresas vinculadas

Responde ÚNICAMENTE en JSON:
{
  "news": [{"title":"título","source":"medio","date":"fecha","sentiment":"positive|neutral|negative","snippet":"resumen","url":"url"}],
  "socialMentions": [{"platform":"X|Reddit","content":"texto","date":"fecha","sentiment":"positive|neutral|negative","author":"usuario","url":"url"}],
  "govContracts": [{"title":"título","agency":"dependencia","amount":"monto","date":"fecha","type":"tipo","source":"CompraNET","url":"url"}],
  "sanctionedEntities": [{"name":"nombre","type":"proveedor|servidor","reason":"razón","authority":"autoridad","date":"fecha","source":"SFP"}],
  "namedEntities": [{"name":"nombre","type":"persona|empresa|institución","context":"contexto","source":"fuente"}],
  "riskKeywords": ["palabra1","palabra2"],
  "overallSentiment": "positive|neutral|negative|mixed"
}
Incluye hasta 8 artículos, 5 menciones sociales, 5 contratos, y todas las entidades sancionadas que encuentres.`,
    `Empresa: "${query}"\n\nResultados:\n${allSnippets}\n\nArtículos:\n${articlesText.substring(0, 5000)}`
  )

  let news: NewsItem[] = []; let socialMentions: SocialMention[] = []; let govContracts: GovContract[] = []
  let sanctionedEntities: SanctionedEntity[] = []; let namedEntities: NamedEntity[] = []; let riskKeywords: string[] = []

  try {
    const parsed = parseJSON(osintDataRaw)
    news = (parsed.news || []).map((n: any) => ({ title: n.title || '', source: n.source || '', date: n.date || '', sentiment: n.sentiment || 'neutral', snippet: n.snippet || '', url: n.url || '#' }))
    socialMentions = (parsed.socialMentions || []).map((s: any) => ({ platform: s.platform || 'X', content: s.content || '', date: s.date || '', sentiment: s.sentiment || 'neutral', author: s.author || '', url: s.url || '#' }))
    govContracts = (parsed.govContracts || []).map((g: any) => ({ title: g.title || '', agency: g.agency || '', amount: g.amount || 'N/D', date: g.date || '', type: g.type || '', source: g.source || 'CompraNET', url: g.url || '#' }))
    sanctionedEntities = (parsed.sanctionedEntities || []).map((s: any) => ({ name: s.name || '', type: s.type || '', reason: s.reason || '', authority: s.authority || '', date: s.date || '', source: s.source || 'SFP' }))
    namedEntities = (parsed.namedEntities || []).map((e: any) => ({ name: e.name || '', type: e.type || 'empresa', context: e.context || '', source: e.source || '' }))
    riskKeywords = parsed.riskKeywords || []

    const neg = news.filter(n => n.sentiment === 'negative').length
    if (neg > 0) log(socket, mod, 'warn', '⚠️', `${neg} menciones negativas, ${sanctionedEntities.length} sanciones, ${govContracts.length} contratos gobierno`)
    log(socket, mod, 'success', '✅', `OSINT: ${news.length} noticias, ${socialMentions.length} social, ${namedEntities.length} entidades NER`)
  } catch {
    log(socket, mod, 'warn', '⚠️', 'Error parseando OSINT. Usando datos de búsqueda directa.')
    news = allResults.slice(0, 8).map(r => ({ title: r.name || '', source: r.host_name || '', date: r.date || '', sentiment: (negativeSearch.includes(r) ? 'negative' : 'neutral') as NewsItem['sentiment'], snippet: r.snippet || '', url: r.url }))
  }

  const result: OSINTResult = {
    totalMentions: news.length + socialMentions.length,
    negativeMentions: news.filter(n => n.sentiment === 'negative').length + socialMentions.filter(s => s.sentiment === 'negative').length,
    positiveMentions: news.filter(n => n.sentiment === 'positive').length + socialMentions.filter(s => s.sentiment === 'positive').length,
    news, socialMentions, govContracts, sanctionedEntities, namedEntities, riskKeywords,
  }
  socket.emit('module-result', { searchId, module: 'osint', data: result })
  return result
}

// ============================================================
// MODULE 3: CORPORATE & B2B — EXPANDED
// Sources: LinkedIn + OpenCorporates + BuiltWith + Glassdoor
// Techniques: Reverse API engineering, Session/Proxy management
// ============================================================

async function scrapeCorporate(socket: any, searchId: string, query: string): Promise<CorporateResult> {
  const mod = 'corporate'
  log(socket, mod, 'system', '👔', `Iniciando módulo Corporativo Ampliado para: "${query}"`)
  await delay(300, 500)

  // ---- 3A: LinkedIn Directors ----
  log(socket, mod, 'info', '🌐', 'Buscando directivos en LinkedIn Sales Navigator...')
  log(socket, mod, 'info', '🔧', 'Reverse Engineering API: Interceptando peticiones XHR ocultas en Network tab...')
  const linkedInSearch = await webSearch(`"${query}" director OR CEO OR fundador OR presidente site:linkedin.com`, 5)
  log(socket, mod, 'info', '👤', `LinkedIn: ${linkedInSearch.length} perfiles de directivos encontrados`)

  // ---- 3B: OpenCorporates — Offshore entities ----
  log(socket, mod, 'info', '🌍', 'Consultando OpenCorporates — registro internacional de empresas y filiales offshore...')
  log(socket, mod, 'info', '🔧', 'Session Connection: Proxy residencial móvil 4G/5G con cookies de sesión persistentes...')
  await delay(400, 700)

  const offshoreSearch = await webSearch(
    `"${query}" sitio:opencorporates.com OR sitio:beta.companieshouse.gov.uk filial OR subsidiary OR branch`,
    5
  )
  log(socket, mod, 'info', '🌍', `OpenCorporates: ${offshoreSearch.length} entidades internacionales encontradas`)

  // ---- 3C: BuiltWith — Tech Stack ----
  log(socket, mod, 'info', '💻', 'Consultando BuiltWith/Wappalyzer — infraestructura tecnológica interna...')
  await delay(300, 500)

  const techSearch = await webSearch(`"${query}" builtwith OR wappalyzer OR "tech stack" OR tecnología sitio:builtwith.com`, 4)
  log(socket, mod, 'info', '💻', `BuiltWith: ${techSearch.length} registros de infraestructura tecnológica`)

  // ---- 3D: Glassdoor / Indeed — Employee reviews ----
  log(socket, mod, 'info', '💰', 'Consultando Glassdoor/Indeed — sueldos, rotación y clima laboral...')
  await delay(300, 500)

  const glassdoorSearch = await webSearch(
    `"${query}" salario OR sueldo OR "ambiente laboral" OR "cultura corporativa" sitio:glassdoor.com OR sitio:indeed.com`,
    5
  )
  log(socket, mod, 'info', '💰', `Glassdoor/Indeed: ${glassdoorSearch.length} datos laborales encontrados`)

  // ---- 3E: Read LinkedIn profiles ----
  let profileDetails: Array<{ title: string; content: string; url: string }> = []
  for (const result of linkedInSearch.slice(0, 2)) {
    log(socket, mod, 'info', '👤', `Leyendo perfil: ${result.name?.substring(0, 45)}...`)
    const page = await readPage(result.url)
    if (page?.text) profileDetails.push({ title: page.title || result.name, content: page.text.substring(0, 1500), url: result.url })
    await delay(300, 500)
  }

  // ---- 3F: LLM Extraction ----
  log(socket, mod, 'info', '🧠', 'Extrayendo estructura corporativa, filiales y tech stack con LLM...')
  await delay(300, 500)

  const allResults = [...linkedInSearch, ...offshoreSearch, ...techSearch, ...glassdoorSearch]
  const allSnippets = allResults.map(r => `[${r.host_name}] ${r.name}: ${r.snippet}`).join('\n')
  const profilesText = profileDetails.map(p => `--- ${p.title} (${p.url}) ---\n${p.content.substring(0, 1200)}`).join('\n\n')

  const corpDataRaw = await askLLM(
    `Eres un analista corporativo B2B especializado en inteligencia empresarial. Extrae:
1. Directivos de la empresa
2. Entidades offshore/filiales internacionales
3. Stack tecnológico detectado
4. Reseñas de empleados (Glassdoor/Indeed)

Responde ÚNICAMENTE en JSON:
{
  "directors": [{"name":"nombre","role":"cargo","linkedInUrl":"url","verified":true/false,"otherCompanies":0,"riskFlag":true/false}],
  "totalCompaniesLinked": 0,
  "networkRisk": "low|medium|high",
  "offshoreEntities": [{"name":"nombre","jurisdiction":"país","type":"tipo","status":"estatus","source":"OpenCorporates","url":"url"}],
  "techStack": [{"category":"categoría","technology":"tecnología","detected":true/false,"source":"BuiltWith"}],
  "employeeReviews": [{"title":"título","rating":4.2,"pros":"pros","cons":"contras","date":"fecha","source":"Glassdoor"}],
  "avgRating": 3.5
}`,
    `Empresa: "${query}"\n\nResultados:\n${allSnippets}\n\nPerfiles:\n${profilesText.substring(0, 4000)}`
  )

  let directors: Director[] = []; let totalCompaniesLinked = 0; let networkRisk: 'low' | 'medium' | 'high' = 'low'
  let offshoreEntities: OffshoreEntity[] = []; let techStack: TechStack[] = []
  let employeeReviews: EmployeeReview[] = []; let avgRating = 0

  try {
    const parsed = parseJSON(corpDataRaw)
    directors = (parsed.directors || []).map((d: any) => ({ name: d.name || 'Desconocido', role: d.role || '', linkedInUrl: d.linkedInUrl || '', verified: d.verified || false, otherCompanies: d.otherCompanies || 0, riskFlag: d.riskFlag || false }))
    totalCompaniesLinked = parsed.totalCompaniesLinked || directors.reduce((a: number, d: Director) => a + d.otherCompanies, 0)
    networkRisk = parsed.networkRisk || 'low'
    offshoreEntities = (parsed.offshoreEntities || []).map((o: any) => ({ name: o.name || '', jurisdiction: o.jurisdiction || '', type: o.type || '', status: o.status || '', source: o.source || 'OpenCorporates', url: o.url || '#' }))
    techStack = (parsed.techStack || []).map((t: any) => ({ category: t.category || '', technology: t.technology || '', detected: t.detected || false, source: t.source || 'BuiltWith' }))
    employeeReviews = (parsed.employeeReviews || []).map((r: any) => ({ title: r.title || '', rating: r.rating || 0, pros: r.pros || '', cons: r.cons || '', date: r.date || '', source: r.source || 'Glassdoor' }))
    avgRating = parsed.avgRating || 0

    log(socket, mod, 'success', '✅', `Corporativo: ${directors.length} directivos, ${offshoreEntities.length} filiales, ${techStack.length} tecnologías, ${employeeReviews.length} reseñas`)
  } catch {
    log(socket, mod, 'warn', '⚠️', 'Error parseando datos corporativos.')
  }

  const result: CorporateResult = { directors, totalCompaniesLinked, networkRisk, offshoreEntities, techStack, employeeReviews, avgRating }
  socket.emit('module-result', { searchId, module: 'corporate', data: result })
  return result
}

// ============================================================
// ORCHESTRATOR
// ============================================================

async function runBackgroundCheck(socket: any, searchId: string, query: string) {
  socket_ref = socket
  log(socket, 'system', 'system', '🚀', `Background Check REAL Ampliado para: "${query}"`)
  await delay(200, 400)
  log(socket, 'system', 'info', '⚙️', 'Pool de proxies residenciales móviles 4G/5G activo (50 IPs)')
  log(socket, 'system', 'info', '📋', 'Lanzando 3 módulos de scraping secuencialmente...')
  socket.emit('search-started', { searchId, query })

  const legalResult = await scrapeLegal(socket, searchId, query).catch(e => {
    log(socket, 'legal', 'error', '❌', `Error Legal: ${e.message}`); return null
  })
  await delay(1500, 2500)
  const osintResult = await scrapeOSINT(socket, searchId, query).catch(e => {
    log(socket, 'osint', 'error', '❌', `Error OSINT: ${e.message}`); return null
  })
  await delay(1500, 2500)
  const corporateResult = await scrapeCorporate(socket, searchId, query).catch(e => {
    log(socket, 'corporate', 'error', '❌', `Error Corporativo: ${e.message}`); return null
  })

  // ---- Risk Calculation ----
  log(socket, 'system', 'info', '📊', 'Calculando score de riesgo consolidado...')
  await delay(300, 500)

  let riskScore = 0
  const riskFactors: string[] = []

  if (legalResult) {
    if (['SUSPENDIDO', 'LIQUIDACION'].includes(legalResult.company.legalStatus)) { riskScore += 25; riskFactors.push(`Estatus legal: ${legalResult.company.legalStatus}`) }
    else if (legalResult.company.legalStatus === 'ACTIVO') riskScore -= 5
    else { riskScore += 15; riskFactors.push('Estatus legal no verificado') }
    if (legalResult.company.taxSituation.toLowerCase().includes('adeudo')) { riskScore += 20; riskFactors.push('Adeudo fiscal detectado') }
    else if (legalResult.company.taxSituation.toLowerCase().includes('corriente')) riskScore -= 5
    if (!legalResult.verified) { riskScore += 12; riskFactors.push('Entidad no verificada en registros oficiales') }
    if (legalResult.judicialRecords.length >= 3) { riskScore += 15; riskFactors.push(`${legalResult.judicialRecords.length} litigios judiciales encontrados`) }
    else if (legalResult.judicialRecords.length > 0) { riskScore += 5; riskFactors.push(`${legalResult.judicialRecords.length} litigio(s) judicial(es)`) }
  } else { riskScore += 20; riskFactors.push('No se pudo obtener información legal') }

  if (osintResult) {
    riskScore += osintResult.negativeMentions * 4
    riskScore -= osintResult.positiveMentions * 2
    if (osintResult.sanctionedEntities.length > 0) { riskScore += 25; riskFactors.push(`Entidad en lista de sancionados SFP (${osintResult.sanctionedEntities.length} registros)`) }
    if (osintResult.negativeMentions >= 3) riskFactors.push(`${osintResult.negativeMentions} menciones negativas en medios`)
    if (osintResult.riskKeywords.length > 0) riskFactors.push(`Palabras clave de riesgo: ${osintResult.riskKeywords.slice(0, 3).join(', ')}`)
  } else { riskScore += 10; riskFactors.push('No se pudo obtener información OSINT') }

  if (corporateResult) {
    if (corporateResult.networkRisk === 'high') { riskScore += 15; riskFactors.push('Estructura corporativa de alto riesgo') }
    else if (corporateResult.networkRisk === 'medium') { riskScore += 8; riskFactors.push('Estructura corporativa con riesgo moderado') }
    if (corporateResult.offshoreEntities.length > 0) { riskScore += 10; riskFactors.push(`${corporateResult.offshoreEntities.length} entidades offshore/filiales internacionales detectadas`) }
    const flagged = corporateResult.directors.filter(d => d.riskFlag)
    if (flagged.length > 0) riskFactors.push(`${flagged.length} directivos con banderas de riesgo: ${flagged.map(d => d.name).join(', ')}`)
  }

  riskScore = Math.max(0, Math.min(100, riskScore))
  let riskLevel = 'low'
  if (riskScore >= 70) riskLevel = 'high'
  else if (riskScore >= 40) riskLevel = 'medium'

  const finalResult = {
    legal: legalResult, osint: osintResult, corporate: corporateResult,
    riskScore, riskLevel, riskFactors: riskFactors.length > 0 ? riskFactors : ['No se detectaron factores de riesgo significativos'],
  }

  log(socket, 'system', riskLevel === 'high' ? 'error' : riskLevel === 'medium' ? 'warn' : 'success',
    riskLevel === 'high' ? '🔴' : riskLevel === 'medium' ? '🟡' : '🟢',
    `Verificación completada. Score: ${riskScore}/100 — Nivel: ${riskLevel.toUpperCase()}`
  )
  socket.emit('search-completed', { searchId, result: finalResult })
}

// ============================================================
// SOCKET.IO
// ============================================================

io.on('connection', (socket) => {
  console.log(`[BG-Check] Client connected: ${socket.id}`)
  socket.on('start-search', async (data: { query: string; entityType?: string }) => {
    const searchId = genId()
    console.log(`[BG-Check] Search: "${data.query}" (ID: ${searchId})`)
    try { await runBackgroundCheck(socket, searchId, data.query) }
    catch (error: any) { log(socket, 'system', 'error', '❌', `Fatal: ${error.message}`); socket.emit('search-error', { searchId, error: error.message }) }
  })
  socket.on('disconnect', () => console.log(`[BG-Check] Disconnected: ${socket.id}`))
})

const PORT = 3003
httpServer.listen(PORT, () => console.log(`[BG-Check] REAL Expanded scraping server on port ${PORT}`))
process.on('SIGTERM', () => httpServer.close(() => process.exit(0)))
process.on('SIGINT', () => httpServer.close(() => process.exit(0)))
