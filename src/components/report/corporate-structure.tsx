'use client'

import { motion } from 'framer-motion'
import { Users, Network, CheckCircle, AlertTriangle, Flag, ExternalLink, Building, Globe } from 'lucide-react'
import { CorporateResult, Director, OffshoreEntity, TechStack, EmployeeReview } from '@/lib/store'
import { cn } from '@/lib/utils'

interface CorporateStructureProps { data: CorporateResult }

export function CorporateStructure({ data }: CorporateStructureProps) {
  const riskConfig = { low: { color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', label: 'Bajo' }, medium: { color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/20', label: 'Medio' }, high: { color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/20', label: 'Alto' } }
  const nr = riskConfig[data.networkRisk]

  return (
    <div className="space-y-4">
      {/* Main Card */}
      <div className="rounded-xl border border-zinc-800/50 bg-zinc-900/50 p-5">
        <div className="flex items-center gap-2 mb-4">
          <Users className="w-4 h-4 text-purple-400" />
          <h3 className="text-sm font-semibold text-zinc-300">Estructura Corporativa</h3>
          <div className={cn("ml-auto flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border", nr.bg, nr.border, nr.color)}>
            <Network className="w-3 h-3" />Riesgo Red: {nr.label}
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-4">
          <MiniStat label="Directivos" value={data.directors.length} color="text-purple-400" />
          <MiniStat label="Sociedades" value={data.totalCompaniesLinked} color="text-cyan-400" />
          <MiniStat label="Offshore" value={data.offshoreEntities.length} color="text-red-400" />
          <MiniStat label="Rating" value={data.avgRating > 0 ? `${data.avgRating}/5` : 'N/D'} color="text-amber-400" />
        </div>

        {data.directors.length > 0 ? (
          <div className="space-y-2">
            <SectionLabel label="Directivos Identificados" />
            {data.directors.map((dir, i) => <DirectorCard key={i} director={dir} index={i} />)}
          </div>
        ) : (
          <div className="p-3 rounded-lg bg-zinc-800/30 border border-zinc-700/30 text-center">
            <Users className="w-6 h-6 text-zinc-700 mx-auto mb-1" />
            <p className="text-xs text-zinc-500">No se encontraron directivos</p>
          </div>
        )}
      </div>

      {/* Offshore Entities */}
      {data.offshoreEntities.length > 0 && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-5">
          <div className="flex items-center gap-2 mb-3">
            <Globe className="w-4 h-4 text-red-400" />
            <h3 className="text-sm font-semibold text-red-400">Entidades Offshore & Filiales (OpenCorporates)</h3>
          </div>
          <div className="space-y-2">
            {data.offshoreEntities.map((e, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
                className="p-2.5 rounded-lg bg-zinc-800/30 border border-zinc-700/30">
                <div className="text-xs font-medium text-zinc-200">{e.name}</div>
                <div className="flex items-center gap-2 mt-1 text-[10px]">
                  <span className="text-red-400">{e.jurisdiction}</span>
                  <span className="text-zinc-600">•</span><span className="text-zinc-500">{e.type}</span>
                  {e.status && <><span className="text-zinc-600">•</span><span className="text-zinc-500">{e.status}</span></>}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Tech Stack */}
      {data.techStack.length > 0 && (
        <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-5">
          <div className="flex items-center gap-2 mb-3">
            <Building className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-semibold text-cyan-400">Infraestructura Tecnológica (BuiltWith)</h3>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {data.techStack.map((t, i) => (
              <span key={i} className={cn("px-2 py-1 rounded text-[10px] font-medium border",
                t.detected ? "bg-cyan-500/10 text-cyan-400 border-cyan-500/20" : "bg-zinc-800/30 text-zinc-500 border-zinc-700/30"
              )}>
                {t.technology}
                <span className="text-zinc-600 ml-1">{t.category}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Employee Reviews */}
      {data.employeeReviews.length > 0 && (
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-5">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-base">💬</span>
            <h3 className="text-sm font-semibold text-amber-400">Clima Laboral (Glassdoor/Indeed)</h3>
            {data.avgRating > 0 && <span className="ml-auto text-sm font-bold text-amber-300">{data.avgRating.toFixed(1)}/5 ⭐</span>}
          </div>
          <div className="space-y-2">
            {data.employeeReviews.slice(0, 3).map((r, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
                className="p-2.5 rounded-lg bg-zinc-800/30 border border-zinc-700/30">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-zinc-200">{r.title}</span>
                  <span className="text-[10px] text-amber-400">{r.rating}/5</span>
                </div>
                {r.pros && <div className="text-[10px] text-emerald-400/80 mt-1">✓ {r.pros}</div>}
                {r.cons && <div className="text-[10px] text-red-400/80 mt-0.5">✗ {r.cons}</div>}
                <div className="text-[9px] text-zinc-600 mt-1">{r.source} • {r.date}</div>
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function MiniStat({ label, value, color }: { label: string; value: number | string; color: string }) {
  return (
    <div className="p-2 rounded-lg bg-zinc-800/30 border border-zinc-700/30 text-center">
      <div className={cn("text-sm font-bold", color)}>{value}</div>
      <div className="text-[9px] text-zinc-500">{label}</div>
    </div>
  )
}

function SectionLabel({ label }: { label: string }) {
  return <div className="text-xs text-zinc-500 font-medium uppercase tracking-wider mb-2">{label}</div>
}

function DirectorCard({ director, index }: { director: Director; index: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.08 }}
      className={cn("p-2.5 rounded-lg border", director.riskFlag ? "bg-red-500/5 border-red-500/20" : "bg-zinc-800/30 border-zinc-700/30")}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-medium text-zinc-200">{director.name}</span>
            {director.verified ? <CheckCircle className="w-3 h-3 text-emerald-400" /> : <AlertTriangle className="w-3 h-3 text-amber-400" />}
          </div>
          <div className="text-[10px] text-zinc-500 mt-0.5">{director.role}</div>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-[10px] text-zinc-600"><Building className="w-3 h-3 inline mr-0.5" />{director.otherCompanies} sociedades</span>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          {director.riskFlag && (
            <div className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-red-500/10 border border-red-500/20 text-[9px] text-red-400 font-medium">
              <Flag className="w-2.5 h-2.5" />Riesgo
            </div>
          )}
          {director.linkedInUrl && (
            <a href={director.linkedInUrl} target="_blank" rel="noopener noreferrer"
              className="text-[10px] text-blue-400 hover:text-blue-300 flex items-center gap-0.5">
              LinkedIn <ExternalLink className="w-2.5 h-2.5" />
            </a>
          )}
        </div>
      </div>
    </motion.div>
  )
}
