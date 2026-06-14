'use client'

import { motion } from 'framer-motion'
import { AlertTriangle } from 'lucide-react'

interface RiskFactorsProps {
  factors: string[]
}

export function RiskFactors({ factors }: RiskFactorsProps) {
  return (
    <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-5">
      <div className="flex items-center gap-2 mb-4">
        <AlertTriangle className="w-4 h-4 text-red-400" />
        <h3 className="text-sm font-semibold text-red-400">Factores de Riesgo Detectados</h3>
        <span className="ml-auto px-2 py-0.5 rounded bg-red-500/10 text-[10px] font-semibold text-red-400 border border-red-500/20">
          {factors.length} alertas
        </span>
      </div>
      
      <div className="space-y-2">
        {factors.map((factor, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.08 }}
            className="flex items-start gap-2 p-2.5 rounded-lg bg-red-500/5 border border-red-500/10"
          >
            <span className="w-5 h-5 rounded-full bg-red-500/20 text-red-400 flex items-center justify-center text-[10px] font-bold flex-shrink-0 mt-0.5">
              {i + 1}
            </span>
            <span className="text-xs text-red-300">{factor}</span>
          </motion.div>
        ))}
      </div>
    </div>
  )
}
