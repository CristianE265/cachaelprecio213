# 🔍 CachaElPrecio.cl

> La mejor plataforma de ofertas de Chile — scraping en tiempo real de Falabella, Ripley y Paris

---

## 🚀 Instalación rápida

### 1. Requisitos
- Node.js 18 o superior → https://nodejs.org
- npm (viene incluido con Node.js)

### 2. Instalar dependencias
```bash
npm install
```

### 3. Iniciar el servidor
```bash
npm start
```

El servidor arranca en **http://localhost:3000**

---

## 📁 Estructura del proyecto

```
cachaelprecio/
├── server.js          ← Servidor Express + API REST + Cron job
├── scraper.js         ← Scraper de Falabella, Ripley y Paris
├── package.json       ← Dependencias
├── cache.json         ← Cache automática (se genera solo)
├── README.md          ← Este archivo
└── public/
    └── index.html     ← Frontend del sitio web
```

---

## 🌐 API disponible

| Endpoint | Método | Descripción |
|---|---|---|
| `/api/products` | GET | Lista de productos con filtros |
| `/api/stats` | GET | Estadísticas generales |
| `/api/status` | GET | Estado del servidor |
| `/api/refresh` | POST | Forzar actualización inmediata |

### Parámetros de `/api/products`

| Parámetro | Tipo | Ejemplo | Descripción |
|---|---|---|---|
| `store` | string | `Falabella` | Filtrar por tienda |
| `category` | string | `TV` | Filtrar por categoría |
| `minDiscount` | number | `30` | Descuento mínimo % |
| `sort` | string | `discount` | Ordenar: discount, price_asc, price_desc, rating |
| `q` | string | `samsung` | Búsqueda por texto |
| `page` | number | `1` | Página |
| `limit` | number | `50` | Productos por página |

Ejemplo:
```
GET http://localhost:3000/api/products?store=Falabella&minDiscount=40&sort=discount
```

---

## ☁️ Deploy en producción (Railway — gratis)

1. Crea cuenta en https://railway.app
2. Nuevo proyecto → Deploy from GitHub
3. Sube este proyecto a GitHub primero
4. Railway detecta automáticamente Node.js
5. Obtienes URL tipo: `https://cachaelprecio.up.railway.app`

### Variables de entorno opcionales
```
PORT=3000
```

---

## ☁️ Deploy en Render (alternativa gratis)

1. https://render.com → New Web Service
2. Conecta tu repositorio
3. Build command: `npm install`
4. Start command: `npm start`

---

## ⚙️ Cómo funciona el scraping

El scraper usa **axios + cheerio** (sin navegador headless) para mayor velocidad:

1. Llama a las APIs internas de cada tienda
2. Extrae nombre, precio, precio original, imagen y URL del producto
3. Calcula el descuento real
4. Guarda todo en memoria + archivo `cache.json`
5. El cron job repite esto cada **5 minutos**

### Tiendas soportadas
- ✅ **Falabella** — API interna de catálogo
- ✅ **Ripley** — API VTEX de catálogo
- ✅ **Paris** — API VTEX de catálogo

### Agregar más tiendas
Para agregar Lider, Sodimac, Hites, etc., agrega una función nueva en `scraper.js` 
siguiendo el mismo patrón y llámala desde `scrapeAll()`.

---

## 🛡️ Notas legales

- Este proyecto es solo para uso educativo y personal
- Respeta los `robots.txt` de cada sitio
- No hagas más de 1 request por segundo a cada tienda
- Para uso comercial, usa las APIs oficiales de afiliados

---

## 🇨🇱 Hecho para Chile

CachaElPrecio.cl — Cacha el mejor precio antes que nadie.
