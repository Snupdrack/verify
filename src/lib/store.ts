import { create } from 'zustand'

export interface LogEntry {
  id: string; timestamp: string; module: string
  level: 'info' | 'warn' | 'error' | 'success' | 'system'
  icon: string; message: string
}

export interface CompanyData {
  name: string; rfc: string; entityType: string; legalStatus: string
  registrationDate: string; address: string; activity: string
  taxSituation: string; lastFiling: string
}

export interface JudicialRecord {
  caseId: string; court: string; type: string; date: string
  status: string; summary: string; source: string; url: string
}

export interface Trademark {
  name: string; type: string; status: string; registrationDate: string
  holder: string; source: string
}

export interface DOFEntry {
  title: string; date: string; type: string; summary: string; source: string
}

export interface LegalResult {
  company: CompanyData; verified: boolean; verificationSource: string
  judicialRecords: JudicialRecord[]; trademarks: Trademark[]; dofEntries: DOFEntry[]
}

export interface NewsItem {
  title: string; source: string; date: string
  sentiment: 'positive' | 'neutral' | 'negative'
  snippet: string; url: string
}

export interface SocialMention {
  platform: string; content: string; date: string; sentiment: string; author: string; url: string
}

export interface GovContract {
  title: string; agency: string; amount: string; date: string; type: string; source: string; url: string
}

export interface SanctionedEntity {
  name: string; type: string; reason: string; authority: string; date: string; source: string
}

export interface NamedEntity {
  name: string; type: 'persona' | 'empresa' | 'institución'; context: string; source: string
}

export interface OSINTResult {
  totalMentions: number; negativeMentions: number; positiveMentions: number
  news: NewsItem[]; socialMentions: SocialMention[]; govContracts: GovContract[]
  sanctionedEntities: SanctionedEntity[]; namedEntities: NamedEntity[]
  riskKeywords: string[]
}

export interface Director {
  name: string; role: string; linkedInUrl: string
  verified: boolean; otherCompanies: number; riskFlag: boolean
}

export interface OffshoreEntity {
  name: string; jurisdiction: string; type: string; status: string; source: string; url: string
}

export interface TechStack {
  category: string; technology: string; detected: boolean; source: string
}

export interface EmployeeReview {
  title: string; rating: number; pros: string; cons: string; date: string; source: string
}

export interface CorporateResult {
  directors: Director[]; totalCompaniesLinked: number
  networkRisk: 'low' | 'medium' | 'high'
  offshoreEntities: OffshoreEntity[]; techStack: TechStack[]
  employeeReviews: EmployeeReview[]; avgRating: number
}

export interface ScrapeResult {
  legal: LegalResult | null
  osint: OSINTResult | null
  corporate: CorporateResult | null
  riskScore: number; riskLevel: string; riskFactors: string[]
}

type SearchStatus = 'idle' | 'searching' | 'completed' | 'error'

interface BackgroundCheckState {
  status: SearchStatus; query: string; searchId: string | null
  logs: LogEntry[]; result: ScrapeResult | null; isConnected: boolean
  setQuery: (q: string) => void; setStatus: (s: SearchStatus) => void
  addLog: (l: LogEntry) => void; clearLogs: () => void
  setResult: (r: ScrapeResult) => void; setConnected: (c: boolean) => void
  setSearchId: (id: string | null) => void; reset: () => void
  updateModuleResult: (module: string, data: any) => void
}

const initialState = {
  status: 'idle' as SearchStatus, query: '', searchId: null as string | null,
  logs: [] as LogEntry[], result: null as ScrapeResult | null, isConnected: false,
}

export const useBackgroundCheckStore = create<BackgroundCheckState>((set) => ({
  ...initialState,
  setQuery: (query) => set({ query }),
  setStatus: (status) => set({ status }),
  addLog: (log) => set((state) => ({ logs: [...state.logs, log] })),
  clearLogs: () => set({ logs: [] }),
  setResult: (result) => set({ result, status: 'completed' }),
  setConnected: (isConnected) => set({ isConnected }),
  setSearchId: (searchId) => set({ searchId }),
  updateModuleResult: (mod, data) => set((state) => {
    if (!state.result) return { result: null }
    return { result: { ...state.result, [mod]: data } }
  }),
  reset: () => set({ ...initialState, isConnected: true }),
}))
