import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { PawPrint, TriangleAlert, UserRound } from 'lucide-react'
import { CerrarSesion } from "../componentes/CerrarSesion"
import { Feedback } from '../componentes/ui/Feedback'
import { useResource } from '../hooks/useResource'
import { mensaje, perfil } from '../services/api'
import { useSession } from '../store/session'
import type { DatosPerfil, Mascota, SexoMascota } from '../types/api'

const fechaLima = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit',
})
const fechaHoy = () => fechaLima.format(new Date())
const soloFecha = (fecha?: string | null) => fecha?.slice(0, 10) ?? ''
const sexos: Record<SexoMascota, string> = {MACHO: 'Macho', HEMBRA: 'Hembra', DESCONOCIDO: 'Sin especificar'}
const formatos = ['image/jpeg', 'image/png', 'image/webp']

function mesesDesde(fecha: string) {
  const [anio, mes, dia] = fecha.split('-').map(Number)
  const [anioHoy, mesHoy, diaHoy] = fechaHoy().split('-').map(Number)
  const ultimoDia = new Date(Date.UTC(anioHoy, mesHoy, 0)).getUTCDate()
  return Math.max(0, (anioHoy - anio) * 12 + mesHoy - mes - Number(diaHoy < Math.min(dia, ultimoDia)))
}

function edad(meses: number) {
  const anios = Math.floor(meses / 12)
  if (anios > 0) return anios === 1 ? '1 año' : `${anios} años`
  return meses === 1 ? '1 mes' : `${meses} meses`
}

function edadMascota(mascota: Mascota) {
  if (mascota.fechaNacimiento) return edad(mesesDesde(soloFecha(mascota.fechaNacimiento)))
  if (mascota.edadMeses === null) return 'Sin registrar'
  const transcurridos = mascota.edadRegistradaEn ? mesesDesde(soloFecha(mascota.edadRegistradaEn)) : 0
  return `${edad(mascota.edadMeses + transcurridos)} aprox.`
}

function Foto({src, mascota = false}: {src?: string | null; mascota?: boolean}) {
  const Icono = mascota ? PawPrint : UserRound
  return <span className="perfil-foto">
    {src ? <img src={src} alt={mascota ? 'Foto de la mascota' : 'Foto de perfil'}/> : <Icono aria-hidden="true"/>}
  </span>
}

function CampoFoto({foto, mascota}: {foto?: string | null; mascota?: boolean}) {
  const [vista, setVista] = useState('')
  const [error, setError] = useState('')

  useEffect(() => () => { if (vista) URL.revokeObjectURL(vista) }, [vista])

  function elegir(evento: ChangeEvent<HTMLInputElement>) {
    const archivo = evento.target.files?.[0]
    if (archivo && (!formatos.includes(archivo.type) || archivo.size > 3 * 1024 * 1024 || !archivo.size)) {
      evento.target.value = ''
      setVista('')
      setError('Elige una foto JPEG, PNG o WebP de hasta 3 MB.')
      return
    }
    setError('')
    setVista(archivo ? URL.createObjectURL(archivo) : '')
  }

  return <div className="perfil-campo-foto">
    <Foto src={vista || foto} mascota={mascota}/>
    <label>Foto
      <input name="foto" type="file" accept={formatos.join(',')} onChange={elegir}/>
      <small>JPEG, PNG o WebP · Hasta 3 MB</small>
    </label>
    {error && <p role="alert">{error}</p>}
  </div>
}

function MisDatos({inicial}: {inicial: DatosPerfil}) {
  const [datos, setDatos] = useState(inicial)
  const [email, setEmail] = useState(inicial.email)
  const [nacimiento, setNacimiento] = useState(soloFecha(inicial.fechaNacimiento))
  const [version, setVersion] = useState(0)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')
  const [guardado, setGuardado] = useState(false)

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const token = useSession.getState().sesion?.token
    if (!token) return
    const cuerpo = new FormData(evento.currentTarget)
    setOcupado(true)
    setError('')
    setGuardado(false)
    try {
      const actual = await perfil.editar(cuerpo)
      useSession.getState().actualizarPerfil(actual, token)
      setDatos(actual)
      setEmail(actual.email)
      setNacimiento(soloFecha(actual.fechaNacimiento))
      setVersion(v => v + 1)
      setGuardado(true)
    } catch (error) {
      setError(mensaje(error))
    } finally {
      setOcupado(false)
    }
  }

  return <form key={version} onSubmit={guardar}>
    <fieldset className="perfil-formulario" disabled={ocupado}>
      <CampoFoto foto={datos.foto}/>
      <label>Nombre<input name="nombre" autoComplete="name" defaultValue={datos.nombre} maxLength={120} required/></label>
      <label>Celular<input name="celular" type="tel" autoComplete="tel" defaultValue={datos.celular ?? ''} maxLength={40}/></label>
      <label>Correo electrónico<input name="email" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} maxLength={254} required/></label>
      <label>Fecha de nacimiento (opcional)
        <input name="fechaNacimiento" type="date" min="1900-01-01" max={fechaHoy()} autoComplete="bday" value={nacimiento} onChange={e => setNacimiento(e.target.value)}/>
        {nacimiento && <small>Edad: {edad(mesesDesde(nacimiento))}</small>}
      </label>
      {email.trim().toLowerCase() !== datos.email && <label>Contraseña actual
        <input name="passwordActual" type="password" autoComplete="current-password" maxLength={72} required/>
      </label>}
      <div className="perfil-ancho"><button>{ocupado ? 'Guardando…' : 'Guardar mis datos'}</button></div>
    </fieldset>
    {guardado && <p role="status">Tus datos se guardaron.</p>}
    {error && <p role="alert">{error}</p>}
  </form>
}

function FormMascota({mascota, cerrar, actualizar}: {mascota?: Mascota; cerrar: () => void; actualizar: () => void}) {
  const [aproximada, setAproximada] = useState(mascota?.edadMeses != null)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const cuerpo = new FormData(evento.currentTarget)
    if (aproximada) cuerpo.set('fechaNacimiento', '')
    setOcupado(true)
    setError('')
    try {
      await perfil.guardarMascota(cuerpo, mascota?.id)
      actualizar()
    } catch (error) {
      setError(mensaje(error))
    } finally {
      setOcupado(false)
    }
  }

  return <form className="perfil-edicion" onSubmit={guardar}>
    <h3>{mascota ? `Editar a ${mascota.nombre}` : 'Agregar mascota'}</h3>
    <fieldset className="perfil-formulario" disabled={ocupado}>
      <CampoFoto foto={mascota?.foto} mascota/>
      <label>Nombre<input name="nombre" defaultValue={mascota?.nombre} maxLength={120} required/></label>
      <label>Raza<input name="raza" defaultValue={mascota?.raza} maxLength={120} required/></label>
      <label>Sexo<select name="sexo" defaultValue={mascota?.sexo ?? 'DESCONOCIDO'}>
        {Object.entries(sexos).map(([valor, texto]) => <option key={valor} value={valor}>{texto}</option>)}
      </select></label>
      <label>Cómo indicar la edad<select value={aproximada ? 'aproximada' : 'fecha'} onChange={e => setAproximada(e.target.value === 'aproximada')}>
        <option value="fecha">Fecha de nacimiento</option>
        <option value="aproximada">Edad aproximada</option>
      </select></label>
      {aproximada
        ? <label>Edad aproximada en meses<input name="edadMeses" type="number" min={0} max={600} step={1} defaultValue={mascota?.edadMeses ?? ''} required/></label>
        : <label>Fecha de nacimiento<input name="fechaNacimiento" type="date" min="1900-01-01" max={fechaHoy()} defaultValue={soloFecha(mascota?.fechaNacimiento)} required/></label>}
      <div className="actions perfil-ancho">
        <button>{ocupado ? 'Guardando…' : 'Guardar mascota'}</button>
        <button type="button" className="secondary" onClick={cerrar}>Cancelar</button>
      </div>
    </fieldset>
    {error && <p role="alert">{error}</p>}
  </form>
}

function MisMascotas() {
  const mascotas = useResource(perfil.mascotas)
  const [edicion, setEdicion] = useState<Mascota | 'nueva' | null>(null)
  const dialogo = useRef<HTMLDialogElement>(null)
  const [seleccion, setSeleccion] = useState<Mascota | null>(null)
  const [eliminando, setEliminando] = useState(false)
  const [error, setError] = useState('')
  const [estado, setEstado] = useState('')

  async function eliminar(mascota: Mascota) {
    setEliminando(true)
    setError('')
    setEstado('')
    try {
      await perfil.eliminarMascota(mascota.id)
      setEstado('Mascota eliminada.')
      mascotas.reload()
    } catch (error) {
      setError(mensaje(error))
    } finally {
      setEliminando(false)
    }
  }

  return <section className="box club-perfil">
    <div className="heading">
      <h2 className="club-titulo"><PawPrint size={21} aria-hidden="true"/> Mis mascotas</h2>
      {!edicion && <button className="secondary" disabled={eliminando} onClick={() => { setEstado(''); setEdicion('nueva') }}>Agregar mascota</button>}
    </div>
    {edicion && <FormMascota key={edicion === 'nueva' ? 'nueva' : edicion.id}
      mascota={edicion === 'nueva' ? undefined : edicion}
      cerrar={() => setEdicion(null)}
      actualizar={() => {
        setEdicion(null)
        setEstado('Mascota guardada.')
        mascotas.reload()
      }}/>}
    {estado && <p role="status">{estado}</p>}
    {error && <p role="alert">{error}</p>}
    <dialog ref={dialogo} aria-labelledby="confirmar-mascota" onClose={() => setSeleccion(null)}>
      <h3 id="confirmar-mascota">&iquest;Eliminar a {seleccion?.nombre} de tus mascotas?</h3>
      <div className="actions">
        <button className="secondary" onClick={() => dialogo.current?.close()}>Cancelar</button>
        <button disabled={!seleccion || eliminando} onClick={() => {
          dialogo.current?.close()
          if (seleccion) void eliminar(seleccion)
        }}><TriangleAlert size={18} aria-hidden="true"/> Eliminar mascota</button>
      </div>
    </dialog>
    <Feedback {...mascotas} retry={mascotas.reload}>
      {mascotas.data?.length === 0 && !edicion && <p>Aún no has registrado mascotas.</p>}
      <div className="perfil-mascotas">
        {mascotas.data?.map(mascota => <article key={mascota.id} className="perfil-mascota">
          <Foto src={mascota.foto} mascota/>
          <div>
            <h3>{mascota.nombre}</h3>
            <dl><dt>Raza</dt><dd>{mascota.raza}</dd><dt>Sexo</dt><dd>{sexos[mascota.sexo]}</dd><dt>Edad</dt><dd>{edadMascota(mascota)}</dd></dl>
          </div>
          <div className="actions perfil-ancho">
            <button className="secondary" disabled={eliminando || !!edicion} onClick={() => { setEstado(''); setEdicion(mascota) }}>Editar</button>
            <button disabled={eliminando || !!edicion} onClick={() => { setSeleccion(mascota); dialogo.current?.showModal() }}><TriangleAlert size={18} aria-hidden="true"/> Eliminar mascota</button>
          </div>
        </article>)}
      </div>
    </Feedback>
  </section>
}

export function Perfil() {
  const datos = useResource(perfil.consultar)
  return <div className="club-vistas">
    <div className="club-intro">
      <p className="club-kicker"><UserRound size={17} aria-hidden="true"/> Mi cuenta</p>
      <h1>Perfil</h1>
    </div>
    <section className="box club-perfil">
      <h2 className="club-titulo">Mis datos</h2>
      <Feedback {...datos} retry={datos.reload}>{datos.data && <MisDatos inicial={datos.data}/>}</Feedback>
    </section>
    <MisMascotas/>
    <CerrarSesion/>
  </div>
}
