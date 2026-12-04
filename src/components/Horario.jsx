import { useTranslation } from 'react-i18next'

/** Horario de atención (texto en global.json "hours"; las horas para buscadores están en HORARIO, contenido.js). */
export default function Horario() {
  const { t } = useTranslation('global')
  return t('hours.lines', { returnObjects: true }).map((linea) => (
    <span key={linea} className="horario__linea">
      {linea}
    </span>
  ))
}
