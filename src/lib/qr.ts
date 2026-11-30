import QRCode from 'qrcode'

export function imagenQr(codigo: string) {
  return QRCode.toDataURL(codigo, {width: 384, margin: 4, errorCorrectionLevel:'M'})
}

export async function descargarTarjeta(nombre: string, codigo: string) {
  const qr = await QRCode.toCanvas(codigo, {scale: 12, margin: 4, errorCorrectionLevel:'M'})
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(560, qr.width + 32)
  canvas.height = qr.height + 144
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas no disponible')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = '#15453b'
  ctx.textAlign = 'center'
  ctx.font = 'bold 34px sans-serif'
  ctx.fillText('Bondady Pet', canvas.width / 2, 52)
  ctx.font = '24px sans-serif'
  ctx.fillText(nombre, canvas.width / 2, 92, canvas.width - 40)
  ctx.drawImage(qr, Math.floor((canvas.width - qr.width) / 2), 112)
  const link = document.createElement('a')
  link.href = canvas.toDataURL('image/png')
  link.download = 'bondady-pet-mi-tarjeta.png'
  link.click()
}
