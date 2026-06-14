'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Search, Loader2, Wifi, WifiOff } from 'lucide-react'
import { useBackgroundCheckStore } from '@/lib/store'
import { cn } from '@/lib/utils'

interface SearchBarProps {
  onSearch: (query: string) => void
  isConnected: boolean
  compact?: boolean
}

export function SearchBar({ onSearch, isConnected, compact }: SearchBarProps) {
  const [input, setInput] = useState('')
  const { status, query } = useBackgroundCheckStore()
  const isSearching = status === 'searching'
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (input.trim() && !isSearching) {
      onSearch(input.trim())
    }
  }
  
  return (
    <form onSubmit={handleSubmit} className={cn(
      "relative group",
      compact ? "" : ""
    )}>
      <div className={cn(
        "flex items-center gap-3 rounded-2xl border transition-all duration-300",
        "bg-zinc-900/80 backdrop-blur-sm",
        "border-zinc-700/50",
        "group-focus-within:border-emerald-500/50 group-focus-within:shadow-lg group-focus-within:shadow-emerald-500/10",
        compact ? "px-4 py-2.5 rounded-xl" : "px-5 py-4"
      )}>
        {/* Connection indicator */}
        <div className="flex-shrink-0">
          {isConnected ? (
            <Wifi className="w-4 h-4 text-emerald-500" />
          ) : (
            <WifiOff className="w-4 h-4 text-red-500" />
          )}
        </div>
        
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={compact ? "Buscar otra empresa..." : "Nombre de empresa o régimen de autónomo..."}
          disabled={isSearching}
          className={cn(
            "flex-1 bg-transparent outline-none text-white placeholder:text-zinc-500",
            compact ? "text-sm" : "text-base md:text-lg"
          )}
        />
        
        <button
          type="submit"
          disabled={!input.trim() || isSearching}
          className={cn(
            "flex-shrink-0 flex items-center justify-center rounded-xl font-medium transition-all duration-200",
            compact ? "px-3 py-1.5 text-xs" : "px-5 py-2.5 text-sm",
            isSearching
              ? "bg-zinc-700 text-zinc-400 cursor-not-allowed"
              : "bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/20 hover:shadow-emerald-500/30"
          )}
        >
          {isSearching ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin mr-1.5" />
              {!compact && "Verificando..."}
            </>
          ) : (
            <>
              <Search className={cn("w-4 h-4", !compact && "mr-1.5")} />
              {!compact && "Buscar"}
            </>
          )}
        </button>
      </div>
    </form>
  )
}
