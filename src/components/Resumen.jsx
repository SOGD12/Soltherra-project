import { useTranslation } from 'react-i18next'
import { Icono } from './Iconos.jsx'
import { Chip } from './Comunes.jsx'
import useEnlace from '../hooks/useEnlace.js'
import { sectionLink } from '../routing/rutas.js'

// Resumen de Inicio para quien llega sin pasar por Servicios: un bloque por servicio (enlaza a su ancla en /servicios)
// y los cinco pasos del proceso (enlaza a /como-funciona). Los textos salen de home.overview y home.process.
const SERVICIOS = [
  ['photovoltaic', '/servicios#fotovoltaico', 'solar_power'],
  ['thermal', '/servicios#termico', 'thermostat'],
  ['maintenance', '/servicios#mantenimiento', 'build'],
  ['procedures', '/servicios#tramites', 'receipt_long'],
  ['ev', '/servicios#carga-ev', 'ev_station'],
]

export default function Resumen() {
  const { t } = useTranslation('global')
  const enlace = useEnlace()
  const pasos = t('home.process.steps', { returnObjects: true })
  return (
    <>
      <section className="seccion resumen" id="resumen" aria-labelledby="t-resumen">
        <div className="contenedor">
          <div className="titulo-seccion">
            <Chip>{t('home.overview.chip')}</Chip>
            <h2 id="t-resumen" data-titulo>
              {t('home.overview.title-before')}<em className="acento">{t('home.overview.title-accent')}</em>{t('home.overview.title-after')}
            </h2>
            <p>{t('home.overview.intro')}</p>
          </div>
          <ul className="resumen__lista">
            {SERVICIOS.map(([clave, href, icono]) => (
              <li key={clave} className="resumen__tarjeta">
                <span className="resumen__icono" aria-hidden="true">
                  <Icono nombre={icono} />
                </span>
                <h3>{t(`home.overview.items.${clave}.title`)}</h3>
                <p>{t(`home.overview.items.${clave}.text`)}</p>
                <a className="enlace" {...sectionLink(enlace(href))}>
                  <span>{t(`home.overview.items.${clave}.link`)}</span>
                  <Icono nombre="arrow_outward" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="seccion resumen resumen--proceso" id="resumen-proceso" aria-labelledby="t-resumen-proceso">
        <div className="contenedor">
          <div className="titulo-seccion">
            <Chip>{t('home.process.chip')}</Chip>
            <h2 id="t-resumen-proceso" data-titulo>
              {t('home.process.title-before')}<em className="acento">{t('home.process.title-accent')}</em>{t('home.process.title-after')}
            </h2>
            <p>{t('home.process.intro')}</p>
          </div>
          <ol className="resumen__pasos">
            {Array.isArray(pasos) &&
              pasos.map((p, i) => (
                <li key={p.title} className="resumen__paso">
                  <span className="resumen__num" aria-hidden="true">{i + 1}</span>
                  <h3>{p.title}</h3>
                  <p>{p.text}</p>
                </li>
              ))}
          </ol>
          <a className="enlace" href={enlace('/como-funciona')}>
            <span>{t('home.process.link')}</span>
            <Icono nombre="arrow_outward" />
          </a>
        </div>
      </section>
    </>
  )
}
