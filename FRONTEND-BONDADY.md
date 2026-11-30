# Implementa la PWA de Bondady Pet

Implementa y verifica el frontend completo en la carpeta actual, fidelizacion-frontend, hermana de fidelizacion-backend. Usa npm. Trabaja sobre el frontend y consulta el backend como referencia de lectura. El objetivo es que el público conozca la tienda, el cliente obtenga su tarjeta y el personal pueda acreditar compras y canjear recompensas desde el celular.

## Arquitectura

Sigue la estructura de https://github.com/juniorpg-97/ecommerce-final/tree/1c1fd80817c7c3f9e5a214559ccaf18aa7b568a6. Usa React, Vite, TypeScript estricto sin any, Tailwind, React Router con layouts y rutas protegidas por rol, Axios centralizado, React Hook Form, Zod con z.infer, Zustand para sesión y Lucide. Organiza src en pages, componentes (incluido ui), services, types, schemas, lib, hooks y store. Encapsula las llamadas HTTP en servicios tipados. Configura VITE_API_URL con http://localhost:3000 en .env.example. Añade el Bearer en las llamadas autenticadas a la API.

## Contratos verificados por HTTP

La API devuelve directamente los objetos descritos aquí. Los campos request y response del informe son etiquetas de documentación. Usa IDs de tipo string, fechas ISO y valores de la sesión real.

- POST /auth/registro-cliente recibe {nombre,email,password} y responde 201 con {id,nombre,email,rol,activo,creadoEn}. Completa el login tras el registro para abrir Mi tarjeta. Si falla ese segundo paso, permite iniciar sesión con la cuenta recién creada.
- POST /auth/login recibe {email,password} y responde 200 con {token,usuario}. Usa los roles CLIENTE, PERSONAL y ADMINISTRADOR según los permisos del backend.
- GET /tarjetas/mi-tarjeta devuelve {id,usuarioId,codigo,saldo,creadoEn,usuario:{nombre},recompensasDisponibles}. Genera el QR con el valor literal de codigo, preservando mayúsculas y caracteres. Usa el id para las operaciones por tarjeta. Exporta un PNG legible con nombre, marca y QR, con margen blanco suficiente. El progreso actualizado se consulta en la PWA.
- GET /tarjetas/codigo/:codigo requiere sesión de personal autorizado. Al escanear, codifica el segmento URL y usa la tarjeta devuelta. Implementa cámara con permiso solicitado al tocar Escanear, libera la cámara al salir y permite pegar el código manualmente.
- POST /tarjetas/:id/movimientos recibe {claveOperacion,motivo}. La compra elegible acreditó un sello en la prueba. POST /recompensas/:id/canjes recibe {tarjetaId,claveOperacion}; el id de la ruta corresponde a la recompensa seleccionada. Ambas rutas responden 201 con {id,claveOperacion,tipo,tarjetaId,operadorId,recompensaId,delta,motivo,creadoEn}. recompensaId puede ser null.
- Genera una clave por intención confirmada. Conserva clave y cuerpo ante respuesta incierta o reintento de esa misma acción. Bloquea dobles envíos mientras se procesa. Tras éxito vuelve a consultar el saldo. Si recibes 409 por saldo insuficiente, actualiza tarjeta y recompensas. Gestiona 401 y 403 de forma diferenciada.
- Antes de codificar el resto de los contratos, consulta ../fidelizacion-backend/src, sus DTO y, si la API está levantada, /api/docs-json. Confirma especialmente la forma de una recompensa disponible, paginación del historial, endpoints públicos, perfiles de personal y operaciones administrativas. Usa los nombres, parámetros y envoltorios reales. No deduzcas los campos de una lista a partir de un array vacío.

## Pantallas y experiencia

1. Landing pública con catálogo informativo, promociones vigentes, llamada a obtener la tarjeta e ingreso para miembros. Usa logo, colores, imágenes y datos de contacto reales cuando estén disponibles en los recursos del proyecto. Redes conocidas: https://www.instagram.com/bondady_pet/ y https://www.tiktok.com/@bondady.pet1. Evita inventar horarios, precios o dirección. El alcance comercial es informativo.
2. Registro, login y Mi tarjeta. Muestra QR, nombre del titular, saldo, recompensas disponibles, historial paginado y descarga PNG. Contempla cuenta recién creada, lista vacía, carga y reintento.
3. Panel PERSONAL para identificar al cliente por QR, registrar compra con motivo y confirmar canje indicando recompensa y costo. Mantén separadas las acciones de escanear y modificar saldo.
4. Panel ADMINISTRADOR para gestionar productos, promociones, recompensas y personal con las acciones que exponga el backend. Usa layouts de cliente y personal, navegación accesible y controles adaptados a pantallas pequeñas.
5. Hazla instalable mediante manifest, iconos propios de 192 y 512, modo standalone, service worker y soporte de navegación SPA. Cachea recursos públicos de la aplicación. Mantén datos privados y mutaciones fuera de la caché. Cuando falte conexión, indica que se requiere conexión para actualizar el saldo o registrar operaciones. La tarjeta PNG ya descargada puede mostrarse desde el teléfono.

## Comprobaciones de entrega

Ejecuta build y lint. Verifica la versión de producción, manifest, iconos y registro del service worker. Prueba en vista móvil y escritorio. Comprueba el flujo con la API real en un entorno de prueba: registro, login, lectura del PNG con el mismo lector usado por el personal, acreditación, reintento y canje. Verifica cierre de sesión, aislamiento visual por rol, falta de conexión y denegación de cámara. Si no hay dispositivo físico o API disponible, identifica exactamente qué pudiste simular y qué queda por probar. Documenta comandos PowerShell de instalación, desarrollo, build y preview. Informa resultados reales y dependencias del backend. No publiques ni despliegues el proyecto.
