import { lazy, Suspense, useCallback, useRef, useState } from 'react'
import { Camera, Search } from 'lucide-react'
import { useOutletContext } from 'react-router-dom'
import { mensaje, status, tarjetas } from '../services/api'
import type { Operacion, Recompensa, Tarjeta } from '../types/api'

const Scanner = lazy(() => import('../componentes/Scanner').then(module => ({default: module.Scanner})))

type Intencion = {tipo: 'compra'; motivo: string} | {tipo: 'canje'; recompensa: Recompensa}
type Pendiente = {operacion: Operacion; resumen: string}

function guardar(key: string, pendiente?: Pendiente) {
  if (pendiente) sessionStorage.setItem(key, JSON.stringify(pendiente))
  else sessionStorage.removeItem(key)
}

export function Personal({usuarioId}: {usuarioId: string}) {
  const key = `bondady-operacion:${usuarioId}`
  const [pendiente, setPendiente] = useState<Pendiente | undefined>(() => {
    const raw = sessionStorage.getItem(key)
    return raw ? JSON.parse(raw) as Pendiente : undefined
  })
  const [codigo, setCodigo] = useState('')
  const [scan, setScan] = useState(false)
  const [tarjeta, setTarjeta] = useState<Tarjeta>()
  const [motivo, setMotivo] = useState('')
  const [intencion, setIntencion] = useState<Intencion>()
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [busy, setBusy] = useState(false)
  const lock = useRef(false)
  const offline = !useOutletContext<boolean>()

  const buscar = useCallback(async (valor: string) => {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    setScan(false)
    setError('')
    setAviso('')
    setCodigo(valor)
    setTarjeta(undefined)
    setIntencion(undefined)
    setMotivo('')
    try { setTarjeta(await tarjetas.buscar(valor)) }
    catch (err) { setError(mensaje(err)) }
    finally { lock.current = false; setBusy(false) }
  }, [])

  async function ejecutar() {
    if (lock.current || !navigator.onLine) return
    let accion = pendiente
    if (!accion && intencion && tarjeta) {
      const claveOperacion = crypto.randomUUID()
      const operacion: Operacion = intencion.tipo === 'compra'
        ? {tipo:'compra', tarjetaId:tarjeta.id, codigo:tarjeta.codigo, cuerpo:{claveOperacion, motivo:intencion.motivo}}
        : {tipo:'canje', recompensaId:intencion.recompensa.id, codigo:tarjeta.codigo, cuerpo:{claveOperacion, tarjetaId:tarjeta.id}}
      accion = {operacion, resumen: `${tarjeta.usuario.nombre} · ${resumen(intencion)}`}
    }
    if (!accion) return
    lock.current = true
    setBusy(true)
    setIntencion(undefined)
    setError('')
    setAviso('')
    try {
      guardar(key, accion)
      setPendiente(accion)
      let actualizar = false
      try {
        const movimiento = await tarjetas.operar(accion.operacion)
        setAviso(`Operación registrada (${movimiento.delta > 0 ? '+' : ''}${movimiento.delta} sellos).`)
        setMotivo('')
        actualizar = true
      } catch (err) {
        setError(mensaje(err))
        const codigoHttp = status(err)
        if (!codigoHttp || codigoHttp >= 500 || [401, 408, 429].includes(codigoHttp)) return
        actualizar = codigoHttp === 409
      }
      guardar(key)
      setPendiente(undefined)
      if (actualizar) {
        setCodigo(accion.operacion.codigo)
        setTarjeta(undefined)
        try { setTarjeta(await tarjetas.buscar(accion.operacion.codigo)) }
        catch (err) { setError(previous => [previous, mensaje(err)].filter(Boolean).join(' ')) }
      }
    } finally { lock.current = false; setBusy(false) }
  }

  return <section>
    <h1>Atención en tienda</h1>
    {aviso && <p className="notice" role="status">{aviso}</p>}
    {error && <p className="notice" role="alert">{error}</p>}
    {pendiente ? <article className="box">
      <h2>Operación pendiente de confirmar</h2><p>{pendiente.resumen}</p>
      <button onClick={() => void ejecutar()} disabled={busy || offline}>{busy ? 'Procesando…' : 'Reintentar misma operación'}</button>
    </article> : <article className="box">
      <h2>Identificar tarjeta</h2>
      {!scan && <button className="secondary" disabled={busy || offline || !!intencion} onClick={() => setScan(true)}><Camera size={19}/> Escanear</button>}
      {scan && <Suspense fallback={<p role="status">Preparando cámara…</p>}><Scanner onCode={buscar} onClose={() => setScan(false)}/></Suspense>}
      <form onSubmit={event => {event.preventDefault(); if (!offline && !intencion && codigo.trim()) void buscar(codigo.trim())}}>
        <label>Código de tarjeta<input value={codigo} onChange={event => setCodigo(event.target.value)} autoCapitalize="none" spellCheck={false}/></label>
        <button className="buscar-tarjeta" disabled={busy || offline || !!intencion || !codigo.trim()}><Search size={18}/> Buscar tarjeta</button>
      </form>
    </article>}
    {tarjeta && !pendiente && <article className="box">
      <h2>{tarjeta.usuario.nombre}</h2><p><strong className="balance">{tarjeta.saldo}</strong> sellos</p>
      {intencion ? <div className="notice">
        <h3>Confirmar operación</h3><p>{resumen(intencion)}</p>
        <div className="actions"><button onClick={() => void ejecutar()} disabled={busy || offline}>Confirmar</button>
          <button className="secondary" onClick={() => setIntencion(undefined)}>Cancelar</button></div>
      </div> : <>
        <form onSubmit={event => {event.preventDefault(); if (motivo.trim()) {setScan(false); setIntencion({tipo:'compra', motivo:motivo.trim()})}}}>
          <label>Motivo de la compra<input value={motivo} onChange={event => setMotivo(event.target.value)} maxLength={300} required/></label>
          <button className="registrar-compra" disabled={busy || offline || !motivo.trim()}>Registrar compra</button>
        </form>
        <h3>Recompensas disponibles</h3>
        {tarjeta.recompensasDisponibles.length === 0 && <p>No hay recompensas disponibles para esta tarjeta.</p>}
        <ul className="rows">{tarjeta.recompensasDisponibles.map(recompensa => <li key={recompensa.id}>
          <strong>{recompensa.nombre}</strong><span>{recompensa.costoSellos} sellos</span>
          <button className="secondary" disabled={busy || offline} onClick={() => {setScan(false); setIntencion({tipo:'canje', recompensa})}}>Canjear {recompensa.nombre}</button>
        </li>)}</ul>
      </>}
    </article>}
  </section>
}
function resumen(intencion: Intencion) {
  return intencion.tipo === 'compra' ? `Compra · ${intencion.motivo}`
    : `Canje de ${intencion.recompensa.nombre} por ${intencion.recompensa.costoSellos} sellos`
}
