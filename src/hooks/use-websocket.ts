'use client'

import { useEffect, useRef, useCallback } from 'react'
import { io, Socket } from 'socket.io-client'
import { useBackgroundCheckStore, LogEntry } from '@/lib/store'

export function useWebSocket() {
  const socketRef = useRef<Socket | null>(null)
  const { setConnected, addLog, setResult, setStatus, setSearchId, updateModuleResult } = useBackgroundCheckStore()
  
  useEffect(() => {
    // Determine WebSocket server URL
    // In production, use the same origin with XTransformPort query parameter (Caddy handles routing)
    // In development, connect directly to the WS server on port 3003
    const wsUrl = typeof window !== 'undefined' && window.location.port === '81'
      ? `${window.location.protocol}//${window.location.hostname}:81/?XTransformPort=3003`
      : 'http://localhost:3003'

    const socket = io(wsUrl, {
      transports: ['websocket', 'polling'],
      forceNew: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
      timeout: 15000,
    })
    
    socketRef.current = socket
    
    socket.on('connect', () => {
      console.log('[WS] Connected to background check service')
      setConnected(true)
    })
    
    socket.on('disconnect', () => {
      console.log('[WS] Disconnected')
      setConnected(false)
    })
    
    socket.on('log', (log: LogEntry) => {
      addLog(log)
    })
    
    socket.on('search-started', (data: { searchId: string; query: string }) => {
      setSearchId(data.searchId)
      setStatus('searching')
    })
    
    socket.on('module-result', (data: { searchId: string; module: string; data: any }) => {
      updateModuleResult(data.module, data.data)
    })
    
    socket.on('search-completed', (data: { searchId: string; result: any }) => {
      setResult(data.result)
      setStatus('completed')
    })
    
    socket.on('search-error', (data: { searchId: string; error: string }) => {
      setStatus('error')
    })
    
    return () => {
      socket.disconnect()
    }
  }, [])
  
  const startSearch = useCallback(async (query: string, entityType?: string) => {
    // Reset previous results before starting new search
    useBackgroundCheckStore.getState().clearLogs()
    useBackgroundCheckStore.getState().setResult(null as any)
    useBackgroundCheckStore.getState().setStatus('idle')
    useBackgroundCheckStore.getState().setSearchId(null)

    if (socketRef.current?.connected) {
      // Use WebSocket for real-time streaming
      socketRef.current.emit('start-search', { query, entityType })
    } else {
      // Fallback to HTTP API when WebSocket is not connected
      console.log('[WS] Not connected, using HTTP API fallback')
      const store = useBackgroundCheckStore.getState()
      store.setStatus('searching')
      store.setSearchId(`http-${Date.now()}`)
      store.setConnected(true) // Enable UI even without WS

      // Add initial logs to simulate progress
      const addProgressLog = (module: string, level: LogEntry['level'], icon: string, message: string) => {
        store.addLog({
          id: Math.random().toString(36).substr(2, 9) + Date.now().toString(36),
          timestamp: new Date().toTimeString().split(' ')[0],
          module,
          level,
          icon,
          message,
        })
      }

      addProgressLog('system', 'system', '🚀', `Iniciando Background Check REAL para: "${query}"`)
      addProgressLog('system', 'info', '⚙️', 'Conectando a fuentes de datos reales (web_search + page_reader + LLM)...')
      addProgressLog('system', 'info', '📋', 'Lanzando 3 módulos de scraping en paralelo...')
      addProgressLog('legal', 'system', '🔄', `Iniciando módulo Legal para: "${query}"...`)
      addProgressLog('osint', 'system', '🔍', `Iniciando módulo OSINT para: "${query}"...`)
      addProgressLog('corporate', 'system', '👔', `Iniciando módulo de Estructura Corporativa para: "${query}"...`)

      try {
        const response = await fetch('/api/background-check', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query, entityType }),
        })

        const data = await response.json()

        if (data.error) {
          addProgressLog('system', 'error', '❌', `Error: ${data.error}`)
          store.setStatus('error')
          return
        }

        // Add logs from server
        if (data.logs) {
          for (const logMsg of data.logs) {
            const mod = logMsg.match(/\[(\w+)\]/)?.[1] || 'system'
            let level: LogEntry['level'] = 'info'
            let icon = '📄'
            if (logMsg.includes('✅')) { level = 'success'; icon = '✅' }
            else if (logMsg.includes('⚠️')) { level = 'warn'; icon = '⚠️' }
            else if (logMsg.includes('❌')) { level = 'error'; icon = '❌' }
            else if (logMsg.includes('🚀') || logMsg.includes('⚙️')) { level = 'system'; icon = '🚀' }
            
            addProgressLog(mod, level, icon, logMsg.replace(/^\[\w+\]\s*/, ''))
          }
        }

        // Set the result
        if (data.result) {
          store.setResult(data.result)
          store.setStatus('completed')
        }
      } catch (error: any) {
        addProgressLog('system', 'error', '❌', `Error en API: ${error.message}`)
        store.setStatus('error')
      }
    }
  }, [])
  
  return { startSearch }
}
