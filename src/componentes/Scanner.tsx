import { useEffect, useRef, useState } from 'react'
import jsQR from 'jsqr'

export function Scanner({onCode, onClose}: {onCode: (codigo: string) => void; onClose: () => void}) {
  const video = useRef<HTMLVideoElement>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    const player = video.current
    if (!player) return
    let active = true
    let stream: MediaStream | undefined
    let frame = 0
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d', {willReadFrequently:true})
    function read() {
      if (!active || !player) return
      if (ctx && player.readyState >= 2 && player.videoWidth) {
        const scale = Math.min(1, 640 / player.videoWidth)
        canvas.width = player.videoWidth * scale
        canvas.height = player.videoHeight * scale
        ctx.drawImage(player, 0, 0, canvas.width, canvas.height)
        const qr = jsQR(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height)
        if (qr?.data) { onCode(qr.data); return }
      }
      frame = requestAnimationFrame(read)
    }
    async function start() {
      try {
        if (!navigator.mediaDevices || !player) throw new Error('Cámara no disponible')
        const source = await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false})
        if (!active) {source.getTracks().forEach(track => track.stop()); return}
        stream = source
        player.srcObject = stream
        await player.play()
        if (active) read()
      } catch (err) {
        stream?.getTracks().forEach(track => track.stop())
        if (active) setError(err instanceof DOMException && err.name === 'NotAllowedError'
          ? 'El permiso de cámara fue denegado. Puedes pegar el código.'
          : 'No se pudo usar la cámara. Usa HTTPS o localhost, o pega el código.')
      }
    }
    void start()
    return () => {
      active = false
      cancelAnimationFrame(frame)
      stream?.getTracks().forEach(track => track.stop())
      player.srcObject = null
    }
  }, [onCode])
  return <div className="scanner">
    <button className="secondary" onClick={onClose}>Cerrar cámara</button>
    {error && <p role="alert">{error}</p>}
    <video ref={video} muted playsInline aria-label="Vista de cámara para escanear el QR" hidden={!!error}/>
  </div>
}
