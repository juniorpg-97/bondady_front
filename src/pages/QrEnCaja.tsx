import { useCallback, useState } from 'react'
import { Copy, QrCode } from 'lucide-react'
import { Feedback } from '../componentes/ui/Feedback'
import { useResource } from '../hooks/useResource'
import { tarjetas } from '../services/api'
import { imagenQr } from '../lib/qr'

function CopiarCodigo({codigo}: {codigo: string}) {
  const [copiado, setCopiado] = useState(false)
  const [error, setError] = useState(false)
  async function copiar() {
    setError(false)
    try {
      await navigator.clipboard.writeText(codigo)
      setCopiado(true)
      window.setTimeout(() => setCopiado(false), 1800)
    } catch {
      setError(true)
    }
  }
  return <>
    <button className="secondary copy-code" onClick={() => void copiar()}><Copy size={17}/> {copiado ? 'Código copiado' : 'Copiar código'}</button>
    {error && <p role="alert">No se pudo copiar. Código: <code>{codigo}</code></p>}
  </>
}

function Codigo({codigo}: {codigo: string}) {
  const load = useCallback(() => imagenQr(codigo), [codigo])
  const qr = useResource(load)
  return <Feedback {...qr} retry={qr.reload}>
    <img className="club-qr" src={qr.data} width={384} height={384} alt="Código QR de tu tarjeta"/>
  </Feedback>
}

export function QrEnCaja() {
  const tarjeta = useResource(tarjetas.mia)
  const dato = tarjeta.data
  return <div className="club-vistas club-vista-qr">
    <div className="club-intro"><p className="club-kicker"><QrCode size={18} aria-hidden="true"/> QR en caja</p>
      <h1>Mi código de fidelidad</h1><p>Presenta este código en caja antes de pagar para acumular sellos.</p>
    </div>
    <Feedback {...tarjeta} retry={tarjeta.reload}>{dato && <section className="box club-qr-panel">
        <h2>{dato.usuario.nombre}</h2>
        <Codigo codigo={dato.codigo}/>
        <div className="qr-actions"><CopiarCodigo codigo={dato.codigo}/></div>
      </section>}</Feedback>
  </div>
}
