'use client'

import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useBackgroundCheckStore } from '@/lib/store'
import { useWebSocket } from '@/hooks/use-websocket'
import { SearchBar } from '@/components/search-bar'
import { ScrapingConsole } from '@/components/scraping-console'
import { ReportPanel } from '@/components/report-panel'
import { Header } from '@/components/header'

export default function Home() {
  const { status, isConnected } = useBackgroundCheckStore()
  const { startSearch } = useWebSocket()
  
  const isSearching = status === 'searching'
  const isCompleted = status === 'completed'
  
  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white flex flex-col">
      <Header />
      
      <main className="flex-1 flex flex-col">
        {/* Hero / Search Section */}
        <AnimatePresence mode="wait">
          {!isSearching && !isCompleted ? (
            <motion.div
              key="hero"
              initial={{ opacity: 1 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.4 }}
              className="flex flex-col items-center justify-center flex-1 px-4"
            >
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.1 }}
                className="text-center mb-10"
              >
                <h1 className="text-5xl md:text-6xl font-bold mb-4 tracking-tight">
                  <span className="bg-gradient-to-r from-emerald-400 via-cyan-400 to-blue-400 bg-clip-text text-transparent">
                    Background Check
                  </span>
                </h1>
                <p className="text-lg md:text-xl text-zinc-400 max-w-2xl mx-auto leading-relaxed">
                  Verifica en tiempo real si una empresa es real, legal y financieramente saludable. 
                  Scraping real con búsqueda web, extracción de contenido y análisis con IA.
                </p>
                <div className="mt-3 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-xs text-emerald-400 font-medium">Scraping en vivo con fuentes reales</span>
                </div>
              </motion.div>
              
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.3 }}
                className="w-full max-w-2xl"
              >
                <SearchBar onSearch={startSearch} isConnected={isConnected} />
              </motion.div>
              
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.6 }}
                className="mt-8 flex flex-wrap gap-2 justify-center"
              >
                {['Pizzas Nito', 'TechMex Solutions', 'Constructora del Pacífico', 'Cemex', 'Bimbo'].map((example) => (
                  <button
                    key={example}
                    onClick={() => startSearch(example)}
                    className="px-3 py-1.5 text-sm rounded-full bg-zinc-800/60 border border-zinc-700/50 text-zinc-400 hover:text-white hover:border-emerald-500/50 hover:bg-zinc-800 transition-all duration-200"
                  >
                    {example}
                  </button>
                ))}
              </motion.div>
              
              {/* Feature pills */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.8 }}
                className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-4 max-w-3xl w-full"
              >
                {[
                  { icon: '⚖️', title: 'Módulo Legal (Real)', desc: 'Web search SAT/SIGER + LLM extraction' },
                  { icon: '🔍', title: 'OSINT & Noticias (Real)', desc: 'Búsqueda web + page_reader + NLP' },
                  { icon: '👔', title: 'Estructura Corporativa (Real)', desc: 'LinkedIn search + LLM director parse' },
                ].map((f, i) => (
                  <div key={i} className="p-4 rounded-xl bg-zinc-900/50 border border-zinc-800/50 text-center">
                    <div className="text-2xl mb-2">{f.icon}</div>
                    <div className="text-sm font-semibold text-zinc-200">{f.title}</div>
                    <div className="text-xs text-zinc-500 mt-1">{f.desc}</div>
                  </div>
                ))}
              </motion.div>
            </motion.div>
          ) : (
            <motion.div
              key="results"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.4 }}
              className="flex-1 flex flex-col"
            >
              {/* Compact search bar at top */}
              <div className="border-b border-zinc-800/50 bg-zinc-900/30 backdrop-blur-sm px-4 py-3">
                <div className="max-w-7xl mx-auto">
                  <SearchBar onSearch={startSearch} isConnected={isConnected} compact />
                </div>
              </div>
              
              {/* Split view: Console + Report */}
              <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
                {/* Left: Scraping Console */}
                <div className="lg:w-[420px] lg:min-w-[420px] border-r border-zinc-800/50 flex flex-col">
                  <ScrapingConsole />
                </div>
                
                {/* Right: Report Panel */}
                <div className="flex-1 overflow-y-auto">
                  <ReportPanel />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  )
}
