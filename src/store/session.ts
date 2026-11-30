import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { Sesion } from '../types/api'
import type { DatosPerfil } from '../types/api'

type UsuarioSesion = Sesion['usuario'] & Partial<Pick<DatosPerfil, 'celular' | 'fechaNacimiento' | 'foto'>>
type SesionLocal = Omit<Sesion, 'usuario'> & {usuario: UsuarioSesion}

export const useSession = create<{
  sesion: SesionLocal | null
  expirada: boolean
  entrar: (sesion: Sesion) => void
  actualizarPerfil: (perfil: DatosPerfil, token: string) => void
  salir: (expirada?: boolean) => void
}>()(persist(set => ({
  sesion: null, expirada: false,
  entrar: sesion => set({sesion, expirada: false}),
  actualizarPerfil: (perfil, token) => set(state => {
    if (state.sesion?.token !== token || state.sesion.usuario.id !== perfil.id) return state
    return {sesion: {...state.sesion, usuario: perfil}}
  }),
  salir: (expirada = false) => set({sesion: null, expirada}),
}), {
  name: 'bondady-session',
  storage: createJSONStorage(() => sessionStorage),
  partialize: ({sesion}) => ({
    sesion: sesion && {...sesion, usuario: {...sesion.usuario, foto: undefined}},
  }),
}))
