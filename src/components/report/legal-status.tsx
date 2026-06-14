'use client'

import { Scale, FileText, Copyright, BookOpen } from 'lucide-react'
import { LegalResult, JudicialRecord, Trademark, DOFEntry } from '@/lib/store'
import { cn } from '@/lib/utils'

interface LegalStatusProps { data: LegalResult }

export function LegalStatus({ data }: LegalStatusProps) {
  const { company, verified, judicialRecords, trademarks, dofEntries } = data
  const isActive = company.legalStatus === 'ACTIVO'
  const isSuspended = company.legalStatus === 'SUSPENDIDO'
  const isTaxCurrent = company.taxSituation.toLowerCase().includes('corriente')
  const hasTaxDebt = company.taxSituation.toLowerCase().includes('adeudo')

  return (
    <div className="rounded-xl border border-zinc-800/50 bg-zinc-900/50 p-5">
      <div className="flex items-center gap-2 mb-4">
        <Scale className="w-4 h-4 text-blue-400" />
        <h3 className="text-sm font-semibold text-zinc-300">Estatus Legal & Fiscal</h3>
      </div>
      <div className="space-y-3">
        <StatusBadge label="Estatus Legal" value={company.legalStatus} good={isActive} bad={isSuspended} />
        <StatusBadge label="Situación Fiscal (SAT)" value={company.taxSituation} good={isTaxCurrent} bad={hasTaxDebt} />
        <div className="flex items-center justify-between text-xs">
          <span className="text-zinc-500">Última declaración</span>
          <span className={cn("font-mono", company.lastFiling !== 'N/D' ? "text-zinc-300" : "text-red-400")}>{company.lastFiling}</span>
        </div>
        <div className="pt-2 border-t border-zinc-800/50 flex items-center gap-2">
          {verified ? (
            <><div className="w-3 h-3 rounded-full bg-emerald-500 flex-shrink-0" /><span className="text-xs text-emerald-400">Entidad verificada en registros oficiales</span></>
          ) : (
            <><div className="w-3 h-3 rounded-full bg-red-500 flex-shrink-0" /><span className="text-xs text-red-400">No se pudo verificar la entidad</span></>
          )}
        </div>
      </div>

      {/* Judicial Records Count */}
      {judicialRecords.length > 0 && (
        <div className="mt-3 pt-3 border-t border-zinc-800/50">
          <div className="flex items-center gap-2 text-xs">
            <FileText className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-amber-400 font-medium">{judicialRecords.length} litigio(s) judicial(es)</span>
          </div>
        </div>
      )}
      {trademarks.length > 0 && (
        <div className="mt-1 flex items-center gap-2 text-xs">
          <Copyright className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-cyan-400">{trademarks.length} marca(s) registrada(s)</span>
        </div>
      )}
      {dofEntries.length > 0 && (
        <div className="mt-1 flex items-center gap-2 text-xs">
          <BookOpen className="w-3.5 h-3.5 text-purple-400" />
          <span className="text-purple-400">{dofEntries.length} entrada(s) DOF</span>
        </div>
      )}
    </div>
  )
}

function StatusBadge({ label, value, good, bad }: { label: string; value: string; good: boolean; bad: boolean }) {
  return (
    <div className={cn("p-2.5 rounded-lg border", good ? "bg-emerald-500/5 border-emerald-500/20" : bad ? "bg-red-500/5 border-red-500/20" : "bg-amber-500/5 border-amber-500/20")}>
      <div className="text-[10px] text-zinc-500 mb-0.5">{label}</div>
      <div className={cn("text-sm font-semibold", good ? "text-emerald-400" : bad ? "text-red-400" : "text-amber-400")}>{value}</div>
    </div>
  )
}
