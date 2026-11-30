import { z } from 'zod'
export const nombre = z.string().trim().min(1, 'Ingresa un nombre.').max(120)
export const email = z.string().trim().toLowerCase().max(254).email('Ingresa un correo válido.')
export const password = z.string().min(10, 'Usa al menos 10 caracteres.').refine(value => new TextEncoder().encode(value).length <= 72, 'La contraseña supera 72 bytes.')
export const credenciales = z.object({email, password})
export const registro = credenciales.extend({nombre})
export type Credenciales = z.infer<typeof credenciales>
export type Registro = z.infer<typeof registro>
