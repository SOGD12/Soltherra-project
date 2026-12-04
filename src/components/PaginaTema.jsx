import { useTranslation } from 'react-i18next'
import { BotonWA, Chip, LlamadaExperto } from './Comunes.jsx'
import { BloqueGuia } from './Guia.jsx'
import fotosTema from '../data/imagenes/temas.json'

/** Página de un tema (calentadores, piscinas...): textos en landing.<clave> y fotos en data/imagenes/temas.json. */
export default function PaginaTema({ clave }) {
  const { t, i18n } = useTranslation('global')
  const base = `landing.${clave}`
  const foto = fotosTema[clave]
  return (
    <>
      <section className="seccion tema" aria-labelledby="t-tema">
        <div className="contenedor tema__rejilla">
          <div className="titulo-seccion tema__texto">
            <Chip>{t(`${base}.chip`)}</Chip>
            <h1 id="t-tema" data-titulo>
              {t(`${base}.title-before`)}
              <em className="acento">{t(`${base}.title-accent`)}</em>
            </h1>
            <p>{t(`${base}.intro`)}</p>
            <BotonWA texto={t('whatsapp.quote')} mensaje={t(`${base}.message`)} variante="boton--viva" />
          </div>
          <figure className="foto tema__foto">
            <img src={foto.foto} alt={i18n.language === 'en' ? foto.altEn : foto.alt} width={foto.ancho} height={foto.alto} fetchPriority="high" />
          </figure>
        </div>
      </section>
      <BloqueGuia guia={t(`${base}.guide`, { returnObjects: true })} id={`t-guia-${clave}`} />
      <LlamadaExperto clave={`${base}.cta`} />
    </>
  )
}
