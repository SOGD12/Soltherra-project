import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useTranslation } from 'react-i18next'
import { Icono } from './Iconos.jsx'
import { Chip } from './Comunes.jsx'
import { categorias } from '../data/contenido.js'
import { obtenerTrabajos, trabajosIniciales } from '../api/trabajos.js'
import { sinMovimiento } from '../movimiento.js'

const INTERVALO = 3000

// Fotos ya pedidas: así cada una se descarga una sola vez y al cambiar de pestaña o de trabajo ya está en caché.
const precargadas = new Set()
const precargar = (fotos) =>
  fotos.reduce(
    (cadena, foto) =>
      cadena.then(
        () =>
          new Promise((listo) => {
            if (precargadas.has(foto)) return listo()
            precargadas.add(foto)
            const img = new Image()
            img.onload = img.onerror = () => listo()
            img.src = foto
          }),
      ),
    Promise.resolve(),
  )

// En una doble pantalla repartida (dos pantallas con bisagra) se ven 2 tarjetas, una en cada pantalla
const DOBLE_PANTALLA = '(horizontal-viewport-segments: 2)'
const calcVisibles = () =>
  window.matchMedia(DOBLE_PANTALLA).matches ? 2 : window.matchMedia('(min-width: 900px)').matches ? 3 : window.matchMedia('(min-width: 640px)').matches ? 2 : 1
const suscribirAncho = (aviso) => {
  const qs = [window.matchMedia('(min-width: 900px)'), window.matchMedia('(min-width: 640px)'), window.matchMedia(DOBLE_PANTALLA)]
  qs.forEach((m) => m.addEventListener('change', aviso))
  return () => qs.forEach((m) => m.removeEventListener('change', aviso))
}

// En el servidor (HTML pre-renderizado) y al hidratar vale 3; después se ajusta al ancho real.
const useVisibles = () => useSyncExternalStore(suscribirAncho, calcVisibles, () => 3)

export default function Trabajos() {
  const { t } = useTranslation('global')
  const [trabajos, setTrabajos] = useState(trabajosIniciales)
  const [categoria, setCategoria] = useState('fotovoltaico')
  const [indice, setIndice] = useState(0)
  const [pausa, setPausa] = useState(false)
  const [enVista, setEnVista] = useState(false)
  const visibles = useVisibles()
  const caja = useRef(null)
  const reducido = typeof window !== 'undefined' && sinMovimiento()

  useEffect(() => {
    let activo = true
    obtenerTrabajos().then((d) => activo && setTrabajos(d))
    return () => {
      activo = false
    }
  }, [])

  const lista = trabajos.filter((t) => t.categoria === categoria)

  // Con la página en reposo se descargan las fotos de a una: primero las de la pestaña abierta y luego las de las demás.
  useEffect(() => {
    const orden = [categoria, ...categorias.map(([c]) => c).filter((c) => c !== categoria)]
    const fotos = orden.flatMap((c) => trabajos.filter((t) => t.categoria === c).map((t) => t.foto))
    const inicio = () => precargar(fotos)
    const id = 'requestIdleCallback' in window ? requestIdleCallback(inicio, { timeout: 1500 }) : setTimeout(inicio, 400)
    return () => ('cancelIdleCallback' in window ? cancelIdleCallback(id) : clearTimeout(id))
    // Solo al montar: el orden de la cola no necesita rehacerse al cambiar de pestaña.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trabajos])
  const adelantar = (c) => precargar(trabajos.filter((t) => t.categoria === c).map((t) => t.foto))
  const maximo = Math.max(lista.length - visibles, 0)
  const posicion = Math.min(indice, maximo)
  const automatico = !reducido && !pausa && enVista && maximo > 0

  // Solo avanza sola cuando la sección está a la vista, sin el cursor ni el foco encima y con la pestaña activa.
  useEffect(() => {
    const el = caja.current
    if (!el || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(([e]) => setEnVista(e.isIntersecting), { threshold: 0.35 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!automatico) return
    const id = setTimeout(() => {
      if (!document.hidden) setIndice(posicion >= maximo ? 0 : posicion + 1)
    }, INTERVALO)
    return () => clearTimeout(id)
  }, [automatico, posicion, maximo, categoria])

  const elegir = (c) => {
    setCategoria(c)
    setIndice(0)
  }
  // Deslizar con el dedo (o el ratón): la pista sigue al puntero y al soltar pasa al trabajo vecino si se movió lo bastante.
  const toque = useRef(null)
  const [arrastre, setArrastre] = useState(0)
  const [arrastrando, setArrastrando] = useState(false)
  const empezarArrastre = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    toque.current = { x: e.clientX, ancho: e.currentTarget.clientWidth, dx: 0, activo: false }
  }
  const moverArrastre = (e) => {
    const t = toque.current
    if (!t) return
    const dx = e.clientX - t.x
    if (!t.activo && Math.abs(dx) < 8) return
    if (!t.activo) e.currentTarget.setPointerCapture?.(e.pointerId) // si el puntero sale de la ventana sigue llegando pointerup
    t.activo = true
    // Sin hueco más allá del primero y el último: el borde se resiste.
    const tope = (posicion === 0 && dx > 0) || (posicion === maximo && dx < 0)
    t.dx = tope ? dx / 4 : dx
    setArrastrando(true)
    setArrastre(t.dx)
  }
  const terminarArrastre = () => {
    const t = toque.current
    toque.current = null
    if (!t?.activo) return
    const umbral = Math.min(60, t.ancho / 5)
    if (t.dx < -umbral) setIndice(Math.min(posicion + 1, maximo))
    else if (t.dx > umbral) setIndice(Math.max(posicion - 1, 0))
    setArrastre(0)
    setArrastrando(false)
  }
  // Patrón de pestañas: flechas, Inicio y Fin cambian de pestaña y mueven el foco
  const teclasPestana = (e) => {
    const k = categorias.findIndex(([c]) => c === categoria)
    const n = categorias.length
    const nuevo = { ArrowRight: (k + 1) % n, ArrowLeft: (k - 1 + n) % n, Home: 0, End: n - 1 }[e.key]
    if (nuevo === undefined) return
    e.preventDefault()
    elegir(categorias[nuevo][0])
    document.getElementById(`tab-${categorias[nuevo][0]}`)?.focus()
  }
  const mover = (d) => setIndice(posicion + d < 0 ? maximo : posicion + d > maximo ? 0 : posicion + d)

  return (
    <section className="seccion trabajos" id="trabajos">
      <div className="contenedor">
        <div className="titulo-seccion titulo-seccion--fila">
          <div>
            <Chip>{t('works.chip')}</Chip>
            <h1 data-titulo>
              {t('works.title-before')}<em className="acento">{t('works.title-accent')}</em>
            </h1>
          </div>
          <p>{t('works.subtitle')}</p>
        </div>
        <h2 className="sr">{t('works.gallery-title')}</h2>
        <div className="trabajos__barra">
          <div className="pestanas" role="tablist" aria-label={t('works.tablist-label')}>
            {categorias.map(([clave, icono]) => (
              <button
                key={clave}
                type="button"
                role="tab"
                id={`tab-${clave}`}
                aria-selected={categoria === clave}
                tabIndex={categoria === clave ? 0 : -1}
                onKeyDown={teclasPestana}
                aria-controls="carrusel"
                className="pestanas__boton"
                onClick={() => elegir(clave)}
                onPointerEnter={() => adelantar(clave)}
                onFocus={() => adelantar(clave)}
              >
                <Icono nombre={icono} />
                <span>{t(`works.categories.${clave}`)}</span>
              </button>
            ))}
          </div>
          <div className="carrusel__flechas">
            <button type="button" onClick={() => mover(-1)} aria-label={t('works.previous')}>
              <Icono nombre="arrow_back" />
            </button>
            <button type="button" onClick={() => mover(1)} aria-label={t('works.next')}>
              <Icono nombre="arrow_forward" />
            </button>
          </div>
        </div>
        <div
          id="carrusel"
          ref={caja}
          className="carrusel"
          role="tabpanel"
          aria-labelledby={`tab-${categoria}`}
          aria-roledescription={t('works.carousel-label')}
          style={{ '--v': visibles, '--i': posicion, '--dx': `${arrastre}px` }}
          data-arrastrando={arrastrando || undefined}
          onMouseEnter={() => setPausa(true)}
          onMouseLeave={() => setPausa(false)}
          onFocus={() => setPausa(true)}
          onBlur={() => setPausa(false)}
          onTouchStart={() => setPausa(true)}
          onTouchEnd={() => setPausa(false)}
        >
          <div
            className="carrusel__ventana"
            onPointerDown={empezarArrastre}
            onPointerMove={moverArrastre}
            onPointerUp={terminarArrastre}
            onPointerCancel={terminarArrastre}
          >
            <ul key={categoria} className="carrusel__pista">
              {lista.map((w, k) => {
                const dentro = k >= posicion && k < posicion + visibles
                const cerca = k < posicion + visibles + 2
                return (
                  <li key={w.id} className="tarjeta" aria-hidden={!dentro} inert={!dentro}>
                    <img src={w.foto} alt={t(`works.items.${w.id}.alt`, { defaultValue: w.alt })} width={w.ancho} height={w.alto} loading={cerca ? 'eager' : 'lazy'} fetchPriority={dentro ? 'high' : undefined} decoding="async" />
                    <span className="tarjeta__velo" aria-hidden="true" />
                    <div className="tarjeta__texto">
                      <h3>{t(`works.items.${w.id}.title`, { defaultValue: w.titulo })}</h3>
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
          <div className="carrusel__puntos" role="group" aria-label={t('works.choose-label')}>
            {Array.from({ length: maximo + 1 }, (_, k) => (
              <button
                key={k}
                type="button"
                aria-label={t('works.go-to', { n: k + 1 })}
                aria-current={k === posicion}
                data-auto={automatico && k === posicion ? 'si' : undefined}
                onClick={() => setIndice(k)}
              />
            ))}
          </div>
        </div>
        <CatalogoTrabajos trabajos={trabajos} />
      </div>
    </section>
  )
}

// Todas las obras como texto, agrupadas por tipo de sistema: el carrusel solo pinta las de la pestaña abierta, así que
// sin esto el HTML pre-renderizado casi no tendría texto. Solo se muestra lo que ya hay: título, tipo y la descripción de la foto.
// TODO(cliente): ciudad o zona de cada obra; trabajos.json no la trae y no se inventa.
function CatalogoTrabajos({ trabajos }) {
  const { t } = useTranslation('global')
  return (
    <div className="catalogo">
      <div className="catalogo__cabeza">
        <div>
          <h2>{t('works.catalog.title')}</h2>
          <p className="catalogo__intro">{t('works.catalog.intro')}</p>
        </div>
        <div className="catalogo__zona">
          <span className="catalogo__zona-icono" aria-hidden="true">
            <Icono nombre="location_on" />
          </span>
          <p className="catalogo__zona-titulo">{t('works.catalog.coverage-title')}</p>
          <p>{t('works.catalog.coverage-text')}</p>
        </div>
      </div>
      <div className="catalogo__grupos">
        {categorias.map(([clave, icono]) => {
          const obras = trabajos.filter((w) => w.categoria === clave)
          if (!obras.length) return null
          return (
            <section key={clave} className="catalogo__grupo">
              <header>
                <span className="catalogo__icono" aria-hidden="true">
                  <Icono nombre={icono} />
                </span>
                <h3>{t(`works.categories.${clave}`)}</h3>
                <span className="catalogo__cuenta">{obras.length}</span>
              </header>
              <ul>
                {obras.map((w) => (
                  <li key={w.id}>
                    <h4>{t(`works.items.${w.id}.title`, { defaultValue: w.titulo })}</h4>
                    <p>{t(`works.items.${w.id}.alt`, { defaultValue: w.alt })}</p>
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </div>
    </div>
  )
}
