import { useState } from 'react'
import { PawPrint, Tag } from 'lucide-react'
import { Feedback } from './ui/Feedback'
import { useResource } from '../hooks/useResource'
import { catalogo } from '../services/api'
import type { Recompensa } from '../types/api'

const fecha = new Intl.DateTimeFormat('es-PE')

export function ImagenContenido({url, alt = ''}: {url: string; alt?: string}) {
  const [fallida, setFallida] = useState('')
  return url.trim() && url !== fallida
    ? <img src={url} alt={alt} loading="lazy" onError={() => setFallida(url)}/>
    : null
}

export function Promociones() {
  const promociones = useResource(catalogo.promociones)
  return <section id="promociones">
    <h2 className="club-titulo"><Tag size={21} aria-hidden="true"/> Promociones vigentes</h2>
    <Feedback {...promociones} retry={promociones.reload}>
      {promociones.data?.length === 0 && <p className="box">Por ahora no hay promociones vigentes.</p>}
      <div className="cards">{promociones.data?.map(item => <article className="box item" key={item.id}>
        <ImagenContenido url={item.imagenUrl}/>
        <h3>{item.nombre}</h3><p>{item.descripcion}</p><span className="club-etiqueta">Hasta el {fecha.format(new Date(item.hasta))}</span>
      </article>)}</div>
    </Feedback>
  </section>
}

export function Premio({premio, saldo}: {premio: Recompensa; saldo: number}) {
  const faltan = Math.max(0, premio.costoSellos - saldo)
  return <article className="box premio">
    <ImagenContenido url={premio.imagenUrl}/>
    <div>
      <p className="club-costo"><PawPrint size={16} aria-hidden="true"/> {premio.costoSellos} {premio.costoSellos === 1 ? 'sello' : 'sellos'}</p>
      <h3>{premio.nombre}</h3>
      {premio.descripcion && <p>{premio.descripcion}</p>}
      <span className="club-etiqueta">{!premio.activo ? 'No disponible' : faltan === 0 ? 'Disponible para canjear' : faltan === 1 ? 'Falta 1 sello' : `Faltan ${faltan} sellos`}</span>
    </div>
  </article>
}

