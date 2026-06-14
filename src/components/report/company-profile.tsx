'use client'

import { Building2, FileText, MapPin, Calendar, Briefcase } from 'lucide-react'
import { LegalResult } from '@/lib/store'
import { cn } from '@/lib/utils'

interface CompanyProfileProps {
  data: LegalResult
}

export function CompanyProfile({ data }: CompanyProfileProps) {
  const { company, verified } = data
  
  return (
    <div className="rounded-xl border border-zinc-800/50 bg-zinc-900/50 p-5 h-full">
      <div className="flex items-center gap-2 mb-4">
        <Building2 className="w-4 h-4 text-cyan-400" />
        <h3 className="text-sm font-semibold text-zinc-300">Perfil de Empresa</h3>
        <span className={cn(
          "ml-auto px-2 py-0.5 rounded text-[10px] font-semibold",
          verified ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"
        )}>
          {verified ? 'VERIFICADO' : 'NO VERIFICADO'}
        </span>
      </div>
      
      <div className="space-y-3">
        <div>
          <div className="text-lg font-bold text-white">{company.name}</div>
          <div className="text-xs text-zinc-500 mt-0.5">{company.entityType}</div>
        </div>
        
        <div className="grid grid-cols-1 gap-2.5">
          <InfoRow icon={<FileText className="w-3.5 h-3.5" />} label="RFC / Tax ID" value={company.rfc} />
          <InfoRow icon={<MapPin className="w-3.5 h-3.5" />} label="Domicilio" value={company.address} />
          <InfoRow icon={<Briefcase className="w-3.5 h-3.5" />} label="Actividad" value={company.activity} />
          <InfoRow icon={<Calendar className="w-3.5 h-3.5" />} label="Fecha de Registro" value={company.registrationDate} />
        </div>
        
        <div className="pt-2 border-t border-zinc-800/50">
          <div className="text-[10px] text-zinc-600">
            Fuente: {data.verificationSource}
          </div>
        </div>
      </div>
    </div>
  )
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2">
      <div className="text-zinc-600 mt-0.5 flex-shrink-0">{icon}</div>
      <div className="min-w-0">
        <div className="text-[10px] text-zinc-600 uppercase tracking-wider">{label}</div>
        <div className="text-xs text-zinc-300 break-all">{value}</div>
      </div>
    </div>
  )
}
