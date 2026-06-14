'use client'

import { Shield, Activity } from 'lucide-react'

export function Header() {
  return (
    <header className="border-b border-zinc-800/50 bg-zinc-950/50 backdrop-blur-sm px-4 py-3">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center">
            <Shield className="w-4 h-4 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-white tracking-wide">VERIFY<span className="text-emerald-400">MX</span></h1>
            <p className="text-[10px] text-zinc-500 -mt-0.5">Background Check Platform</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs text-zinc-500">
            <Activity className="w-3 h-3" />
            <span>3 Scrapers Activos</span>
          </div>
          <div className="h-4 w-px bg-zinc-800" />
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs text-zinc-400">Live</span>
          </div>
        </div>
      </div>
    </header>
  )
}
