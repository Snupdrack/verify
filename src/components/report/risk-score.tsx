'use client'

import { motion } from 'framer-motion'
import { Shield, ShieldAlert, ShieldCheck, ShieldX } from 'lucide-react'
import { cn } from '@/lib/utils'

interface RiskScoreGaugeProps {
  score: number
  level: string
  loading?: boolean
}

export function RiskScoreGauge({ score, level, loading }: RiskScoreGaugeProps) {
  const isHigh = level === 'high'
  const isMedium = level === 'medium'
  const isLow = level === 'low'
  
  const color = isHigh ? 'text-red-400' : isMedium ? 'text-amber-400' : 'text-emerald-400'
  const bgGlow = isHigh ? 'shadow-red-500/20' : isMedium ? 'shadow-amber-500/20' : 'shadow-emerald-500/20'
  const borderColor = isHigh ? 'border-red-500/30' : isMedium ? 'border-amber-500/30' : 'border-emerald-500/30'
  const gradientFrom = isHigh ? 'from-red-600' : isMedium ? 'from-amber-600' : 'from-emerald-600'
  const gradientTo = isHigh ? 'to-red-400' : isMedium ? 'to-amber-400' : 'to-emerald-400'
  
  const Icon = isHigh ? ShieldX : isMedium ? ShieldAlert : ShieldCheck
  
  const levelLabel = level === 'pending' ? 'ANALIZANDO' : level === 'high' ? 'ALTO RIESGO' : level === 'medium' ? 'RIESGO MEDIO' : 'BAJO RIESGO'
  
  return (
    <div className={cn(
      "rounded-2xl border bg-zinc-900/50 p-6 shadow-xl",
      borderColor, bgGlow
    )}>
      <div className="flex flex-col md:flex-row items-center gap-6">
        {/* Circular gauge */}
        <div className="relative w-36 h-36 flex-shrink-0">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
            {/* Background circle */}
            <circle
              cx="60" cy="60" r="50"
              fill="none"
              stroke="rgba(255,255,255,0.05)"
              strokeWidth="10"
            />
            {/* Score arc */}
            <motion.circle
              cx="60" cy="60" r="50"
              fill="none"
              stroke="url(#riskGradient)"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={`${2 * Math.PI * 50}`}
              initial={{ strokeDashoffset: 2 * Math.PI * 50 }}
              animate={{ strokeDashoffset: 2 * Math.PI * 50 * (1 - score / 100) }}
              transition={{ duration: 1.5, ease: "easeOut", delay: 0.3 }}
            />
            <defs>
              <linearGradient id="riskGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={isHigh ? '#ef4444' : isMedium ? '#f59e0b' : '#10b981'} />
                <stop offset="100%" stopColor={isHigh ? '#f87171' : isMedium ? '#fbbf24' : '#34d399'} />
              </linearGradient>
            </defs>
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <motion.span
              className={cn("text-3xl font-bold", color)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              {loading ? '--' : score}
            </motion.span>
            <span className="text-[10px] text-zinc-500">/100</span>
          </div>
        </div>
        
        {/* Score info */}
        <div className="flex-1 text-center md:text-left">
          <div className="flex items-center gap-2 justify-center md:justify-start mb-2">
            <Icon className={cn("w-5 h-5", color)} />
            <span className={cn("text-lg font-bold tracking-wide", color)}>
              {levelLabel}
            </span>
          </div>
          <p className="text-sm text-zinc-400 max-w-md">
            {isHigh 
              ? 'Se detectaron múltiples indicadores de riesgo significativos. Se recomienda no proceder con la relación comercial sin una investigación adicional profunda.'
              : isMedium
              ? 'Se identificaron algunos factores de riesgo que requieren atención. Se sugiere realizar una debida diligencia ampliada antes de cualquier compromiso comercial.'
              : 'La entidad presenta un perfil de riesgo bajo. Los registros legales, fiscales y de reputación están en orden. Se recomienda proceder con las verificaciones estándar.'
            }
          </p>
          
          {/* Risk bar */}
          <div className="mt-4 w-full max-w-md mx-auto md:mx-0">
            <div className="flex justify-between text-[10px] text-zinc-600 mb-1">
              <span>Bajo</span>
              <span>Medio</span>
              <span>Alto</span>
            </div>
            <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
              <motion.div
                className={cn("h-full rounded-full bg-gradient-to-r", gradientFrom, gradientTo)}
                initial={{ width: '0%' }}
                animate={{ width: `${score}%` }}
                transition={{ duration: 1.5, ease: "easeOut", delay: 0.3 }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
