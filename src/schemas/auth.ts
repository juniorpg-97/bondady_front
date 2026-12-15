import { z } from 'zod'
export const nombre = z.string().trim().min(1, 'Ingresa un nombre.').max(120, "El nombre completo no puede superar 120 caracteres.")
export const email = z.string().trim().toLowerCase().max(254, "Usa como máximo 254 caracteres.").email('Ingresa un correo válido.')
export const password = z.string().min(10, 'Usa al menos 10 caracteres.').refine(value => new TextEncoder().encode(value).length <= 72, 'La contraseña supera 72 bytes.')
export const credenciales = z.object({email, password})
export const celular = z.string().trim().max(40, 'Usa como máximo 40 caracteres.')
  .regex(/^\+?(?=(?:\D*\d){7})[\d ()-]+$/, 'Ingresa un número de celular válido.')
const personal = credenciales.extend({nombre})
export const registro = personal.extend({celular})

export const altaCliente = registro.omit({nombre: true}).extend({
  nombres: nombre,
  apellidos: z.string().trim().min(1, 'Ingresa tus apellidos.'),
  confirmar: z.string().min(1, 'Confirma tu contraseña.'),
  privacidad: z.boolean().refine(aceptada => aceptada, 'Debes aceptar la Política de privacidad.'),
}).superRefine((datos, ctx) => {
  const completo = nombre.safeParse(datos.nombres + ' ' + datos.apellidos)
  if (!completo.success && datos.nombres && datos.apellidos) {
    ctx.addIssue({code: 'custom', path: ['apellidos'], message: completo.error.issues[0].message})
  }
  if (datos.confirmar && datos.confirmar !== datos.password) {
    ctx.addIssue({code: 'custom', path: ['confirmar'], message: 'Las contraseñas no coinciden.'})
  }
})
export type Credenciales = z.infer<typeof credenciales>
export type AltaPersonal = z.infer<typeof personal>
export type Registro = z.infer<typeof registro>
