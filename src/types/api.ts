export type Rol = 'CLIENTE' | 'PERSONAL' | 'ADMINISTRADOR'
export interface Usuario { id: string; nombre: string; email: string; rol: Rol; activo: boolean; creadoEn: string }
export interface Sesion { token: string; usuario: Usuario }
export interface DatosPerfil extends Usuario {
  celular: string | null; fechaNacimiento: string | null; foto: string | null
}
export type SexoMascota = 'MACHO' | 'HEMBRA' | 'DESCONOCIDO'
export interface Mascota {
  id: string; nombre: string; raza: string; sexo: SexoMascota
  fechaNacimiento: string | null; edadMeses: number | null; edadRegistradaEn: string | null; foto: string | null
}
export interface DatosContenido { nombre: string; descripcion: string }
export interface Contenido extends DatosContenido { imagenUrl: string }
export interface Estado { id: string; activo: boolean }
export type Producto = Contenido & Estado & { precio: string }
export type Promocion = Contenido & Estado & { desde: string; hasta: string }
export type Recompensa = Contenido & Estado & { costoSellos: number }
export interface Tarjeta {
  id: string; usuarioId: string; codigo: string; saldo: number; creadoEn: string
  usuario: { nombre: string }; recompensasDisponibles: Recompensa[]
}
export interface Movimiento {
  id: string; tipo: 'COMPRA' | 'CANJE'; tarjetaId: string; operadorId: string
  recompensaId: string | null; delta: number; motivo: string; creadoEn: string
}
export interface Historial { datos: Movimiento[]; pagina: number; limite: number; total: number }
export type Operacion =
  | { tipo: 'compra'; tarjetaId: string; codigo: string; cuerpo: {claveOperacion: string; motivo: string} }
  | { tipo: 'canje'; recompensaId: string; codigo: string; cuerpo: {claveOperacion: string; tarjetaId: string} }
