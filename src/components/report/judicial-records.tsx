'use client'

import { motion } from 'framer-motion'
import { FileText, ExternalLink } from 'lucide-react'
import { JudicialRecord } from '@/lib/store'
import { cn } from '@/lib/utils'

interface JudicialRecordsProps { records: JudicialRecord[] }

export function JudicialRecords({ records }: JudicialRecordsProps) {
  if (!records || records.length === 0) return null

  return (
    <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-5">
      <div className="flex items-center gap-2 mb-4">
        <FileText className="w-4 h-4 text-amber-400" />
        <h3 className="text-sm font-semibold text-amber-400">Litigios & Sentencias (Búho Legal / CJF)</h3>
        <span className="ml-auto px-2 py-0.5 rounded bg-amber-500/10 text-[10px] font-semibold text-amber-400 border border-amber-500/20">
          {records.length} expedientes
        </span>
      </div>
      <div className="space-y-2.5">
        {records.map((rec, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
            className="p-3 rounded-lg bg-zinc-800/30 border border-zinc-700/30">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-zinc-200 line-clamp-2">{rec.type}</div>
                <div className="text-xs text-zinc-500 mt-1">{rec.summary || rec.caseId}</div>
                <div className="flex items-center gap-2 mt-1.5">
                  <span className="text-[10px] text-zinc-600">{rec.court}</span>
                  {rec.date && rec.date !== 'N/D' && (<><span className="text-[10px] text-zinc-700">•</span><span className="text-[10px] text-zinc-600">{rec.date}</span></>)}
                </div>
              </div>
              <div className={cn("flex-shrink-0 px-2 py-0.5 rounded text-[10px] font-medium",
                rec.status?.toLowerCase().includes('activo') ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                rec.status?.toLowerCase().includes('resuelto') || rec.status?.toLowerCase().includes('favorable') ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                'bg-zinc-500/10 text-zinc-400 border border-zinc-500/20'
              )}>{rec.status}</div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  )
}
