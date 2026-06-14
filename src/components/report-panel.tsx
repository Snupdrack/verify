'use client'

import { motion } from 'framer-motion'
import { useBackgroundCheckStore } from '@/lib/store'
import { RiskScoreGauge } from './report/risk-score'
import { CompanyProfile } from './report/company-profile'
import { LegalStatus } from './report/legal-status'
import { JudicialRecords } from './report/judicial-records'
import { TrademarksAndDOF } from './report/trademarks-dof'
import { NewsAlerts } from './report/news-alerts'
import { CorporateStructure } from './report/corporate-structure'
import { RiskFactors } from './report/risk-factors'
import { Skeleton } from '@/components/ui/skeleton'

export function ReportPanel() {
  const { result, status } = useBackgroundCheckStore()
  const isSearching = status === 'searching'

  if (!result && !isSearching) {
    return (
      <div className="flex items-center justify-center h-full text-zinc-600 p-8">
        <div className="text-center">
          <div className="text-4xl mb-3">📊</div>
          <p className="text-sm">Los resultados del reporte aparecerán aquí</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-5xl mx-auto">
      {/* Risk Score */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <RiskScoreGauge score={result?.riskScore ?? 0} level={result?.riskLevel ?? 'pending'} loading={isSearching && !result} />
      </motion.div>

      {/* Company Profile + Legal Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 }}>
          {result?.legal ? <CompanyProfile data={result.legal} /> : <CardSkeleton title="Perfil de Empresa" />}
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.15 }}>
          {result?.legal ? <LegalStatus data={result.legal} /> : <CardSkeleton title="Estatus Legal & Fiscal" />}
        </motion.div>
      </div>

      {/* Judicial Records (Búho Legal / CJF) */}
      {result?.legal?.judicialRecords && result.legal.judicialRecords.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.2 }}>
          <JudicialRecords records={result.legal.judicialRecords} />
        </motion.div>
      )}

      {/* Trademarks & DOF */}
      {result?.legal && (result.legal.trademarks.length > 0 || result.legal.dofEntries.length > 0) && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.25 }}>
          <TrademarksAndDOF trademarks={result.legal.trademarks} dofEntries={result.legal.dofEntries} />
        </motion.div>
      )}

      {/* OSINT / News Alerts (Expanded) */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.3 }}>
        {result?.osint ? <NewsAlerts data={result.osint} /> : <CardSkeleton title="OSINT & Reputación" />}
      </motion.div>

      {/* Corporate Structure (Expanded) */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.4 }}>
        {result?.corporate ? <CorporateStructure data={result.corporate} /> : <CardSkeleton title="Estructura Corporativa" />}
      </motion.div>

      {/* Risk Factors */}
      {result?.riskFactors && result.riskFactors.length > 0 && result.riskFactors[0] !== 'No se detectaron factores de riesgo significativos' && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.5 }}>
          <RiskFactors factors={result.riskFactors} />
        </motion.div>
      )}
    </div>
  )
}

function CardSkeleton({ title }: { title: string }) {
  return (
    <div className="rounded-xl border border-zinc-800/50 bg-zinc-900/50 p-5">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
        <h3 className="text-sm font-semibold text-zinc-300">{title}</h3>
        <span className="ml-auto text-[10px] text-zinc-600 animate-pulse">Scraping real en progreso...</span>
      </div>
      <div className="space-y-3">
        <Skeleton className="h-4 w-3/4 bg-zinc-800/50" />
        <Skeleton className="h-4 w-1/2 bg-zinc-800/50" />
        <Skeleton className="h-4 w-2/3 bg-zinc-800/50" />
      </div>
    </div>
  )
}
