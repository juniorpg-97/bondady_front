import { TriangleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ImagenContenido } from './ContenidoClub'

const tipos = ['image/jpeg', 'image/png', 'image/webp']
const limite = 3 * 1024 * 1024

export function CampoImagenContenido({actual, foto, disabled, cambiar}: {
  actual?: string; foto?: File | null; disabled: boolean; cambiar: (foto: File | null) => void
}) {
  const [vista, setVista] = useState<{archivo: File; url: string}>()
  const [error, setError] = useState('')

  useEffect(() => {
    if (!foto) return
    const url = URL.createObjectURL(foto)
    setVista({archivo: foto, url})
    return () => URL.revokeObjectURL(url)
  }, [foto])

  const url = foto === undefined ? actual : foto && vista?.archivo === foto ? vista?.url : undefined
  return <div className="imagen-admin">
    {url && <ImagenContenido url={url} alt="Vista previa de la imagen"/>}
    <label>{foto || url ? 'Reemplazar imagen' : 'Subir imagen'}
      <input type="file" accept={tipos.join(',')} disabled={disabled} onChange={event => {
        const archivo = event.currentTarget.files?.[0]
        event.currentTarget.value = ''
        if (!archivo) return
        if (!tipos.includes(archivo.type) || !archivo.size || archivo.size > limite) {
          setError('Elige una foto JPEG, PNG o WebP de hasta 3 MB.')
          return
        }
        setError('')
        cambiar(archivo)
      }}/>
    </label>
    {error && <p className="notice" role="alert">{error}</p>}
    {(foto || url) && <button type="button" className="secondary" disabled={disabled} onClick={() => {
      setError('')
      cambiar(null)
    }}><TriangleAlert size={18} aria-hidden="true"/> Quitar imagen</button>}
  </div>
}
