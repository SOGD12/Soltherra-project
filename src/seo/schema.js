// Structured data (JSON-LD) for every page. Build-time only (build/paginas.js); never reaches the browser bundle.
import { TEL, TEL2, CORREO, INSTAGRAM, FACEBOOK, FICHA_GOOGLE, HORARIO, WA } from '../data/contenido.js'
import { HREFLANG, PAGINAS_TEMA, rutaDe } from '../routing/rutas.js'
import { GUIAS_ACTIVAS, seoDe } from './meta.js'
import es from '../languages/es/global.json' with { type: 'json' }
import en from '../languages/en/global.json' with { type: 'json' }

const TEXTOS = { es, en }

// Datos estructurados. El de la empresa (LocalBusiness + WebSite) va en todas las páginas y el de cada página
// (WebPage, migas, servicios) se suma a él. FAQPage sale de las mismas preguntas visibles en la guía (guide.<página>.faq).

const SIN_ENLACES = (texto) => texto.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')

// Soltherra está ubicada en Cali e instala en todo el país: la zona de servicio es Colombia,
// con las ciudades donde ya instaló (Cali, Popayán, Bogotá). Se usa en la empresa y en cada servicio.
const AREA_SERVIDA = [
  { '@type': 'Country', name: 'Colombia' },
  { '@type': 'City', name: 'Cali' },
  { '@type': 'City', name: 'Popayán' },
  { '@type': 'City', name: 'Bogotá' },
]
const e164 = (numero) => `+${numero.replace(/\D/g, '')}`

const EMPRESA = {
  es: {
    descripcion:
      'Diseño, instalación y mantenimiento de sistemas solares fotovoltaicos y solares térmicos para hogares, empresas e instituciones. Con sede en Cali, instalamos en todo Colombia.',
    sabe: ['Energía solar fotovoltaica', 'Energía solar térmica', 'Climatización solar de piscinas', 'Carga de vehículos eléctricos'],
    alternos: ['Soltherra S.A.S.', 'Soltherra SAS', 'Soltherra Energía Solar'],
  },
  en: {
    descripcion:
      'Design, installation and maintenance of photovoltaic and solar thermal systems for homes, businesses and institutions. Based in Cali, we install across Colombia.',
    sabe: ['Photovoltaic solar energy', 'Solar thermal energy', 'Solar pool heating', 'Electric vehicle charging'],
    alternos: ['Soltherra S.A.S.', 'Soltherra SAS', 'Soltherra Solar Energy'],
  },
}

/** Empresa y sitio web (@graph) para todas las páginas de un idioma. `base` es el dominio sin barra final. */
export function datosEmpresa(base, idioma = 'es') {
  const { descripcion, sabe, alternos } = EMPRESA[idioma]
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'HomeAndConstructionBusiness',
        '@id': `${base}/#empresa`,
        name: 'Soltherra',
        legalName: 'Soltherra S.A.S.',
        alternateName: ['Soltherra S.A.S.', 'Soltherra SAS', 'Soltherra Energía Sostenible'],
        url: `${base}/`,
        logo: { '@type': 'ImageObject', url: `${base}/icon-192.png`, width: 192, height: 192 },
        image: `${base}/og.webp`,
        description: descripcion,
        telephone: e164(TEL),
        email: CORREO,
        address: {
          '@type': 'PostalAddress',
          streetAddress: 'Calle 28 # 86-70',
          addressLocality: 'Cali',
          addressRegion: 'Valle del Cauca',
          addressCountry: 'CO',
        },
        geo: { '@type': 'GeoCoordinates', latitude: 3.37817, longitude: -76.52387 },
        hasMap: FICHA_GOOGLE,
        openingHoursSpecification: HORARIO.map(({ dias, abre, cierra }) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: dias, opens: abre, closes: cierra })),
        areaServed: AREA_SERVIDA,
        contactPoint: [
          { '@type': 'ContactPoint', telephone: e164(TEL), url: WA, contactType: 'sales', availableLanguage: ['es', 'en'] },
          { '@type': 'ContactPoint', telephone: e164(TEL2), contactType: 'customer service', availableLanguage: 'es' },
        ],
        knowsAbout: sabe,
        sameAs: [INSTAGRAM, FACEBOOK, FICHA_GOOGLE],
      },
      {
        '@type': 'WebSite',
        '@id': `${base}/#web`,
        url: `${base}/`,
        name: 'Soltherra',
        alternateName: alternos,
        inLanguage: HREFLANG[idioma],
        publisher: { '@id': `${base}/#empresa` },
      },
    ],
  }
}

// [ancla del bloque en /servicios, clave en global.json "services", tipo de servicio en cada idioma]
const SERVICIOS = [
  ['fotovoltaico', 'photovoltaic', { es: 'Sistema solar fotovoltaico', en: 'Photovoltaic solar system' }],
  ['termico', 'thermal', { es: 'Sistema solar térmico', en: 'Solar thermal system' }],
  ['piscina', 'pool', { es: 'Climatización solar de piscinas', en: 'Solar pool heating' }],
  ['carga-ev', 'ev', { es: 'Instalación de cargadores para vehículos eléctricos', en: 'Electric vehicle charger installation' }],
  ['mantenimiento', 'maintenance', { es: 'Mantenimiento de sistemas solares', en: 'Solar system maintenance' }],
  ['tramites', 'procedures', { es: 'Gestión de trámites de energía solar', en: 'Solar energy permit management' }],
]

// Texto de cada página en las migas: el del menú, o el del pie para las legales.
const CLAVE_MIGA = {
  inicio: 'menu.home',
  servicios: 'menu.services',
  'como-funciona': 'menu.how-it-works',
  trabajos: 'menu.works',
  contacto: 'menu.contact',
  about: 'footer.about',
  privacidad: 'footer.privacy',
  terminos: 'footer.terms',
  ...Object.fromEntries(PAGINAS_TEMA.map((p) => [p, `landing.${p}.menu`])),
}
const texto = (idioma, clave) => clave.split('.').reduce((o, k) => o[k], TEXTOS[idioma])

/** Lista de objetos JSON-LD propios de la página (sin la empresa, ver datosEmpresa). `base` es el dominio sin barra final. */
export function datosEstructurados(pagina, base, idioma = 'es', modificado) {
  const textos = TEXTOS[idioma]
  const datos = []
  const empresa = { '@id': `${base}/#empresa` }
  const urlPagina = `${base}${rutaDe(pagina, idioma)}`
  const { titulo, descripcion } = seoDe(pagina, idioma)
  const web = {
    '@context': 'https://schema.org',
    '@type': { contacto: 'ContactPage', about: 'AboutPage' }[pagina] ?? 'WebPage',
    '@id': `${urlPagina}#pagina`,
    url: urlPagina,
    name: titulo,
    description: descripcion,
    inLanguage: HREFLANG[idioma],
    isPartOf: { '@id': `${base}/#web` },
    about: empresa,
  }
  // Fecha de la última modificación (AAAA-MM-DD), la misma del sitemap; sin ella no se escribe.
  if (modificado) web.dateModified = modificado
  if (pagina !== 'inicio') web.breadcrumb = { '@id': `${urlPagina}#migas` }
  datos.push(web)

  if (pagina !== 'inicio') {
    datos.push({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      '@id': `${urlPagina}#migas`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: texto(idioma, CLAVE_MIGA.inicio), item: `${base}${rutaDe('inicio', idioma)}` },
        { '@type': 'ListItem', position: 2, name: texto(idioma, CLAVE_MIGA[pagina]), item: urlPagina },
      ],
    })
  }

  // Los nombres y descripciones salen de los mismos textos que se ven en /servicios, para que no se desfasen.
  if (pagina === 'servicios') {
    datos.push({
      '@context': 'https://schema.org',
      '@graph': SERVICIOS.map(([id, clave, serviceType]) => ({
        '@type': 'Service',
        '@id': `${urlPagina}#${id}`,
        name: textos.services[clave].title,
        description: textos.services[clave].text,
        serviceType: serviceType[idioma],
        provider: empresa,
        areaServed: AREA_SERVIDA,
        url: urlPagina,
      })),
    })
  }

  const esTema = PAGINAS_TEMA.includes(pagina)
  if (esTema) {
    datos.push({
      '@context': 'https://schema.org',
      '@type': 'Service',
      '@id': `${urlPagina}#servicio`,
      name: textos.landing[pagina].menu,
      description: descripcion,
      provider: empresa,
      areaServed: AREA_SERVIDA,
      url: urlPagina,
    })
  }

  const faq = esTema ? textos.landing[pagina].faq : GUIAS_ACTIVAS.includes(pagina) ? textos.guide?.[pagina]?.faq : null
  if (faq?.length) {
    datos.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faq.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: SIN_ENLACES(a) } })),
    })
  }
  return datos
}
