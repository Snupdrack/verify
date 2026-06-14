'use client'

import { motion } from 'framer-motion'
import { ShieldCheck, Gem, BookOpen } from 'lucide-react'
import { Trademark, DOFEntry } from '@/lib/store'

interface TrademarksAndDOFProps { trademarks: Trademark[]; dofEntries: DOFEntry[] }

export function TrademarksAndDOF({ trademarks, dofEntries }: TrademarksAndDOFProps) {
  if ((!trademarks || trademarks.length === 0) && (!dofEntries || dofEntries.length === 0)) return null

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Trademarks */}
      {trademarks.length > 0 && (
        <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-5">
          <div className="flex items-center gap-2 mb-3">
            <Gem className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-semibold text-cyan-400">Marcas & Patentes (IMPI/MARCANET)</h3>
          </div>
          <div className="space-y-2">
            {trademarks.map((tm, i) => (
              <div key={i} className="p-2.5 rounded-lg bg-zinc-800/30 border border-zinc-700/30">
                <div className="text-sm font-medium text-zinc-200">{tm.name}</div>
                <div className="flex items-center gap-2 mt-1 text-[10px]">
                  <span className="text-cyan-400/80">{tm.type}</span>
                  <span className="text-zinc-600">•</span>
                  <span className={tm.status?.toLowerCase().includes('registrada') ? 'text-emerald-400' : 'text-amber-400'}>{tm.status}</span>
                  {tm.holder && tm.holder !== 'N/D' && (<><span className="text-zinc-600">•</span><span className="text-zinc-500">{tm.holder}</span></>)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* DOF Entries */}
      {dofEntries.length > 0 && (
        <div className="rounded-xl border border-purple-500/20 bg-purple-500/5 p-5">
          <div className="flex items-center gap-2 mb-3">
            <BookOpen className="w-4 h-4 text-purple-400" />
            <h3 className="text-sm font-semibold text-purple-400">Diario Oficial de la Federación (DOF)</h3>
          </div>
          <div className="space-y-2">
            {dofEntries.map((dof, i) => (
              <div key={i} className="p-2.5 rounded-lg bg-zinc-800/30 border border-zinc-700/30">
                <div className="text-sm font-medium text-zinc-200">{dof.title}</div>
                {dof.summary && <div className="text-xs text-zinc-500 mt-1 line-clamp-2">{dof.summary}</div>}
                <div className="flex items-center gap-2 mt-1 text-[10px]">
                  <span className="text-purple-400/80">{dof.type}</span>
                  {dof.date && dof.date !== 'N/D' && (<><span className="text-zinc-600">•</span><span className="text-zinc-500">{dof.date}</span></>)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
