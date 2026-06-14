# VerifyMX — B2B Background Checks Platform

Plataforma de verificación corporativa en tiempo real para el mercado mexicano. Ingresas el nombre de una empresa y el sistema ejecuta scrapers simultáneos sobre fuentes gubernamentales, OSINT y registros corporativos, entregando un reporte de riesgo con score animado.

---

## Tabla de Contenidos

- [Arquitectura](#arquitectura)
- [Stack Tecnológico](#stack-tecnológico)
- [Requisitos del Sistema](#requisitos-del-sistema)
- [Instalación Local (Desarrollo)](#instalación-local-desarrollo)
- [Despliegue en Producción](#despliegue-en-producción)
  - [1. Preparación del Servidor](#1-preparación-del-servidor)
  - [2. Variables de Entorno](#2-variables-de-entorno)
  - [3. Build de Producción](#3-build-de-producción)
  - [4. Base de Datos](#4-base-de-datos)
  - [5. Servicio WebSocket (Scraping)](#5-servicio-websocket-scraping)
  - [6. Reverse Proxy con Caddy](#6-reverse-proxy-con-caddy)
  - [7. Process Manager (systemd)](#7-process-manager-systemd)
  - [8. SSL / HTTPS Automático](#8-ssl--https-automático)
- [Estructura del Proyecto](#estructura-del-proyecto)
- [Módulos de Scraping](#módulos-de-scraping)
- [API y WebSocket Events](#api-y-websocket-events)
- [Troubleshooting](#troubleshooting)
- [Licencia](#licencia)

---

## Arquitectura

```
                    ┌──────────────┐
                    │   Navegador   │
                    │  (React SPA)  │
                    └──────┬───────┘
                           │
                    ┌──────▼───────┐
                    │    Caddy      │
                    │  :443/:80    │
                    │  Reverse Proxy│
                    └──┬───────┬───┘
                       │       │
              ┌────────▼┐  ┌───▼────────────┐
              │ Next.js  │  │  Socket.io WS  │
              │  :3000   │  │   :3003        │
              │ (SSR/API)│  │ (Scraping Svc) │
              └────┬─────┘  └───────┬────────┘
                   │                │
              ┌────▼─────┐   ┌──────▼──────┐
              │ Prisma   │   │  Scrapers    │
              │ SQLite   │   │ Legal/OSINT/ │
              │          │   │ Corporate    │
              └──────────┘   └─────────────┘
```

- **Next.js** sirve la UI y API REST en puerto 3000.
- **Socket.io** en puerto 3003 orquesta los scrapers y emite eventos en tiempo real (`log`, `module-result`, `search-started`, `search-completed`).
- **Caddy** actúa como reverse proxy, termina SSL y enruta tráfico al servicio correcto basándose en el query param `?XTransformPort=3003`.

---

## Stack Tecnológico

| Capa | Tecnología | Versión |
|------|-----------|---------|
| Framework | Next.js (App Router) | 16.x |
| Lenguaje | TypeScript | 5.x |
| Estilos | Tailwind CSS | 4.x |
| Componentes | shadcn/ui + Radix | Última |
| Animaciones | Framer Motion | 12.x |
| Estado | Zustand | 5.x |
| ORM | Prisma | 6.x |
| Base de datos | SQLite | — |
| WebSocket | Socket.io | 4.8.x |
| Scraping | Playwright | 1.60.x |
| Runtime | Bun | 1.x+ |
| Reverse Proxy | Caddy | 2.x |
| IA | z-ai-web-dev-sdk | 0.0.17+ |

---

## Requisitos del Sistema

### Desarrollo
- **Node.js** >= 18.x o **Bun** >= 1.x
- **npm** o **bun** como gestor de paquetes

### Producción
- **Servidor Linux** (Ubuntu 22.04+ / Debian 12+ recomendado)
- **2 vCPU / 4 GB RAM** mínimo (4 vCPU / 8 GB recomendado para scraping paralelo)
- **20 GB disco** SSD
- **Bun** instalado globalmente
- **Caddy** instalado para reverse proxy y SSL
- **Playwright** con browsers instalados (`npx playwright install --with-deps chromium`)
- Puertos abiertos: **80**, **443** (Caddy gestiona el resto internamente)

---

## Instalación Local (Desarrollo)

### 1. Clonar e instalar dependencias

```bash
# Descomprimir el ZIP
unzip verifymx-source-code.zip -d verifymx
cd verifymx

# Instalar dependencias del frontend
bun install

# Instalar dependencias del servicio de scraping
cd mini-services/background-check-service
bun install
cd ../..
```

### 2. Configurar base de datos

```bash
# Generar cliente Prisma
bun run db:generate

# Crear tablas en SQLite
bun run db:push
```

### 3. Variables de entorno

Crear archivo `.env` en la raíz del proyecto:

```env
DATABASE_URL="file:./db/custom.db"
NODE_ENV="development"
```

### 4. Iniciar en modo desarrollo

```bash
# Terminal 1 — Frontend Next.js
bun run dev

# Terminal 2 — Servicio WebSocket + Scrapers
cd mini-services/background-check-service
bun run dev
```

La aplicación estará disponible en `http://localhost:3000`.

---

## Despliegue en Producción

### 1. Preparación del Servidor

```bash
# Actualizar sistema
sudo apt update && sudo apt upgrade -y

# Instalar Bun
curl -fsSL https://bun.sh/install | bash
source ~/.bashrc

# Instalar Caddy
sudo apt install -y debian-keyring debian-archive-keyring apt-transport-https
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | \
  sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | \
  sudo tee /etc/apt/sources.list.d/caddy-stable.list
sudo apt update
sudo apt install caddy

# Instalar Playwright con dependencias del sistema
npx playwright install --with-deps chromium
```

### 2. Variables de Entorno

Crear `/home/deploy/verifymx/.env` (ajustar ruta según tu servidor):

```env
# Base de datos
DATABASE_URL="file:./db/custom.db"

# Entorno
NODE_ENV="production"

# Dominio (para CORS y cookies seguras)
NEXT_PUBLIC_APP_URL="https://verifymx.tudominio.com"

# Puerto interno de Next.js
PORT=3000
```

### 3. Build de Producción

```bash
cd /home/deploy/verifymx

# Instalar dependencias
bun install

# Generar cliente Prisma
bun run db:generate

# Crear/actualizar tablas
bun run db:push

# Build de Next.js (genera standalone output)
bun run build
```

El build genera `.next/standalone/` con todo lo necesario para ejecutar sin `node_modules` completo.

### 4. Base de Datos

SQLite no requiere configuración adicional. El archivo se crea automáticamente en `db/custom.db`. Para producción:

```bash
# Asegurar permisos
mkdir -p db
chmod 750 db
chmod 640 db/custom.db

# Backup periódico (agregar a cron)
# crontab -e
# 0 2 * * * cp /home/deploy/verifymx/db/custom.db /home/deploy/verifymx/db/backup/custom-$(date +\%Y\%m\%d).db
```

### 5. Servicio WebSocket (Scraping)

El servicio de scraping corre independientemente con Bun:

```bash
cd /home/deploy/verifymx/mini-services/background-check-service

# Instalar dependencias
bun install

# Verificar que inicia correctamente
bun run index.ts
```

Deberías ver:
```
🔌 Background Check Service running on port 3003
```

Presiona `Ctrl+C` y configúralo como servicio del sistema (ver sección systemd).

### 6. Reverse Proxy con Caddy

Editar el Caddyfile (`/etc/caddy/Caddyfile`):

```caddyfile
verifymx.tudominio.com {
    # Enrutar WebSocket al servicio de scraping en puerto 3003
    @transform_port_query {
        query XTransformPort=*
    }

    handle @transform_port_query {
        reverse_proxy localhost:{query.XTransformPort} {
            header_up Host {host}
            header_up X-Forwarded-For {remote_host}
            header_up X-Forwarded-Proto {scheme}
            header_up X-Real-IP {remote_host}
        }
    }

    # Todo lo demás va a Next.js en puerto 3000
    handle {
        reverse_proxy localhost:3000 {
            header_up Host {host}
            header_up X-Forwarded-For {remote_host}
            header_up X-Forwarded-Proto {scheme}
            header_up X-Real-IP {remote_host}
        }
    }

    # Logs de acceso
    log {
        output file /var/log/caddy/verifymx-access.log
    }
}
```

Aplicar configuración:

```bash
# Validar Caddyfile
caddy validate --config /etc/caddy/Caddyfile

# Recargar Caddy
sudo systemctl reload caddy
```

### 7. Process Manager (systemd)

#### Servicio Next.js

Crear `/etc/systemd/system/verifymx-web.service`:

```ini
[Unit]
Description=VerifyMX Next.js Web App
After=network.target

[Service]
Type=simple
User=deploy
WorkingDirectory=/home/deploy/verifymx
ExecStart=/home/deploy/.bun/bin/bun .next/standalone/server.js
Restart=always
RestartSec=5
Environment=NODE_ENV=production
Environment=PORT=3000
Environment=DATABASE_URL=file:./db/custom.db

# Seguridad
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=read-only
ReadWritePaths=/home/deploy/verifymx/db /home/deploy/verifymx/.next

[Install]
WantedBy=multi-user.target
```

#### Servicio WebSocket (Scraping)

Crear `/etc/systemd/system/verifymx-scraping.service`:

```ini
[Unit]
Description=VerifyMX Scraping WebSocket Service
After=network.target

[Service]
Type=simple
User=deploy
WorkingDirectory=/home/deploy/verifymx/mini-services/background-check-service
ExecStart=/home/deploy/.bun/bin/bun index.ts
Restart=always
RestartSec=5
Environment=NODE_ENV=production
Environment=PORT=3003

# Seguridad
NoNewPrivileges=true
ProtectSystem=strict
ReadWritePaths=/home/deploy/verifymx/db

[Install]
WantedBy=multi-user.target
```

#### Activar e iniciar servicios

```bash
# Recargar systemd
sudo systemctl daemon-reload

# Habilitar al arranque
sudo systemctl enable verifymx-web verifymx-scraping

# Iniciar servicios
sudo systemctl start verifymx-web verifymx-scraping

# Verificar estado
sudo systemctl status verifymx-web
sudo systemctl status verifymx-scraping
```

#### Comandos útiles

```bash
# Ver logs en tiempo real
sudo journalctl -u verifymx-web -f
sudo journalctl -u verifymx-scraping -f

# Reiniciar servicios
sudo systemctl restart verifymx-web
sudo systemctl restart verifymx-scraping

# Reiniciar después de actualizar código
sudo systemctl restart verifymx-web verifymx-scraping
```

### 8. SSL / HTTPS Automático

Caddy gestiona certificados SSL automáticamente via Let's Encrypt. Solo necesitas:

1. Que el dominio apunte al servidor (DNS A record)
2. Puertos 80 y 443 abiertos en el firewall
3. El Caddyfile configurado con el dominio real

```bash
# Verificar certificados
caddy list-modules | grep tls

# Los certificados se almacenan automáticamente en:
# /var/lib/caddy/.local/share/caddy/certificates/
```

---

## Estructura del Proyecto

```
verifymx/
├── prisma/
│   └── schema.prisma              # Esquema de base de datos (SQLite)
├── src/
│   ├── app/
│   │   ├── layout.tsx             # Layout raíz (dark theme, fuentes)
│   │   ├── page.tsx               # Página principal (hero → split view)
│   │   ├── globals.css            # Estilos globales + Tailwind
│   │   └── api/
│   │       ├── route.ts           # Health check endpoint
│   │       └── background-check/
│   │           └── route.ts       # API REST para búsquedas
│   ├── components/
│   │   ├── header.tsx             # Navegación superior
│   │   ├── search-bar.tsx         # Barra de búsqueda con indicador WiFi
│   │   ├── scraping-console.tsx   # Consola tipo terminal con logs en vivo
│   │   ├── report-panel.tsx       # Panel de reporte con skeletons
│   │   ├── report/
│   │   │   ├── company-profile.tsx   # Perfil de la empresa (RFC, dirección)
│   │   │   ├── risk-score.tsx        # Gauge SVG animado de riesgo
│   │   │   ├── legal-status.tsx      # Badges legales/fiscales
│   │   │   ├── news-alerts.tsx       # Noticias con sentimiento
│   │   │   ├── corporate-structure.tsx # Directores y banderas de riesgo
│   │   │   ├── judicial-records.tsx   # Registros judiciales
│   │   │   ├── trademarks-dof.tsx     # Marcas y DOF
│   │   │   └── risk-factors.tsx       # Factores de riesgo
│   │   └── ui/                    # Componentes shadcn/ui (50+ componentes)
│   ├── hooks/
│   │   ├── use-websocket.ts       # Hook de conexión Socket.io
│   │   ├── use-toast.ts           # Notificaciones toast
│   │   └── use-mobile.ts          # Detección de dispositivo
│   └── lib/
│       ├── store.ts               # Zustand store (tipos + estado global)
│       ├── db.ts                  # Cliente Prisma
│       └── utils.ts               # Utilidades (cn, etc.)
├── mini-services/
│   └── background-check-service/
│       ├── index.ts               # Socket.io server + scrapers
│       └── package.json           # Dependencias del servicio
├── examples/
│   └── websocket/                 # Ejemplos de integración WebSocket
├── public/
│   ├── logo.svg                   # Logo de VerifyMX
│   └── robots.txt
├── Caddyfile                      # Configuración de reverse proxy
├── next.config.ts                 # Configuración Next.js (standalone output)
├── tailwind.config.ts             # Configuración Tailwind
├── tsconfig.json                  # Configuración TypeScript
├── package.json                   # Dependencias principales
├── components.json                # Configuración shadcn/ui
└── .env                           # Variables de entorno (NO versionar)
```

---

## Módulos de Scraping

El servicio en `mini-services/background-check-service/index.ts` orquesta tres módulos de scraping:

### Módulo Legal (Governamental)
- **Fuentes**: SAT (Registro Federal de Contribuyentes), SIGER (Sistema de Gestión de Registros)
- **Datos obtenidos**: RFC, estado legal, fecha de registro, dirección fiscal, actividad económica
- **Técnica**: Playwright con Chromium para formularios JS-heavy y manejo de captchas

### Módulo OSINT (Open Source Intelligence)
- **Fuentes**: Google News, PROFECO, diarios digitales
- **Datos obtenidos**: Noticias relevantes, sentimiento, alertas de fraude, quejas de consumidores
- **Técnica**: HTTP requests con rotación de User-Agent, delays humanizados, anti-bloqueo

### Módulo Corporate (Corporativo)
- **Fuentes**: Directorios profesionales, registros públicos de accionistas
- **Datos obtenidos**: Directores/accionistas, estructura corporativa, vinculaciones
- **Técnica**: Scraping con sesiones rotativas y manejo de rate limiting

### Eventos WebSocket

| Evento | Dirección | Descripción |
|--------|-----------|-------------|
| `search-started` | Server → Client | Inicia búsqueda con ID y nombre |
| `log` | Server → Client | Mensaje de log en tiempo real |
| `module-result` | Server → Client | Resultado parcial de un módulo |
| `search-completed` | Server → Client | Búsqueda completada con datos finales |
| `start-search` | Client → Server | Cliente solicita búsqueda de empresa |

---

## Troubleshooting

### El WebSocket no conecta

```bash
# Verificar que el servicio de scraping está corriendo
sudo systemctl status verifymx-scraping

# Verificar puerto 3003
ss -tlnp | grep 3003

# Ver logs del servicio
sudo journalctl -u verifymx-scraping -f
```

### Error de base de datos

```bash
# Verificar que el archivo SQLite existe
ls -la db/custom.db

# Regenerar la base de datos
bun run db:push

# Verificar permisos
chmod 640 db/custom.db
```

### Build falla

```bash
# Limpiar caché
rm -rf .next

# Reinstalar dependencias
rm -rf node_modules
bun install

# Build de nuevo
bun run build
```

### Playwright no encuentra browsers

```bash
# Instalar Chromium y dependencias
npx playwright install --with-deps chromium

# Verificar instalación
npx playwright --version
```

### Caddy no arranca

```bash
# Validar configuración
caddy validate --config /etc/caddy/Caddyfile

# Ver logs
sudo journalctl -u caddy -f

# Verificar puertos
ss -tlnp | grep -E '80|443'
```

---

## Flujo de Actualización en Producción

```bash
# 1. Acceder al directorio del proyecto
cd /home/deploy/verifymx

# 2. Obtener cambios (si usas git) o reemplazar archivos
git pull origin main

# 3. Instalar dependencias
bun install

# 4. Regenerar Prisma si cambió el schema
bun run db:generate
bun run db:push

# 5. Rebuild
bun run build

# 6. Reiniciar servicios
sudo systemctl restart verifymx-web verifymx-scraping

# 7. Verificar
sudo systemctl status verifymx-web verifymx-scraping
curl -s https://verifymx.tudominio.com/api | head -5
```

---

## Licencia

Propiedad privada. Todos los derechos reservados.
