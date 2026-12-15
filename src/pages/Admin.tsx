import { TriangleAlert } from 'lucide-react'
import { useRef, useState } from 'react'
import { NavLink, Navigate, useOutletContext, useParams } from 'react-router-dom'
import { admin, mensaje } from '../services/api'
import { useResource } from '../hooks/useResource'
import { CampoImagenContenido } from '../componentes/CampoImagenContenido'
import { ImagenContenido } from '../componentes/ContenidoClub'
import { Feedback } from '../componentes/ui/Feedback'
import type { DatosContenido, Estado, Producto, Promocion, Recompensa, Usuario } from '../types/api'

type Campos = Record<string, string>
type Campo = {key: string; label: string; type?: string; max?: number; min?: number; maxNumber?: number; step?: string; optionalEdit?: boolean}
type Servicio<T, D> = {listar: () => Promise<T[]>; crear: (body: D, foto?: File | null) => Promise<T>; editar: (id: string, body: Partial<D>, foto?: File | null) => Promise<T>; estado: (id: string, activo: boolean) => Promise<T>}
const nombre: Campo = {key:'nombre', label:'Nombre', max:120}
const contenido: Campo[] = [nombre, {key:'descripcion', label:'Descripción', type:'textarea', max:2000}]
const precio: Campo = {key:'precio', label:'Precio en soles', type:'number', min:0, maxNumber:99999999.99, step:'0.01'}
const fechas: Campo[] = [{key:'desde', label:'Inicio (hora local)', type:'datetime-local', step:'0.001'}, {key:'hasta', label:'Fin (hora local)', type:'datetime-local', step:'0.001'}]
const costo: Campo = {key:'costoSellos', label:'Costo en sellos', type:'number', min:1, maxNumber:2147483647}
const perfil: Campo[] = [nombre, {key:'email', label:'Correo', type:'email', max:254}, {key:'password', label:'Contraseña', type:'password', max:72, optionalEdit:true}]

function base(v: Campos): DatosContenido {
  return {nombre:v.nombre.trim(), descripcion:v.descripcion}
}
function local(iso: string) {
  const date = new Date(iso)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 23)
}
function correo(v: Campos) {
  return {nombre:v.nombre.trim(), email:v.email.trim().toLowerCase()}
}
function clave(value: string) {
  if (value.length < 10 || new TextEncoder().encode(value).length > 72) throw new Error('Usa al menos 10 caracteres y como máximo 72 bytes.')
  return value
}
function vigencia(v: Campos) {
  const desde = new Date(v.desde).toISOString()
  const hasta = new Date(v.hasta).toISOString()
  if (hasta <= desde) throw new Error('El fin debe ser posterior al inicio.')
  return {desde, hasta}
}

function Gestion<T extends Estado & {nombre:string}, D>({titulo, api, campos, inicial, crear, editar, detalle, imagen}: {
  titulo: string; api: Servicio<T, D>; campos: Campo[]; inicial: (item: T) => Campos
  crear: (v: Campos) => D; editar?: (v: Campos) => Partial<D>; detalle: (item: T) => string; imagen?: (item: T) => string
}) {
  const lista = useResource(api.listar)
  const online = useOutletContext<boolean>()
  const [form, setForm] = useState<{item?: T; values: Campos; foto?: File | null}>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const lock = useRef(false)

  async function guardar(action: () => Promise<T>) {
    if (lock.current || !navigator.onLine) return
    lock.current = true
    setBusy(true)
    setError('')
    setAviso('')
    try {
      await action()
      setForm(undefined)
      setAviso('Cambios guardados.')
      lista.reload()
    } catch (err) {
      setError(err instanceof Error && !('isAxiosError' in err) ? err.message : mensaje(err))
    } finally {lock.current = false; setBusy(false)}
  }
  const disabled = busy || !online
  return <section>
    <div className="heading"><h2>{titulo}</h2><button onClick={() => {setError(''); setForm({values:Object.fromEntries(campos.map(c => [c.key, '']))})}} disabled={disabled}>Crear</button></div>
    {error && <p className="notice" role="alert">{error}</p>}
    {aviso && <p className="notice" role="status">{aviso}</p>}
    {form && <form className="box" onSubmit={event => {
      event.preventDefault()
      void guardar(() => form.item ? api.editar(form.item.id, (editar ?? crear)(form.values), form.foto) : api.crear(crear(form.values), form.foto))
    }}>
      <h3>{form.item ? `Editar ${form.item.nombre}` : 'Nuevo registro'}</h3>
      {campos.map(campo => {
        const value = form.values[campo.key] ?? ''
        const change = (value: string) => setForm({...form, values:{...form.values, [campo.key]:value}})
        return <label key={campo.key}>{campo.label}{campo.optionalEdit && form.item ? ' (opcional)' : ''}
          {campo.type === 'textarea'
            ? <textarea value={value} maxLength={campo.max} onChange={event => change(event.target.value)}/>
            : <input type={campo.type ?? 'text'} value={value} maxLength={campo.max} min={campo.min} max={campo.maxNumber} step={campo.step}
                autoComplete={campo.type === 'password' ? 'new-password' : undefined}
                required={!(campo.optionalEdit && form.item)} onChange={event => change(event.target.value)}/>}
        </label>
      })}
      {imagen && <CampoImagenContenido key={form.item?.id ?? 'nuevo'} actual={form.item ? imagen(form.item) : undefined} foto={form.foto}
        disabled={disabled} cambiar={foto => setForm({...form, foto})}/>}
      <div className="actions"><button disabled={disabled}>Guardar</button><button type="button" className="secondary" disabled={busy} onClick={() => setForm(undefined)}>Cancelar</button></div>
    </form>}
    <Feedback {...lista} retry={lista.reload}>
      {lista.data?.length === 0 && <p>Todavía no hay registros.</p>}
      <ul className="rows admin-list">{lista.data?.map(item => <li className="box" key={item.id}>
        <strong>{item.nombre}</strong><span>{item.activo ? 'Activo' : 'Inactivo'}</span>
        <p>{detalle(item)}</p>
        {imagen && <div className="imagen-admin"><ImagenContenido url={imagen(item)}/></div>}
        <div className="actions">
          <button className="secondary" disabled={disabled} onClick={() => {setError(''); setForm({item, values:inicial(item)})}}>Editar {item.nombre}</button>
          <button className="secondary" disabled={disabled || !!form} onClick={() => void guardar(() => api.estado(item.id, !item.activo))}>{item.activo && <TriangleAlert size={18} aria-hidden="true"/>}{item.activo ? 'Desactivar' : 'Activar'} {item.nombre}</button>
        </div>
      </li>)}</ul>
    </Feedback>
  </section>
}
const grupos = {productos:'Productos', promociones:'Promociones', recompensas:'Recompensas', personal:'Personal'}
export function Admin() {
  const {grupo} = useParams()
  let panel
  switch (grupo) {
    case 'productos': panel = <Gestion key={grupo} titulo="Productos" api={admin.productos} imagen={item => item.imagenUrl} campos={[...contenido, precio]}
      inicial={(item: Producto) => ({nombre:item.nombre, descripcion:item.descripcion, precio:item.precio})}
      crear={v => ({...base(v), precio:Number(v.precio)})} detalle={item => `S/ ${item.precio}`}/>; break
    case 'promociones': panel = <Gestion key={grupo} titulo="Promociones" api={admin.promociones} imagen={item => item.imagenUrl} campos={[...contenido, ...fechas]}
      inicial={(item: Promocion) => ({nombre:item.nombre, descripcion:item.descripcion, desde:local(item.desde), hasta:local(item.hasta)})}
      crear={v => ({...base(v), ...vigencia(v)})} detalle={item => `${new Date(item.desde).toLocaleString('es-PE')} – ${new Date(item.hasta).toLocaleString('es-PE')}`}/>; break
    case 'recompensas': panel = <Gestion key={grupo} titulo="Recompensas" api={admin.recompensas} imagen={item => item.imagenUrl} campos={[...contenido, costo]}
      inicial={(item: Recompensa) => ({nombre:item.nombre, descripcion:item.descripcion, costoSellos:String(item.costoSellos)})}
      crear={v => ({...base(v), costoSellos:Number(v.costoSellos)})} detalle={item => `${item.costoSellos} sellos`}/>; break
    case 'personal': panel = <Gestion key={grupo} titulo="Personal" api={admin.personal} campos={perfil}
      inicial={(item: Usuario) => ({nombre:item.nombre, email:item.email, password:''})}
      crear={v => ({...correo(v), password:clave(v.password)})}
      editar={v => v.password ? {...correo(v), password:clave(v.password)} : correo(v)} detalle={item => item.email}/>; break
    default: return <Navigate replace to="/admin/productos"/>
  }
  return <section><h1>Administración</h1>
    <nav className="tabs" aria-label="Gestión">{Object.entries(grupos).map(([path, label]) => <NavLink key={path} to={`/admin/${path}`}>{label}</NavLink>)}</nav>
    {panel}
  </section>
}
