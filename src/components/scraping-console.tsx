'use client'

import { useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useBackgroundCheckStore, LogEntry } from '@/lib/store'
import { cn } from '@/lib/utils'

const levelColors: Record<string, string> = {
  info: 'text-cyan-400',
  warn: 'text-amber-400',
  error: 'text-red-400',
  success: 'text-emerald-400',
  system: 'text-purple-400',
}

const moduleColors: Record<string, string> = {
  legal: 'bg-blue-500/20 text-blue-400',
  osint: 'bg-amber-500/20 text-amber-400',
  corporate: 'bg-purple-500/20 text-purple-400',
  system: 'bg-zinc-500/20 text-zinc-400',
}

export function ScrapingConsole() {
  const { logs, status } = useBackgroundCheckStore()
  const scrollRef = useRef<HTMLDivElement>(null)
  
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [logs])
  
  return (
    <div className="flex flex-col h-full">
      {/* Console Header */}
      <div className="px-4 py-3 border-b border-zinc-800/50 bg-zinc-900/50">
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5">
            <div className="w-3 h-3 rounded-full bg-red-500/80" />
            <div className="w-3 h-3 rounded-full bg-amber-500/80" />
            <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
          </div>
          <span className="text-xs text-zinc-500 ml-2 font-mono">scraping-console</span>
          {status === 'searching' && (
            <span className="ml-auto flex items-center gap-1.5 text-xs text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              LIVE
            </span>
          )}
        </div>
      </div>
      
      {/* Console Body */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-1 font-mono text-xs">
        {logs.length === 0 ? (
          <div className="text-zinc-600 text-center py-8">
            Esperando inicio de scraping...
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {logs.map((log) => (
              <LogLine key={log.id} log={log} />
            ))}
          </AnimatePresence>
        )}
      </div>
      
      {/* Console Footer */}
      <div className="px-4 py-2 border-t border-zinc-800/50 bg-zinc-900/50">
        <div className="flex items-center justify-between text-[10px] text-zinc-600">
          <span>{logs.length} entradas</span>
          <span>{status === 'searching' ? 'Procesando...' : status === 'completed' ? 'Completado' : 'En espera'}</span>
        </div>
      </div>
    </div>
  )
}

function LogLine({ log }: { log: LogEntry }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.15 }}
      className="flex items-start gap-2 py-0.5"
    >
      <span className="text-zinc-600 flex-shrink-0 w-16">[{log.timestamp}]</span>
      <span className="flex-shrink-0 w-4 text-center">{log.icon}</span>
      <span className={cn(
        "flex-shrink-0 px-1.5 py-0.5 rounded text-[10px] font-medium min-w-[64px] text-center",
        moduleColors[log.module] || moduleColors.system
      )}>
        {log.module.toUpperCase()}
      </span>
      <span className={cn(levelColors[log.level] || levelColors.info, "break-all")}>
        {log.message}
      </span>
    </motion.div>
  )
}
