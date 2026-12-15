# Bondady Pet

PWA del club de fidelización. Desde PowerShell en esta carpeta:

```powershell
Copy-Item .env.example .env
npm.cmd ci
npm.cmd run dev
npm.cmd run lint
npm.cmd run build
npm.cmd run preview
```

El origen predeterminado de la API es `http://localhost:3000`. Configura `VITE_API_URL` antes de compilar. El backend necesita PostgreSQL migrado, `JWT_SECRET` y los orígenes exactos del frontend en `CORS_ORIGINS`. Para los puertos habituales de desarrollo y preview, usa `CORS_ORIGINS=http://localhost:5173,http://localhost:4173`. El README del backend documenta las migraciones y la creación del administrador inicial. El administrador puede crear una cuenta de personal en la PWA.

Prueba la instalación y el modo sin conexión con la compilación de producción servida por preview. En un teléfono, sirve la PWA y la API por HTTPS y configura la URL de la API para que sea accesible desde el dispositivo. La cámara requiere un contexto seguro. La aplicación conserva los recursos compilados mediante el service worker y consulta el saldo cuando hay conexión. El PNG permite presentar el código desde la galería. Cuando se desconoce el resultado de una operación de caja, el reintento en la misma pestaña reutiliza el cuerpo y la clave de operación.

Utiliza una base de pruebas autorizada para validar compras y canjes. Registra un cliente, descarga la tarjeta, léela desde el panel de personal, acredita una compra, simula una interrupción durante una operación y reinténtala, y realiza un canje con una recompensa que el saldo permita. Comprueba el historial en la cuenta del cliente.

## Política de privacidad del registro

Antes de publicar el registro, configura `VITE_PRIVACY_POLICY_URL` con la URL HTTPS de la política aprobada o la ruta de un PDF o HTML en `public/` y vuelve a compilar. Si está vacía, se abre un aviso provisional que no sustituye el documento definitivo.
