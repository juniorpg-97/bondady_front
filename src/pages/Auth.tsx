import { useState } from 'react'
import { Link, Navigate, useOutletContext } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { credenciales, nombre as nombreSchema } from '../schemas/auth'
import { z } from 'zod'
import { auth, mensaje } from '../services/api'
import { useSession } from '../store/session'
import type { Rol } from '../types/api'

export const destino = (rol: Rol) => ({CLIENTE:'/club', PERSONAL:'/personal', ADMINISTRADOR:'/admin'})[rol]
const formulario = credenciales.extend({nombre: nombreSchema.optional()})
const formularioAlta = formulario.refine(value => !!value.nombre, {path:['nombre'], message:'Ingresa un nombre.'})

export function Auth({crear}: {crear: boolean}) {
  const [creada, setCreada] = useState(false)
  const [error, setError] = useState('')
  const alta = crear && !creada
  const online = useOutletContext<boolean>()
  const {sesion, entrar, expirada} = useSession()
  const {register, handleSubmit, resetField, unregister, formState:{errors, isSubmitting}} = useForm<z.infer<typeof formulario>>({
    resolver: zodResolver(alta ? formularioAlta : formulario),
  })
  if (sesion) return <Navigate replace to={destino(sesion.usuario.rol)}/>
  const submit = handleSubmit(async ({nombre, email, password}) => {
    setError('')
    try {
      if (alta && nombre) {
        await auth.registro({nombre, email, password})
        unregister('nombre')
        setCreada(true)
      }
      entrar(await auth.login({email, password}))
    } catch (err) {
      setError(mensaje(err))
      resetField('password')
    }
  })
  return <section className="box auth">
    <h1>{alta ? 'Obtén tu tarjeta' : 'Inicia sesión'}</h1>
    {alta && <p>Crea tu cuenta para llevar tu tarjeta y consultar tus sellos.</p>}
    {creada && <p role="status">Tu cuenta está creada. Ya puedes iniciar sesión.</p>}
    {!crear && expirada && <p role="status">Tu sesión venció. Vuelve a ingresar.</p>}
    <form onSubmit={submit} noValidate>
      {alta && <label>Nombre<input autoComplete="name" {...register('nombre')}/><small>{errors.nombre?.message}</small></label>}
      <label>Correo<input type="email" autoComplete="email" {...register('email')}/><small>{errors.email?.message}</small></label>
      <label>Contraseña<input type="password" autoComplete={alta ? 'new-password' : 'current-password'} {...register('password')}/><small>{errors.password?.message}</small></label>
      {error && <p role="alert">{error}</p>}
      <button disabled={isSubmitting || !online}>{isSubmitting ? 'Conectando…' : alta ? 'Crear cuenta' : 'Ingresar'}</button>
    </form>
    <p>{alta ? <Link to="/login">Ya tengo cuenta</Link> : !creada && <Link to="/registro">Crear cuenta</Link>}</p>
  </section>
}
