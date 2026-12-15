import { useState } from 'react'
import { Link, Navigate, useOutletContext } from 'react-router-dom'
import { useForm, type UseFormRegisterReturn } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { altaCliente, credenciales, type Credenciales } from '../schemas/auth'
import type { z } from 'zod'
import { auth, mensaje, status } from '../services/api'
import { useSession } from '../store/session'
import type { Rol } from '../types/api'

export const destino = (rol: Rol) => ({CLIENTE:'/club', PERSONAL:'/personal', ADMINISTRADOR:'/admin'})[rol]
const politica = import.meta.env.VITE_PRIVACY_POLICY_URL?.trim() || '/privacidad-pendiente.html'

function Campo({titulo, campo, error, tipo = 'text', completar}: {
  titulo: string
  campo: UseFormRegisterReturn
  error?: string
  tipo?: string
  completar: string
}) {
  const idError = 'error-' + campo.name
  return <div>
    <label>{titulo}
      <input {...campo} type={tipo} autoComplete={completar} required
        aria-invalid={!!error} aria-describedby={error ? idError : undefined}/>
    </label>
    {error && <small id={idError} role="alert">{error}</small>}
  </div>
}

function CrearCuenta({iniciar}: {iniciar: (datos: Credenciales) => Promise<void>}) {
  const online = useOutletContext<boolean>()
  const [error, setError] = useState('')
  const {register, handleSubmit, setError: errorCampo, formState:{errors, isSubmitting}} =
    useForm<z.infer<typeof altaCliente>>({
      resolver: zodResolver(altaCliente),
      defaultValues: {privacidad: false},
    })

  const submit = handleSubmit(async ({nombres, apellidos, celular, email, password}) => {
    setError('')
    try {
      await auth.registro({nombre: nombres + ' ' + apellidos, celular, email, password})
    } catch (err) {
      if (status(err) === 409) errorCampo('email', {message: mensaje(err)}, {shouldFocus: true})
      else setError(mensaje(err))
      return
    }
    await iniciar({email, password})
  })

  return <form onSubmit={submit} noValidate>
    <Campo titulo="Nombres" completar="given-name" campo={register('nombres')} error={errors.nombres?.message}/>
    <Campo titulo="Apellidos" completar="family-name" campo={register('apellidos')} error={errors.apellidos?.message}/>
    <Campo titulo="Número de celular" tipo="tel" completar="tel" campo={register('celular')} error={errors.celular?.message}/>
    <Campo titulo="Correo electrónico" tipo="email" completar="email" campo={register('email')} error={errors.email?.message}/>
    <Campo titulo="Contraseña" tipo="password" completar="new-password" campo={register('password')} error={errors.password?.message}/>
    <Campo titulo="Confirmar contraseña" tipo="password" completar="new-password" campo={register('confirmar')} error={errors.confirmar?.message}/>
    <div>
      <div className="aceptacion">
        <input id="privacidad" type="checkbox" required {...register('privacidad')}
          aria-labelledby="texto-privacidad" aria-invalid={!!errors.privacidad}
          aria-describedby={errors.privacidad ? 'error-privacidad' : undefined}/>
        <span id="texto-privacidad">
          <label htmlFor="privacidad">He leído y acepto la</label>{' '}
          <a href={politica} target="_blank" rel="noopener noreferrer">
            Política de privacidad<span className="sr-only"> (se abre en otra pestaña)</span>
          </a>
        </span>
      </div>
      {errors.privacidad && <small role="alert" id="error-privacidad">{errors.privacidad.message}</small>}
    </div>
    {error && <p role="alert">{error}</p>}
    <button disabled={isSubmitting || !online}>{isSubmitting ? 'Conectando…' : 'Crear cuenta'}</button>
  </form>
}

export function Auth({crear}: {crear: boolean}) {
  const [creada, setCreada] = useState(false)
  const [error, setError] = useState('')
  const alta = crear && !creada
  const online = useOutletContext<boolean>()
  const {sesion, entrar, expirada} = useSession()
  const {register, handleSubmit, reset, formState:{errors, isSubmitting}} = useForm<Credenciales>({
    resolver: zodResolver(credenciales),
  })
  if (sesion) return <Navigate replace to={destino(sesion.usuario.rol)}/>

  async function iniciar({email, password}: Credenciales) {
    setError('')
    try {
      entrar(await auth.login({email, password}))
    } catch (err) {
      if (alta) setCreada(true)
      reset({email, password: ''})
      setError(mensaje(err))
    }
  }

  return <section className="box auth">
    <img src="/branding/logo-login-640x320.webp" width="320" height="160" alt="Bondady Pet"/>
    <h1>{alta ? 'Crear cuenta' : 'Inicia sesión'}</h1>
    {alta && <p>Crea tu cuenta para llevar tu tarjeta y consultar tus sellos.</p>}
    {creada && <p role="status">Tu cuenta está creada. Ya puedes iniciar sesión.</p>}
    {!crear && expirada && <p role="status">Tu sesión venció. Vuelve a ingresar.</p>}
    {alta ? <CrearCuenta iniciar={iniciar}/> : <form onSubmit={handleSubmit(iniciar)} noValidate>
      <Campo titulo="Correo" tipo="email" completar="email" campo={register('email')} error={errors.email?.message}/>
      <Campo titulo="Contraseña" tipo="password" completar="current-password" campo={register('password')} error={errors.password?.message}/>
      {error && <p role="alert">{error}</p>}
      <button disabled={isSubmitting || !online}>{isSubmitting ? 'Conectando…' : 'Ingresar'}</button>
    </form>}
    <p>{alta ? <Link to="/login">Ya tengo cuenta</Link> : !creada && <Link to="/registro">Crear cuenta</Link>}</p>
  </section>
}
