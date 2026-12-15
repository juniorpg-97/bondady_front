import axios from 'axios'
import { useSession } from '../store/session'
import type { AltaPersonal, Credenciales, Registro } from '../schemas/auth'
import type { DatosContenido, DatosPerfil, Estado, Historial, Mascota, Movimiento, Operacion, Producto, Promocion, Recompensa, Sesion, Tarjeta, Usuario } from '../types/api'

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:3000'
const publico = axios.create({baseURL, timeout: 12000})
const privado = axios.create({baseURL, timeout: 12000})
privado.interceptors.request.use(config => {
  const token = useSession.getState().sesion?.token
  if (token) config.headers.set('Authorization', `Bearer ${token}`)
  return config
})
privado.interceptors.response.use(response => response, (error: unknown) => {
  const token = useSession.getState().sesion?.token
  if (axios.isAxiosError(error) && error.response?.status === 401 && token &&
      error.config?.headers.get('Authorization') === `Bearer ${token}`) {
    useSession.getState().salir(true)
  }
  return Promise.reject(error)
})

export const status = (error: unknown) => axios.isAxiosError(error) ? error.response?.status : undefined
export function mensaje(error: unknown) {
  if (!navigator.onLine) return 'Se requiere conexión a Internet.'
  if (status(error) === 401) return 'Las credenciales son inválidas o la sesión venció.'
  if (status(error) === 403) return 'Tu cuenta no tiene permiso para esta acción.'
  if (status(error) === 413) return 'La foto supera el límite de 3 MB.'
  if (axios.isAxiosError<{message?: string | string[]}>(error)) {
    const detalle = error.response?.data?.message
    if (Array.isArray(detalle)) return detalle.join('. ')
    if (typeof detalle === 'string') return detalle
    if (!error.response) return 'No se pudo conectar con el servicio.'
  }
  return 'No se pudo completar la solicitud.'
}

const segmento = encodeURIComponent
export const auth = {
  registro: (body: Registro) => publico.post<Usuario>('/auth/registro-cliente', body).then(r => r.data),
  login: (body: Credenciales) => publico.post<Sesion>('/auth/login', body).then(r => r.data),
}
export const perfil = {
  consultar: () => privado.get<DatosPerfil>('/perfil').then(r => r.data),
  editar: (body: FormData) => privado.put<DatosPerfil>('/perfil', body).then(r => r.data),
  mascotas: () => privado.get<Mascota[]>('/perfil/mascotas').then(r => r.data),
  guardarMascota: (body: FormData, id?: string) => (id
    ? privado.put<Mascota>(`/perfil/mascotas/${segmento(id)}`, body)
    : privado.post<Mascota>('/perfil/mascotas', body)).then(r => r.data),
  eliminarMascota: (id: string) => privado.delete(`/perfil/mascotas/${segmento(id)}`),
}
export const catalogo = {
  productos: () => publico.get<Producto[]>('/productos/publicos').then(r => r.data),
  promociones: () => publico.get<Promocion[]>('/promociones/publicas').then(r => r.data),
}
export const tarjetas = {
  mia: () => privado.get<Tarjeta>('/tarjetas/mi-tarjeta').then(r => r.data),
  historial: (pagina: number) => privado.get<Historial>('/tarjetas/mi-tarjeta/movimientos', {params:{pagina, limite:10}}).then(r => r.data),
  buscar: (codigo: string) => privado.get<Tarjeta>(`/tarjetas/codigo/${segmento(codigo)}`).then(r => r.data),
  operar: (operacion: Operacion) => {
    const ruta = operacion.tipo === 'compra' ? `/tarjetas/${segmento(operacion.tarjetaId)}/movimientos` :
      `/recompensas/${segmento(operacion.recompensaId)}/canjes`
    return privado.post<Movimiento & {claveOperacion: string}>(ruta, operacion.cuerpo).then(r => r.data)
  },
}
function crud<T extends Estado, D>(ruta: string, preparar: (body: Partial<D>, foto?: File | null) => unknown = body => body) {
  return {
    listar: () => privado.get<T[]>(ruta).then(r => r.data),
    crear: (body: D, foto?: File | null) => privado.post<T>(ruta, preparar(body, foto)).then(r => r.data),
    editar: (id: string, body: Partial<D>, foto?: File | null) => privado.patch<T>(`${ruta}/${segmento(id)}`, preparar(body, foto)).then(r => r.data),
    estado: (id: string, activo: boolean) => privado.patch<T>(`${ruta}/${segmento(id)}/estado`, {activo}).then(r => r.data),
  }
}
function contenidoMultipart(body: Record<string, string | number>, foto?: File | null) {
  const datos = new FormData()
  for (const [campo, valor] of Object.entries(body)) datos.set(campo, String(valor))
  if (foto) datos.set('foto', foto)
  if (foto === null) datos.set('quitarImagen', 'true')
  return datos
}
export const admin = {
  productos: crud<Producto, DatosContenido & {precio: number}>('/productos', contenidoMultipart),
  promociones: crud<Promocion, DatosContenido & {desde: string; hasta: string}>('/promociones', contenidoMultipart),
  recompensas: crud<Recompensa, DatosContenido & {costoSellos: number}>('/recompensas', contenidoMultipart),
  personal: crud<Usuario, AltaPersonal>('/usuarios/personal'),
}
