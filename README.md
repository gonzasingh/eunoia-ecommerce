# eunoia. · Tienda online + panel de socios

E-commerce de joyas en Plata 925 con panel interno para Kiara y Matías (ventas, stock, caja).
Hecho con **React + Vite**, **Firebase** (Firestore + Authentication) y desplegado en **Vercel**.

## Qué incluye

**Tienda pública**
- Catálogo con categorías, buscador y ficha de cada joya (botón **Ver** con foto grande).
- En la ficha, **Consultar por esta joya** abre WhatsApp con el nombre y el enlace ya escritos.
- Solo se muestran las joyas con stock: lo que se vende desaparece solo. Si alguien abre el enlace de una joya agotada,
  la ve igual y puede preguntar si vuelve.
- Al compartir una joya por WhatsApp o Instagram, el enlace muestra su foto, nombre y precio.
- Aviso "¡Agregado al carrito!" al sumar una joya. El carrito se guarda en el navegador.
- Carrito: el cliente elige **Retiro en el local** (gratis) o **Uber envíos** (lo paga el cliente, se coordina por WhatsApp) y deja
  nombre y WhatsApp. La dirección se pide solo para el Uber. Paga por transferencia o con tarjeta (+15%).
- **Hacer pedido** guarda el pedido en Firestore y muestra el total, el alias con botón para copiarlo y otro para mandar el
  comprobante por WhatsApp. Esa pantalla queda guardada 7 días en el celular del cliente, por si sale a la app del banco.

**Panel de socios** (`/socios`, solo Kiara y Matías)
- **Ventas**: semáforo (disponible / vendido / venta parcial / en deuda), cobros parciales con su medio
  de pago, agrupado por semana (por ejemplo `02/11/2026 a 08/11/2026`). Los pedidos web por confirmar aparecen arriba de todo, con
  la entrega elegida, el teléfono y el botón **Escribirle**, que abre el WhatsApp del cliente.
  Tocando una venta se edita (cliente, fecha, cantidades, precios, cobros y medio de pago) o se elimina:
  si estaba confirmada, las joyas vuelven al stock.
- **Stock**: lotes (crear, renombrar, eliminar), alta de joyas con foto, venta fuera de la web, filtros por
  lote, categoría, estado y precio, y edición de cada joya (datos, foto, eliminar).
- **Caja**: cuánto debería haber en efectivo y en cuenta vs. cuánto hay, egresos por destino
  (reinversión, gastos de pareja, retiros) y cada movimiento con fecha, hora y la cuenta que lo registró.
  Tocando un movimiento se edita (monto, detalle, medio, destino, fecha) o se elimina. Los saldos se calculan
  siempre desde las ventas y los movimientos, así que al editar o eliminar la caja vuelve sola al valor correcto.
- **Banners**: el carrusel del inicio. Se agregan, eliminan, ocultan y ordenan; de cada uno se edita la foto, el color de la
  tarjeta y los textos (título, texto de apoyo y botón), con vista previa en vivo.
- **Notificaciones**: avisa cada pedido, venta, cobro, cambio de stock, movimiento de caja o banner. Cada tipo se prende y se apaga
  por separado. Con el panel abierto caen como una gota desde arriba de la pantalla.
- Se instala como app desde Chrome, con el logo de eunoia.

## Rutas

| Ruta | Qué muestra |
|---|---|
| `/` | Inicio y catálogo |
| `/category/:categoryId` | Categoría (`anillos`, `aros`, `argollas`, `collares`, `pulseras`, `charms`) |
| `/item/:id` | Ficha de una joya |
| `/cart` | Carrito, entrega, datos y forma de pago |
| `/pedido` | Pedido recibido: alias, monto y envío del comprobante |
| `/ingresar` | Login de socios |
| `/socios` | Panel, sección Ventas |
| `/socios/stock` | Panel, sección Stock |
| `/socios/caja` | Panel, sección Caja |
| `/socios/banners` | Panel, sección Banners (carrusel del inicio) |
| `/socios/notificaciones` | Panel, sección Notificaciones |

## Cómo funciona el stock

1. El cliente toca **Hacer pedido**: se crea un **pedido web "pendiente"** y ve el alias para pagar. El stock **no** se descuenta todavía.
   El pedido queda en **Ventas** aunque el cliente nunca mande el WhatsApp.
2. Cuando Kiara o Matías confirman el pedido en **Ventas** (botón *Confirmar y descontar stock*), el stock se descuenta
   y la joya deja de mostrarse si llegó a 0. Esto lo hace el panel y no el cliente, para que nadie desde afuera pueda tocar el stock.
3. Las ventas por Instagram u otros medios se cargan en **Stock > Venta fuera de la web** y descuentan al instante.
   Si una venta se cae, se elimina desde **Ventas** y las joyas vuelven al stock.
4. Los **costos** se guardan en una colección aparte (`costs`) que solo pueden leer los socios. Los clientes nunca los ven.

## Estructura

```
eunoia-ecommerce/
├── api/                   vista previa al compartir una joya y envío de notificaciones (funciones de Vercel)
├── public/sw.js           recibe las notificaciones con la app cerrada
├── public/*.webmanifest   datos para instalar la tienda y el panel como app
├── public/img/            logos, íconos y fotos de las joyas (42 con foto previa)
├── public/banners.json    banners originales: se muestran hasta que se carguen desde el panel
├── scripts/
│   ├── seed.mjs           carga el inventario y las ventas del Excel en Firestore
│   └── seed-data.json     80 productos, 3 lotes y 19 ventas del Excel
├── src/
│   ├── admin/             panel de socios (Ventas, Stock, Caja, editores) y su hoja de estilos
│   ├── components/        encabezado (navbar), carrusel, paso a paso de compra, tarjetas, aviso, pie
│   ├── context/           sesión, catálogo y carrito
│   ├── hooks/             suscripción en tiempo real a Firestore
│   ├── pages/             catálogo, ficha, carrito, pedido, login
│   ├── services/          lectura y escritura en Firestore (productos, pedidos, caja, banners)
│   ├── utils/             formato, checkout, WhatsApp, fotos
│   ├── firebase.js        conexión a Firebase
│   └── styles/            estilos de la tienda (base, vidrio, navbar, banner, pasos, tienda)
├── firestore.rules        reglas de seguridad
├── vercel.json            rutas de la app de una sola página
└── .env.example           variables de entorno
```

---

## Puesta en marcha (una sola vez)

Necesitás **Node 20.6 o más nuevo**, una cuenta de Google (Firebase), una de GitHub y una de Vercel.

### 1. Instalar las dependencias

```bash
cd eunoia-ecommerce
npm install
cp .env.example .env      # en Windows: copy .env.example .env
```

### 2. Crear el proyecto de Firebase

1. Entrá a https://console.firebase.google.com y elegí **Agregar proyecto** (por ejemplo `eunoia`). Podés desactivar Google Analytics.
2. En **Configuración del proyecto** (la rueda dentada) > **Tus apps** > ícono **</>** (web) > registrá la app con el nombre `eunoia-web`.
   No hace falta activar Firebase Hosting.
3. Firebase te muestra un bloque `firebaseConfig`. Copiá cada valor en el archivo **`.env`**:

| Variable de `.env` | Valor de `firebaseConfig` |
|---|---|
| `VITE_FIREBASE_API_KEY` | `apiKey` |
| `VITE_FIREBASE_AUTH_DOMAIN` | `authDomain` |
| `VITE_FIREBASE_PROJECT_ID` | `projectId` |
| `VITE_FIREBASE_STORAGE_BUCKET` | `storageBucket` |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | `messagingSenderId` |
| `VITE_FIREBASE_APP_ID` | `appId` |

### 3. Activar el ingreso de socios (Authentication)

1. **Compilación > Authentication > Comenzar > Método de acceso > Correo electrónico/contraseña > Habilitar > Guardar**.
2. Pestaña **Users > Agregar usuario** y creá las dos cuentas con una contraseña **fuerte y distinta para cada una**:
   - `kiara@eunoia.com`
   - `matias@eunoia.com`
3. En la tabla de usuarios, copiá el **UID** de cada uno (columna "User UID"). Lo vas a usar en el paso siguiente.

### 4. Crear la base de datos y publicar las reglas

1. **Compilación > Firestore Database > Crear base de datos**. Elegí **modo de producción** y una región cercana (`southamerica-east1`, São Paulo).
2. Abrí el archivo **`firestore.rules`** y reemplazá los dos textos de la función `isAdmin()`:
   ```
   request.auth.uid in ['PEGAR_UID_DE_KIARA', 'PEGAR_UID_DE_MATIAS']
   ```
   por los UID reales del paso anterior.
3. En Firestore, pestaña **Reglas**: pegá el contenido completo de `firestore.rules` y tocá **Publicar**.

### 5. Cargar el inventario y las ventas del Excel

```bash
npm run seed
```

Te pide el mail y la contraseña de un socio (Kiara o Matías) y carga 80 productos, 3 lotes y 19 ventas.
Podés correrlo de nuevo sin riesgo: **no pisa** lo que ya existe. Solo `npm run seed -- --force` lo pisa (y resetea el stock).

### 6. Probar en tu compu

```bash
npm run dev
```

Abrí http://localhost:5173. Probá la tienda, hacé un pedido de prueba y entrá a http://localhost:5173/ingresar con un socio.

---

## Subirlo a GitHub

1. En https://github.com/new creá un repositorio **vacío** (por ejemplo `eunoia`). No marques "Add a README".
2. En la carpeta del proyecto:

```bash
git init
git add .
git commit -m "eunoia: tienda online y panel de socios"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/eunoia.git
git push -u origin main
```

El archivo `.env` **no se sube** (está en `.gitignore`). Las variables se cargan en Vercel.
Después de `npm install` aparece `package-lock.json`: dejalo en el repositorio.

## Desplegar en Vercel

1. En https://vercel.com/new importá el repositorio de GitHub.
2. Vercel detecta **Vite** solo (build `npm run build`, salida `dist`). No cambies nada.
3. En **Environment Variables** cargá las mismas variables de tu `.env`:
   las seis `VITE_FIREBASE_*`, y también `VITE_ADMIN_EMAILS`, `VITE_WHATSAPP` y `VITE_INSTAGRAM`.
4. **Deploy**. Cada `git push` a `main` vuelve a publicar la página automáticamente.
5. Si querés usar tu propio dominio, agregalo en Vercel > Settings > Domains.

> Si cambiás una variable en Vercel, hay que volver a desplegar (Deployments > Redeploy) para que se aplique.

### Verificación final (con la página ya publicada)

- [ ] La tienda carga con los productos y las fotos.
- [ ] Sumás una joya y aparece el aviso "¡Agregado al carrito!".
- [ ] En el carrito, **Hacer pedido** marca en rojo lo que falta completar.
- [ ] Hacés un pedido de prueba: ves el alias, **Enviar comprobante** abre WhatsApp y el pedido aparece en **Ventas** por confirmar.
- [ ] Te mandás por WhatsApp el enlace de una joya y aparece con su foto y su precio.
- [ ] Entrás con Kiara y con Matías a `/ingresar` y ves Ventas, Stock y Caja.
- [ ] Confirmás el pedido de prueba: el stock baja. Después **cancelalo o eliminá la joya de prueba** si hace falta.
- [ ] En un celular, la tienda se ve bien.

---

## Cosas para revisar de los datos cargados

- **Costos**: se cargó como costo la columna *"Precio 2 / Costo ($)"* del Excel. Las primeras 24 filas no tenían costo y quedaron en $0.
  Se corrige en **Stock** (campo Costo de cada fila, o tocando la joya).
- **Medios de pago de las 18 ventas pagadas**: el Excel no los indica, así que quedan "sin asignar" y no suman a la Caja.
  En **Caja** hay un selector para asignarlos todos juntos, y en **Ventas** uno por cada venta.
- **Fecha de las ventas**: el Excel no tiene fechas. Quedaron en la semana en que corriste `npm run seed`.
- **Anillo corazón calado T13** venía sin cantidad y quedó con stock 0 (agotado).
- **Nombres**: se respetaron los del Excel. Algunos están cortados o con errores de tipeo; se corrigen tocando la joya en **Stock**.
- **Fotos**: 42 productos usan una foto del catálogo anterior (`public/img`); los 38 restantes muestran un recuadro gris
  hasta que subas la foto desde **Stock > tocá la joya > Subir foto**.

## Cambios frecuentes

| Qué querés cambiar | Dónde |
|---|---|
| Dirección del local, alias y titular | `src/utils/constants.js` (`LOCAL` y `CUENTA`) |
| Textos de retiro y Uber envíos | `src/utils/constants.js` (`ENTREGAS`) |
| Recargo de tarjeta (15%) | `src/utils/constants.js` |
| Imagen al compartir la tienda | `public/img/compartir.jpg` |
| Número de WhatsApp o Instagram | variables `VITE_WHATSAPP` y `VITE_INSTAGRAM` |
| Mails de los socios | `VITE_ADMIN_EMAILS` **y** los UID en `firestore.rules` |
| Colores y tipografías | variables CSS al principio de `src/styles/base.css` |
| Categorías de la tienda | `src/utils/constants.js` (`CATEGORIES`) |
| Carrusel del inicio (textos, fotos, colores, orden) | Panel de socios > **Banners** (ver abajo) |
| Ilustraciones del carrito vacío y del pedido enviado | `public/img/joyero-vacio.webp` y `public/img/pedido-enviado.webp` |

## Carrusel del inicio

Los banners se editan desde el panel, en **Socios > Banners** (`/socios/banners`). Se guardan en la colección `banners` de Firestore
y la tienda los lee al abrir el inicio. No hace falta volver a publicar el sitio: el cambio se ve en la próxima visita.

En cada banner se puede cambiar:

| Campo | Qué es |
|---|---|
| Título, texto de apoyo | Los textos de la tarjeta (el título es obligatorio). |
| Botón | Texto del botón (vacío = sin botón) y adónde lleva: los productos del inicio, una categoría u otra dirección (`https://…` o una página de la tienda como `/cart`). |
| Foto | Se sube desde la compu o el celular y se achica sola. Los PNG con fondo transparente conservan la transparencia. Puede llenar la mitad derecha (se recorta) o mostrarse entera. |
| Color de la tarjeta | Arena, Niebla, Grafito u **otro color** a elección. El texto y el botón pasan a claro u oscuro solos para que siempre se lean. |
| Visibilidad | "Mostrar este banner en la tienda" lo oculta sin borrarlo. Con fechas opcionales (desde / hasta) aparece y desaparece solo. |

Además se pueden **agregar** (hasta 10), **eliminar** (con confirmación) y **ordenar** con las flechas.

**Primera vez después de actualizar:**

1. Publicá las reglas nuevas: copiá el contenido de `firestore.rules` en Firebase > Firestore Database > **Reglas** y tocá **Publicar**
   (se agregó el permiso para la colección `banners`; sin esto, el panel avisa que Firestore no dejó leerla).
2. Entrá a **Socios > Banners** y tocá **Cargar los banners actuales**: copia a Firestore los banners que hoy muestra la tienda
   (los de `public/banners.json` o, si está definida, la URL de `VITE_BANNERS_URL`), así no hay que armarlos de nuevo.
3. Si usabas un proyecto externo para los banners, ya podés dejar de usarlo y borrar la variable `VITE_BANNERS_URL` de Vercel.
   Las fotos de esos banners que sean enlaces externos siguen funcionando mientras ese sitio exista; para independizarte, reemplazalas
   por una foto subida desde el panel.

Mientras no haya ningún banner cargado (o si Firestore no se puede leer), la tienda muestra los banners originales de
`public/banners.json` y, si tampoco se pudiera leer, una diapositiva de respaldo, para que el inicio nunca quede sin banner.
Por eso, si se **elimina** el último banner, vuelven a verse los originales: para ocultar el carrusel hay que **desactivar** los banners.

## Instalar como app

En Chrome aparece **Instalar** en la barra de direcciones (en Android, en el menú de los tres puntos). La tienda y el panel se instalan
por separado: desde la tienda queda **eunoia.**, y desde `/socios` queda **eunoia socios**, que abre directo en Ventas. El panel también
tiene el botón en **Socios > Notificaciones**. En iPhone: Safari > Compartir > **Agregar a inicio**.

## Notificaciones

En **Socios > Notificaciones** se prenden para ese dispositivo y se elige qué avisar. Cada socio lo hace en su celular y en su computadora.
Lo que hace uno le llega al otro; los pedidos de la página y las joyas que se agotan les llegan a los dos.

Con el panel abierto funcionan sin configurar nada. Para que lleguen **con la app cerrada** hay que cargar una clave una sola vez:

1. Firebase > **Configuración del proyecto > Cuentas de servicio > Generar nueva clave privada**. Se descarga un archivo `.json`.
2. Vercel > el proyecto > **Settings > Environment Variables**: crear `FIREBASE_SERVICE_ACCOUNT` y pegar el contenido completo del archivo.
3. **Deployments > Redeploy**. Los dispositivos que ya las tenían prendidas se conectan solos la próxima vez que se abre el panel.

Esa clave da acceso total a la base: no se comparte ni se sube al repositorio, y no lleva el prefijo `VITE_`.

- Los últimos 30 cambios quedan en `settings/avisos`. Los dispositivos, en `pushDevices`, y las claves con que se firman los avisos, en
  `pushKeys` (se crean solas). A estas dos no se puede entrar desde el navegador.
- Al cerrar sesión, ese dispositivo deja de recibir.
- En iPhone solo funcionan con la app instalada.

## Fotos subidas desde el panel

Para no obligarte a activar Firebase Storage (que hoy exige el plan Blaze con tarjeta), las fotos que subís desde el panel se
achican en el navegador y se guardan en Firestore: una miniatura para el catálogo y una foto más grande para la ficha.
La miniatura del catálogo mide 600 px de ancho y la de la ficha 1000 px, así se ven nítidas también en celulares de pantalla
densa. Cada foto pesa decenas de KB, muy por debajo del límite de 1 MB por documento.

Las fotos que se subieron antes de ese cambio quedaron con una miniatura de 360 px y en el celular se ven "serruchadas".
En **Socios > Stock** aparece la tarjeta **Nitidez de las fotos del catálogo** con el botón **Mejorar N fotos**: rehace las
miniaturas a partir de la foto grande ya guardada, sin volver a subir nada. Cuando no queda ninguna pendiente, la tarjeta
desaparece.
Las fotos de los banners son más grandes (hasta 1000 px de ancho) y se guardan dentro del propio banner; si una foto no entra en
el límite, se achica más hasta que entre.

## Cuotas gratuitas de Firebase

El plan gratuito (Spark) incluye 50.000 lecturas de documentos por día. Cada visita a la tienda lee el catálogo completo
(unas 80 lecturas), así que alcanza para unas 600 visitas por día. Si la tienda crece, pasá a Blaze (se paga solo lo que se excede)
o agregá paginación al catálogo.

## Seguridad

- Las reglas de `firestore.rules` son las que protegen los datos. Lo que se ve u oculta en pantalla es solo comodidad.
- Cualquiera puede **leer** el catálogo y los banners, y **crear** un pedido web "pendiente" (con datos validados). Nadie más puede escribir
  productos, stock, costos, cobros ni movimientos de caja.
- Los pedidos (con nombre, teléfono y dirección de los clientes), los costos y la caja solo los leen Kiara y Matías.
- Usá contraseñas fuertes y distintas, y cambialas en Authentication si alguna vez se compartió por chat.
- Cualquiera podría mandar pedidos falsos: no descuentan stock hasta que un socio los confirma, y se pueden cancelar desde Ventas.

## Problemas comunes

| Síntoma | Solución |
|---|---|
| Pantalla "Falta configurar Firebase" | Faltan variables `VITE_FIREBASE_*`. Revisá `.env` (local) o Environment Variables (Vercel) y volvé a desplegar. |
| "Firestore no te dio permiso" o `permission-denied` | Los UID en `firestore.rules` no coinciden con los de Authentication, o no publicaste las reglas. |
| `npm run seed` dice que no puede ingresar | Mail o contraseña incorrectos, o falta habilitar Correo/contraseña en Authentication. |
| `npm run seed` falla con `--env-file` | Necesitás Node 20.6 o más nuevo (`node -v`). |
| En Socios > Banners: "Firestore no te dejó leer los banners" | Falta publicar las reglas nuevas de `firestore.rules` (Firebase > Firestore > Reglas > Publicar). |
| La tienda carga pero sin productos | No corriste `npm run seed`, o las reglas no permiten leer `products`. |
| Error 404 al recargar `/cart` en Vercel | Verificá que `vercel.json` esté en la raíz del repositorio. |
| Un enlace compartido muestra la foto o el precio viejo | WhatsApp guarda la vista previa un tiempo. Agregá `?v=2` al final del enlace para que la vuelva a pedir. |
| Las notificaciones solo llegan con el panel abierto | Falta `FIREBASE_SERVICE_ACCOUNT` en Vercel, o no se volvió a desplegar después de cargarla. |
| Las notificaciones figuran bloqueadas | Tocá el ícono al lado de la dirección, permití las notificaciones y volvé a prenderlas. |
| Las fotos del catálogo no se ven | Las carpetas `public/img` deben estar en el repositorio (`git add public`). |
