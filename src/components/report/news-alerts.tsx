'use client'

import { motion } from 'framer-motion'
import { Globe, TrendingUp, TrendingDown, Minus, ExternalLink, MessageSquare, Landmark, ShieldAlert, Network } from 'lucide-react'
import { OSINTResult, NewsItem, SocialMention, GovContract, SanctionedEntity, NamedEntity } from '@/lib/store'
import { cn } from '@/lib/utils'

interface NewsAlertsProps { data: OSINTResult }

export function NewsAlerts({ data }: NewsAlertsProps) {
  return (
    <div className="rounded-xl border border-zinc-800/50 bg-zinc-900/50 p-5">
      <div className="flex items-center gap-2 mb-4">
        <Globe className="w-4 h-4 text-amber-400" />
        <h3 className="text-sm font-semibold text-zinc-300">OSINT & Reputación</h3>
      </div>
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-4">
        <Stat label="Menciones" value={data.totalMentions} icon={<Globe className="w-3 h-3" />} color="text-cyan-400" />
        <Stat label="Negativas" value={data.negativeMentions} icon={<TrendingDown className="w-3 h-3" />} color="text-red-400" />
        <Stat label="Positivas" value={data.positiveMentions} icon={<TrendingUp className="w-3 h-3" />} color="text-emerald-400" />
        <Stat label="NER" value={data.namedEntities.length} icon={<Network className="w-3 h-3" />} color="text-purple-400" />
      </div>

      {/* News */}
      {data.news.length > 0 && (
        <div className="mb-4">
          <SectionLabel icon={<Globe className="w-3 h-3" />} label="Noticias" />
          <div className="space-y-2">{data.news.slice(0, 4).map((n, i) => <NewsCard key={i} item={n} index={i} />)}</div>
        </div>
      )}

      {/* Social Mentions */}
      {data.socialMentions.length > 0 && (
        <div className="mb-4">
          <SectionLabel icon={<MessageSquare className="w-3 h-3" />} label="Redes Sociales (X/Reddit)" />
          <div className="space-y-2">{data.socialMentions.slice(0, 3).map((s, i) => <SocialCard key={i} item={s} index={i} />)}</div>
        </div>
      )}

      {/* Gov Contracts */}
      {data.govContracts.length > 0 && (
        <div className="mb-4">
          <SectionLabel icon={<Landmark className="w-3 h-3" />} label="Contratos Gubernamentales (CompraNET)" />
          <div className="space-y-2">{data.govContracts.slice(0, 3).map((g, i) => <ContractCard key={i} item={g} index={i} />)}</div>
        </div>
      )}

      {/* Sanctioned Entities */}
      {data.sanctionedEntities.length > 0 && (
        <div className="mb-4">
          <SectionLabel icon={<ShieldAlert className="w-3 h-3" />} label="Entidades Sancionadas (SFP)" />
          <div className="space-y-2">{data.sanctionedEntities.map((s, i) => <SanctionCard key={i} item={s} index={i} />)}</div>
        </div>
      )}

      {/* Named Entities (NER) */}
      {data.namedEntities.length > 0 && (
        <div>
          <SectionLabel icon={<Network className="w-3 h-3" />} label="Entidades Nombradas (NER)" />
          <div className="flex flex-wrap gap-1.5">{data.namedEntities.map((e, i) => (
            <span key={i} className={cn("px-2 py-1 rounded text-[10px] font-medium border",
              e.type === 'persona' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
              e.type === 'empresa' ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20' :
              'bg-purple-500/10 text-purple-400 border-purple-500/20'
            )}>{e.name}</span>
          ))}</div>
        </div>
      )}
    </div>
  )
}

function Stat({ label, value, icon, color }: { label: string; value: number; icon: React.ReactNode; color: string }) {
  return (
    <div className="p-2.5 rounded-lg bg-zinc-800/30 border border-zinc-700/30 text-center">
      <div className={cn("flex items-center justify-center gap-1 mb-0.5", color)}>
        {icon}<span className="text-base font-bold">{value}</span>
      </div>
      <div className="text-[9px] text-zinc-500">{label}</div>
    </div>
  )
}

function SectionLabel({ icon, label }: { icon: React.ReactNode; label: string }) {
  return <div className="flex items-center gap-1.5 text-xs text-zinc-500 font-medium uppercase tracking-wider mt-3 mb-2">{icon}{label}</div>
}

function NewsCard({ item, index }: { item: NewsItem; index: number }) {
  const s = { positive: { bg: 'bg-emerald-500/10 border-emerald-500/20', text: 'text-emerald-400', label: 'Positivo' }, neutral: { bg: 'bg-zinc-500/10 border-zinc-500/20', text: 'text-zinc-400', label: 'Neutral' }, negative: { bg: 'bg-red-500/10 border-red-500/20', text: 'text-red-400', label: 'Negativo' } }[item.sentiment]
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.08 }}
      className={cn("p-2.5 rounded-lg border", s.bg)}>
      <div className="text-xs font-medium text-zinc-200 line-clamp-2">{item.title}</div>
      <div className="text-[10px] text-zinc-500 mt-1 line-clamp-1">{item.snippet}</div>
      <div className="flex items-center gap-2 mt-1.5 text-[10px] text-zinc-600">
        <span>{item.source}</span>{item.date && <><span>•</span><span>{item.date}</span></>}
        <span className={cn("ml-auto px-1.5 py-0.5 rounded border text-[9px] font-medium", s.bg, s.text)}>{s.label}</span>
      </div>
    </motion.div>
  )
}

function SocialCard({ item, index }: { item: SocialMention; index: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.08 }}
      className="p-2.5 rounded-lg bg-zinc-800/30 border border-zinc-700/30">
      <div className="flex items-center gap-1.5 mb-1">
        <span className="text-[10px] font-medium text-blue-400">{item.platform}</span>
        {item.author && <span className="text-[10px] text-zinc-600">@{item.author}</span>}
      </div>
      <div className="text-xs text-zinc-300 line-clamp-2">{item.content}</div>
    </motion.div>
  )
}

function ContractCard({ item, index }: { item: GovContract; index: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.08 }}
      className="p-2.5 rounded-lg bg-zinc-800/30 border border-zinc-700/30">
      <div className="text-xs font-medium text-zinc-200">{item.title}</div>
      <div className="flex items-center gap-2 mt-1 text-[10px]">
        <span className="text-cyan-400">{item.agency}</span>
        {item.amount && item.amount !== 'N/D' && <><span className="text-zinc-600">•</span><span className="text-emerald-400">{item.amount}</span></>}
        {item.type && <><span className="text-zinc-600">•</span><span className="text-zinc-500">{item.type}</span></>}
      </div>
    </motion.div>
  )
}

function SanctionCard({ item, index }: { item: SanctionedEntity; index: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.08 }}
      className="p-2.5 rounded-lg bg-red-500/5 border border-red-500/20">
      <div className="text-xs font-medium text-red-300">{item.name}</div>
      <div className="text-[10px] text-zinc-500 mt-1">{item.reason}</div>
      <div className="flex items-center gap-2 mt-1 text-[10px]">
        <span className="text-red-400">{item.authority}</span>
        <span className="text-zinc-600">•</span><span className="text-zinc-500">{item.type}</span>
      </div>
    </motion.div>
  )
}
