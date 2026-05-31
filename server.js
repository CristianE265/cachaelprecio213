/**
 * CachaElPrecio.cl — Scraper completo
 * Tiendas: Falabella, Ripley, Paris, Lider, Jumbo, Sodimac,
 *          Hites, La Polar, MercadoLibre, SMU/Unimarc
 */

const axios   = require('axios');
const cheerio = require('cheerio');

// ─── Config ──────────────────────────────────────────────────────────────────
const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept-Language': 'es-CL,es;q=0.9',
  'Accept': 'application/json, text/html, */*',
};
const TIMEOUT = 18000;

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
function calcDisc(orig, curr) {
  if (!orig || !curr || orig <= curr) return 0;
  return Math.round((1 - curr / orig) * 100);
}
function cleanPrice(s) {
  if (!s) return 0;
  return parseInt(String(s).replace(/[^\d]/g, '')) || 0;
}
function badge(disc) {
  return disc >= 40 ? 'hot' : disc >= 15 ? 'sale' : 'new';
}

// ─── VTEX helper (Ripley, Paris, Hites, La Polar comparten arquitectura VTEX) ─
async function scrapeVTEX({ baseUrl, store, storeColor, label }) {
  const products = [];
  const endpoints = [
    `${baseUrl}/api/catalog_system/pub/products/search?O=OrderByBestDiscountDESC&_from=0&_to=49`,
    `${baseUrl}/api/catalog_system/pub/products/search?O=OrderByBestDiscountDESC&_from=50&_to=99`,
  ];
  for (const url of endpoints) {
    try {
      await sleep(900 + Math.random() * 400);
      const res = await axios.get(url, {
        headers: { ...HEADERS, Referer: baseUrl + '/' },
        timeout: TIMEOUT,
      });
      for (const item of (res.data || [])) {
        try {
          const seller   = item.sellers?.[0];
          const offer    = seller?.commertialOffer;
          if (!offer) continue;
          const price    = offer.Price || 0;
          const orig     = offer.ListPrice || price;
          const disc     = calcDisc(orig, price);
          if (!item.productName || !price) continue;
          const image    = item.items?.[0]?.images?.[0]?.imageUrl || '';
          const linkSlug = item.linkText || item.productId;
          products.push({
            id:           `${store.toLowerCase()}-${item.productId}`,
            name:         item.productName,
            image,
            store,
            storeColor,
            storeUrl:     baseUrl,
            productUrl:   `${baseUrl}/${linkSlug}/p`,
            category:     label,
            price,
            originalPrice: orig,
            discount:     disc,
            rating:       parseFloat(item.productRating) || 0,
            reviews:      parseInt(item.productRatingCount) || 0,
            badge:        badge(disc),
            scrapedAt:    new Date().toISOString(),
          });
        } catch (_) {}
      }
    } catch (err) {
      console.warn(`  ⚠️  ${store}: ${err.message}`);
    }
  }
  return products;
}

// ─── FALABELLA ────────────────────────────────────────────────────────────────
async function scrapeFalabella() {
  console.log('🔍 Falabella...');
  const products = [];
  const endpoints = [
    { url: 'https://www.falabella.com/s/browse/v1/listing/cl?zone=13&categoryId=cat4074&page=1&productperpage=50&sortBy=discountPercentage%7Cdesc', label: 'Ofertas' },
    { url: 'https://www.falabella.com/s/browse/v1/listing/cl?zone=13&categoryId=cat40050&page=1&productperpage=30&sortBy=discountPercentage%7Cdesc', label: 'TV & Audio' },
    { url: 'https://www.falabella.com/s/browse/v1/listing/cl?zone=13&categoryId=cat3966&page=1&productperpage=30&sortBy=discountPercentage%7Cdesc', label: 'Computación' },
    { url: 'https://www.falabella.com/s/browse/v1/listing/cl?zone=13&categoryId=cat70002&page=1&productperpage=30&sortBy=discountPercentage%7Cdesc', label: 'Electrohogar' },
  ];
  for (const ep of endpoints) {
    try {
      await sleep(900 + Math.random() * 400);
      const res = await axios.get(ep.url, {
        headers: { ...HEADERS, Referer: 'https://www.falabella.com/falabella-cl/' },
        timeout: TIMEOUT,
      });
      const results = res.data?.data?.results || res.data?.results || [];
      for (const item of results) {
        try {
          const prices   = item.prices || [];
          const curr     = prices.find(p => p.type === 'internetPrice') || prices[0];
          const orig     = prices.find(p => p.type === 'normalPrice')   || prices[prices.length - 1];
          const price    = curr?.price || 0;
          const origP    = orig?.price || price;
          const disc     = calcDisc(origP, price);
          if (!item.displayName || !price) continue;
          const img      = item.mediaUrls?.[0] || item.thumbnailUrl || item.imageUrl || '';
          const imgUrl   = img.startsWith('http') ? img : img ? `https:${img}` : '';
          products.push({
            id:           `falabella-${item.productId || item.skuId}`,
            name:         item.displayName,
            image:        imgUrl,
            store:        'Falabella',
            storeColor:   '#8B0000',
            storeUrl:     'https://www.falabella.com',
            productUrl:   item.url ? `https://www.falabella.com${item.url}` : `https://www.falabella.com/falabella-cl/product/${item.productId}`,
            category:     ep.label,
            price,
            originalPrice: origP,
            discount:     disc,
            rating:       item.rating || 0,
            reviews:      item.ratingsCount || 0,
            badge:        badge(disc),
            scrapedAt:    new Date().toISOString(),
          });
        } catch (_) {}
      }
      console.log(`  ✅ Falabella [${ep.label}]: ${products.length}`);
    } catch (err) {
      console.warn(`  ⚠️  Falabella [${ep.label}]: ${err.message}`);
    }
  }
  return products;
}

// ─── RIPLEY ───────────────────────────────────────────────────────────────────
async function scrapeRipley() {
  console.log('🔍 Ripley...');
  return scrapeVTEX({ baseUrl: 'https://simple.ripley.cl', store: 'Ripley', storeColor: '#0033A0', label: 'General' });
}

// ─── PARIS ────────────────────────────────────────────────────────────────────
async function scrapeParis() {
  console.log('🔍 Paris...');
  return scrapeVTEX({ baseUrl: 'https://www.paris.cl', store: 'Paris', storeColor: '#003DA5', label: 'General' });
}

// ─── HITES ────────────────────────────────────────────────────────────────────
async function scrapeHites() {
  console.log('🔍 Hites...');
  return scrapeVTEX({ baseUrl: 'https://www.hites.com', store: 'Hites', storeColor: '#F59E0B', label: 'General' });
}

// ─── LA POLAR ─────────────────────────────────────────────────────────────────
async function scrapeLaPolar() {
  console.log('🔍 La Polar...');
  return scrapeVTEX({ baseUrl: 'https://www.lapolar.cl', store: 'La Polar', storeColor: '#7C3AED', label: 'General' });
}

// ─── LIDER ────────────────────────────────────────────────────────────────────
async function scrapeLider() {
  console.log('🔍 Lider...');
  const products = [];
  // Lider usa una API propia de Walmart Chile
  const endpoints = [
    'https://www.lider.cl/catalogo/category/electronics?sortBy=best-discount&page=0',
    'https://www.lider.cl/catalogo/category/electrohogar?sortBy=best-discount&page=0',
    'https://www.lider.cl/catalogo/category/deportes?sortBy=best-discount&page=0',
  ];
  const apiBase = 'https://www.lider.cl/catalogo/api/products';
  const cats = [
    { id: '1045', label: 'Electrónica' },
    { id: '1046', label: 'Electrohogar' },
    { id: '1111', label: 'Deportes' },
  ];
  for (const cat of cats) {
    try {
      await sleep(1000 + Math.random() * 500);
      const res = await axios.get(`${apiBase}?catId=${cat.id}&page=0&pageSize=50&sortBy=best-discount`, {
        headers: { ...HEADERS, Referer: 'https://www.lider.cl/' },
        timeout: TIMEOUT,
      });
      const items = res.data?.products || res.data?.data || res.data || [];
      const arr = Array.isArray(items) ? items : items.products || [];
      for (const item of arr) {
        try {
          const price = item.price?.BasePriceSales || item.price?.BasePriceReference || item.BasePriceSales || 0;
          const orig  = item.price?.BasePriceReference || item.BasePriceReference || price;
          const disc  = calcDisc(orig, price);
          const name  = item.displayName || item.name || '';
          if (!name || !price) continue;
          const img   = item.image || item.images?.[0] || '';
          const slug  = item.slug || item.productId || item.id || '';
          products.push({
            id:           `lider-${item.productId || item.id || slug}`,
            name,
            image:        img.startsWith('http') ? img : img ? `https:${img}` : '',
            store:        'Lider',
            storeColor:   '#0057A8',
            storeUrl:     'https://www.lider.cl',
            productUrl:   slug ? `https://www.lider.cl/catalogo/product/${slug}` : 'https://www.lider.cl',
            category:     cat.label,
            price,
            originalPrice: orig,
            discount:     disc,
            rating:       item.rating || 0,
            reviews:      item.ratingsCount || 0,
            badge:        badge(disc),
            scrapedAt:    new Date().toISOString(),
          });
        } catch (_) {}
      }
      console.log(`  ✅ Lider [${cat.label}]: ${products.length}`);
    } catch (err) {
      console.warn(`  ⚠️  Lider [${cat.label}]: ${err.message}`);
    }
  }
  return products;
}

// ─── JUMBO ────────────────────────────────────────────────────────────────────
async function scrapeJumbo() {
  console.log('🔍 Jumbo...');
  // Jumbo Chile usa VTEX
  return scrapeVTEX({ baseUrl: 'https://www.jumbo.cl', store: 'Jumbo', storeColor: '#E8222A', label: 'Supermercado' });
}

// ─── SODIMAC ──────────────────────────────────────────────────────────────────
async function scrapeSodimac() {
  console.log('🔍 Sodimac...');
  const products = [];
  // Sodimac tiene su propio motor de búsqueda con API JSON
  const endpoints = [
    { url: 'https://www.sodimac.cl/sodimac-cl/category/scat229580/Ofertas-Electrohogar?No=0&Nrpp=48&sortOrder=discountHighToLow', label: 'Ofertas Electrohogar' },
    { url: 'https://www.sodimac.cl/sodimac-cl/category/scat229578/Ofertas-Herramientas?No=0&Nrpp=48&sortOrder=discountHighToLow', label: 'Herramientas' },
  ];
  // API JSON de Sodimac
  const apiEndpoints = [
    { url: 'https://www.sodimac.cl/s/api/search?query=ofertas&sortBy=discounts&pageSize=50&page=1', label: 'Ofertas' },
    { url: 'https://www.sodimac.cl/s/api/search?query=electrohogar&sortBy=discounts&pageSize=50&page=1', label: 'Electrohogar' },
  ];
  for (const ep of apiEndpoints) {
    try {
      await sleep(1000 + Math.random() * 500);
      const res = await axios.get(ep.url, {
        headers: { ...HEADERS, Referer: 'https://www.sodimac.cl/' },
        timeout: TIMEOUT,
      });
      const results = res.data?.products || res.data?.results || res.data?.data?.results || [];
      for (const item of results) {
        try {
          const price = item.price || item.currentPrice || item.salePrice || 0;
          const orig  = item.originalPrice || item.listPrice || item.normalPrice || price;
          const disc  = calcDisc(orig, price);
          const name  = item.displayName || item.name || item.productName || '';
          if (!name || !price) continue;
          const img = item.image || item.imageUrl || item.thumbnailUrl || item.mediaUrl || '';
          products.push({
            id:           `sodimac-${item.productId || item.id || item.skuId}`,
            name,
            image:        img.startsWith('http') ? img : img ? `https:${img}` : '',
            store:        'Sodimac',
            storeColor:   '#E8222A',
            storeUrl:     'https://www.sodimac.cl',
            productUrl:   item.url ? `https://www.sodimac.cl${item.url}` : 'https://www.sodimac.cl',
            category:     ep.label,
            price,
            originalPrice: orig,
            discount:     disc,
            rating:       item.rating || item.stars || 0,
            reviews:      item.reviewCount || item.ratingsCount || 0,
            badge:        badge(disc),
            scrapedAt:    new Date().toISOString(),
          });
        } catch (_) {}
      }
      console.log(`  ✅ Sodimac [${ep.label}]: ${products.length}`);
    } catch (err) {
      console.warn(`  ⚠️  Sodimac [${ep.label}]: ${err.message}`);
    }
  }
  return products;
}

// ─── MERCADOLIBRE ─────────────────────────────────────────────────────────────
async function scrapeMercadoLibre() {
  console.log('🔍 MercadoLibre...');
  const products = [];
  // MercadoLibre tiene API pública oficial — la más confiable
  const searches = [
    { q: 'televisor', cat: 'TV & Audio' },
    { q: 'laptop notebook', cat: 'Computación' },
    { q: 'smartphone celular', cat: 'Telefonía' },
    { q: 'electrodomesticos', cat: 'Electrohogar' },
    { q: 'zapatillas deportivas', cat: 'Moda' },
    { q: 'consola videojuegos', cat: 'Gaming' },
  ];
  for (const s of searches) {
    try {
      await sleep(600 + Math.random() * 300);
      // API pública oficial de MercadoLibre
      const res = await axios.get(`https://api.mercadolibre.com/sites/MLC/search`, {
        params: { q: s.q, limit: 20, sort: 'price_asc', condition: 'new' },
        headers: { ...HEADERS, Accept: 'application/json' },
        timeout: TIMEOUT,
      });
      const items = res.data?.results || [];
      for (const item of items) {
        try {
          const price = item.price || 0;
          const orig  = item.original_price || price;
          const disc  = calcDisc(orig, price);
          if (!item.title || !price) continue;
          // MercadoLibre siempre tiene thumbnail
          const img = item.thumbnail?.replace('http://', 'https://').replace('-I.jpg', '-O.jpg') || '';
          products.push({
            id:           `meli-${item.id}`,
            name:         item.title,
            image:        img,
            store:        'MercadoLibre',
            storeColor:   '#FFE600',
            storeFgColor: '#333',
            storeUrl:     'https://www.mercadolibre.cl',
            productUrl:   item.permalink || `https://www.mercadolibre.cl/p/${item.id}`,
            category:     s.cat,
            price,
            originalPrice: orig,
            discount:     disc,
            rating:       item.reviews?.rating_average || 0,
            reviews:      item.reviews?.total || item.sold_quantity || 0,
            badge:        badge(disc),
            scrapedAt:    new Date().toISOString(),
          });
        } catch (_) {}
      }
      console.log(`  ✅ MercadoLibre [${s.cat}]: ${products.length}`);
    } catch (err) {
      console.warn(`  ⚠️  MercadoLibre [${s.q}]: ${err.message}`);
    }
  }
  return products;
}

// ─── SMU / UNIMARC ────────────────────────────────────────────────────────────
async function scrapeSMU() {
  console.log('🔍 SMU/Unimarc...');
  // Unimarc usa VTEX
  return scrapeVTEX({ baseUrl: 'https://www.unimarc.cl', store: 'Unimarc', storeColor: '#E8222A', label: 'Supermercado' });
}

// ─── CORONA ───────────────────────────────────────────────────────────────────
async function scrapeCorona() {
  console.log('🔍 Corona...');
  // Corona (tienda hogar) usa VTEX
  return scrapeVTEX({ baseUrl: 'https://www.corona.cl', store: 'Corona', storeColor: '#FFB100', label: 'Hogar' });
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────
async function scrapeAll() {
  console.log('\n🚀 CachaElPrecio.cl — Iniciando scraping de 10 tiendas');
  console.log('━'.repeat(55));
  const t0 = Date.now();

  const scrapers = [
    { fn: scrapeFalabella,  name: 'Falabella'     },
    { fn: scrapeRipley,     name: 'Ripley'        },
    { fn: scrapeParis,      name: 'Paris'         },
    { fn: scrapeLider,      name: 'Lider'         },
    { fn: scrapeJumbo,      name: 'Jumbo'         },
    { fn: scrapeSodimac,    name: 'Sodimac'       },
    { fn: scrapeHites,      name: 'Hites'         },
    { fn: scrapeLaPolar,    name: 'La Polar'      },
    { fn: scrapeMercadoLibre, name: 'MercadoLibre'},
    { fn: scrapeSMU,        name: 'Unimarc'       },
    { fn: scrapeCorona,     name: 'Corona'        },
  ];

  // Correr en paralelo por grupos para no saturar
  const results = await Promise.allSettled(scrapers.map(s => s.fn()));

  const all = [];
  results.forEach((r, i) => {
    const items = r.status === 'fulfilled' ? r.value : [];
    console.log(`  ${r.status === 'fulfilled' ? '✅' : '❌'} ${scrapers[i].name}: ${items.length} productos`);
    all.push(...items);
  });

  // Deduplicar
  const unique = [...new Map(all.map(p => [p.id, p])).values()];
  // Ordenar por descuento
  unique.sort((a, b) => b.discount - a.discount);

  const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
  console.log('━'.repeat(55));
  console.log(`🎉 Total: ${unique.length} productos únicos en ${elapsed}s`);
  console.log('━'.repeat(55));
  return unique;
}

module.exports = { scrapeAll, scrapeFalabella, scrapeRipley, scrapeParis, scrapeLider, scrapeJumbo, scrapeSodimac, scrapeHites, scrapeLaPolar, scrapeMercadoLibre, scrapeSMU, scrapeCorona };
