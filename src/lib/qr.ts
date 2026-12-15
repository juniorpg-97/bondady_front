import QRCode from 'qrcode'

export function imagenQr(codigo: string) {
  return QRCode.toDataURL(codigo, {width: 384, margin: 4, errorCorrectionLevel:'M'})
}

export async function descargarTarjeta(nombre: string, codigo: string, saldo: number, visibles: number) {
  const qr = await QRCode.toCanvas(codigo, {scale: 12, margin: 4, errorCorrectionLevel:'M'})
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(560, qr.width + 32)
  const altoSellos = Math.ceil(visibles / 5) * 48 + 16
  const inicioQr = 216 + altoSellos
  canvas.height = inicioQr + qr.height + 32
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas no disponible')
  const theme = getComputedStyle(document.documentElement)
  const center = canvas.width / 2
  ctx.fillStyle = theme.getPropertyValue('--verde-tarjeta')
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = theme.getPropertyValue('--white')
  ctx.fillRect(0, 0, canvas.width, 96)
  const logo = new Image()
  logo.src = '/branding/logo-header-320x160.webp'
  await logo.decode()
  ctx.drawImage(logo, center - 96, 0, 192, 96)
  ctx.fillStyle = theme.getPropertyValue('--cream')
  ctx.textAlign = 'center'
  ctx.font = 'bold 28px sans-serif'
  ctx.fillText(nombre, center, 139, canvas.width - 40)
  ctx.fillStyle = theme.getPropertyValue('--miel')
  ctx.fillText(saldo + (saldo === 1 ? ' sello' : ' sellos'), center, 177)
  const verde = theme.getPropertyValue('--green')
  const miel = theme.getPropertyValue('--miel')
  ctx.fillStyle = verde
  ctx.beginPath()
  ctx.roundRect(center - 210, 196, 420, altoSellos, 16)
  ctx.fill()

  // Huellas rellenas para sellos ganados y contornos para los pendientes.
  ctx.lineWidth = 2
  for (let i = 0; i < visibles; i++) {
    const x = center + (i % 5 - 2) * 80
    const y = 228 + Math.floor(i / 5) * 48
    const ganado = i < saldo
    ctx.fillStyle = ganado ? miel : verde
    ctx.strokeStyle = miel
    ctx.setLineDash(ganado ? [] : [4, 4])
    ctx.beginPath()
    ctx.roundRect(x - 36, y - 20, 72, 40, 8)
    ctx.fill()
    ctx.stroke()

    ctx.setLineDash([])
    ctx.strokeStyle = ctx.fillStyle = ganado ? verde : miel
    ctx.beginPath()
    for (const dx of [-13, -5, 5, 13]) {
      const dy = Math.abs(dx) === 5 ? -11 : -4
      ctx.moveTo(x + dx + 3, y + dy)
      ctx.ellipse(x + dx, y + dy, 3, 4, 0, 0, Math.PI * 2)
    }
    ctx.moveTo(x - 10, y + 10)
    ctx.bezierCurveTo(x - 10, y + 4, x - 4, y - 2, x, y - 2)
    ctx.bezierCurveTo(x + 4, y - 2, x + 10, y + 4, x + 10, y + 10)
    ctx.bezierCurveTo(x + 10, y + 18, x, y + 11, x - 4, y + 14)
    ctx.quadraticCurveTo(x - 10, y + 16, x - 10, y + 10)
    if (ganado) ctx.fill()
    ctx.stroke()
  }
  ctx.drawImage(qr, Math.floor(center - qr.width / 2), inicioQr)
  const link = document.createElement('a')
  link.href = canvas.toDataURL('image/png')
  link.download = 'bondady-pet-mi-tarjeta.png'
  link.click()
}
