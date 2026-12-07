import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Icono } from './Iconos.jsx'
import { Chip } from './Comunes.jsx'
import { categorias } from '../data/contenido.js'
import { obtenerTrabajos, trabajosIniciales } from '../api/trabajos.js'

// Versión de 720 px de cada foto (public/img/trabajos/720/), para no descargar la grande en las rejillas.
const reducida = (foto) => foto.replace(/\/([^/]+)$/, '/720/$1')

export default function Trabajos() {
  const { t } = useTranslation('global')
  const [trabajos, setTrabajos] = useState(trabajosIniciales)
  const [actual, setActual] = useState(categorias[0][0])
  const grupos = useRef(null)
  const menu = useRef(null)
  const [fin, setFin] = useState(false)
  const barra = useRef(null)
  const [pegada, setPegada] = useState(false)

  useEffect(() => {
    let activo = true
    obtenerTrabajos().then((d) => activo && setTrabajos(d))
    return () => {
      activo = false
    }
  }, [])

  // Saber si el menú ya quedó fijo arriba: en celular empieza ancho y ahí se encoge a etiqueta flotante.
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return
    const el = barra.current
    const tope = parseFloat(getComputedStyle(el).top) || 0
    const io = new IntersectionObserver(([e]) => setPegada(e.intersectionRatio < 1 && e.boundingClientRect.top <= tope + 2), {
      threshold: [1],
      rootMargin: `-${tope + 1}px 0px 0px 0px`,
    })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // El menú marca el último grupo cuyo comienzo ya pasó una línea: en celular, cuando su título se esconde tras la
  // etiqueta (así nunca se leen los dos a la vez); en pantallas anchas a 260 px, por encima de donde aterriza un salto.
  // El observador solo avisa cuándo recalcular; su franja depende de la pantalla, así que se rehace al cambiar.
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return
    const lista = [...grupos.current.querySelectorAll('[data-categoria]')]
    let io
    const observar = () => {
      const linea = window.matchMedia('(max-width: 759px)').matches ? 120 : 260
      const marcar = () => {
        const pasados = lista.filter((g) => g.getBoundingClientRect().top <= linea)
        setActual((pasados.at(-1) ?? lista[0]).dataset.categoria)
      }
      io?.disconnect()
      io = new IntersectionObserver(marcar, { rootMargin: `0px 0px -${Math.max(window.innerHeight - linea, 0)}px 0px` })
      lista.forEach((g) => io.observe(g))
    }
    observar()
    window.addEventListener('resize', observar)
    return () => {
      window.removeEventListener('resize', observar)
      io.disconnect()
    }
  }, [])

  // Al terminarse la galería el menú se desvanece, antes de que se monte sobre lo que sigue o se meta bajo la cabecera.
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(([e]) => setFin(!e.isIntersecting && e.boundingClientRect.bottom <= 301), {
      rootMargin: '-300px 0px 0px 0px',
    })
    io.observe(grupos.current)
    return () => io.disconnect()
  }, [])

  // En celular el menú se desliza de lado: se mueve solo (sin mover la página) para dejar a la vista el grupo actual.
  useEffect(() => {
    const caja = menu.current
    const enlace = caja.querySelector('[aria-current]')
    if (enlace) caja.scrollTo({ left: enlace.offsetLeft - (caja.clientWidth - enlace.offsetWidth) / 2 })
  }, [actual])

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
        <div>
          <nav ref={barra} className={['trabajos__barra', pegada && 'trabajos__barra--pegada', fin && 'trabajos__barra--fuera'].filter(Boolean).join(' ')} aria-label={t('works.tablist-label')}>
            <div className="pestanas" ref={menu}>
              {categorias.map(([clave, icono]) => (
                <button key={clave} type="button" className="pestanas__boton" onClick={() => document.getElementById(`obras-${clave}`)?.scrollIntoView()} aria-current={actual === clave ? 'true' : undefined}>
                  <Icono nombre={icono} />
                  <span>{t(`works.categories.${clave}`)}</span>
                </button>
              ))}
            </div>
          </nav>
          {/* Todas las obras visibles, cada una una sola vez y agrupadas por tipo: así los buscadores leen todas las fotos. */}
          <div ref={grupos}>
            {categorias.map(([clave]) => (
              <section key={clave} id={`obras-${clave}`} className="grupo" data-categoria={clave} aria-labelledby={`titulo-${clave}`}>
                <h3 id={`titulo-${clave}`} className="grupo__titulo">{t(`works.categories.${clave}`)}</h3>
                <ul className="obras">
                  {trabajos
                    .filter((w) => w.categoria === clave)
                    .map((w, k) => {
                      const primera = k === 0 && clave === categorias[0][0]
                      return (
                        <li key={w.id} className="obra">
                          <img
                            src={reducida(w.foto)}
                            srcSet={`${reducida(w.foto)} ${Math.min(720, w.ancho)}w, ${w.foto} ${w.ancho}w`}
                            sizes="(min-width: 760px) 600px, 50vw"
                            alt={t(`works.items.${w.id}.alt`, { defaultValue: w.alt })}
                            width={w.ancho}
                            height={w.alto}
                            loading={primera ? 'eager' : 'lazy'}
                            fetchPriority={primera ? 'high' : undefined}
                            decoding="async"
                          />
                          <h4>{t(`works.items.${w.id}.title`, { defaultValue: w.titulo })}</h4>
                          <p>{t(`works.items.${w.id}.alt`, { defaultValue: w.alt })}</p>
                        </li>
                      )
                    })}
                </ul>
              </section>
            ))}
          </div>
        </div>
        {/* TODO(cliente): ciudad o zona de cada obra; trabajos.json no la trae y no se inventa. */}
        <div className="zona">
          <span className="zona__icono" aria-hidden="true">
            <Icono nombre="location_on" />
          </span>
          <p className="zona__titulo">{t('works.catalog.coverage-title')}</p>
          <p>{t('works.catalog.coverage-text')}</p>
        </div>
      </div>
    </section>
  )
}
