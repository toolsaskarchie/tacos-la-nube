# Tacos La Nube · especificación de la app (v1.3)

> **Spec-driven development.** Este archivo es el acuerdo: qué construimos, para quién, con qué límites, qué decidimos y cómo sabemos que está listo. La app sigue al spec, no al revés. Si quieres cambiar la app, primero cambias el spec. Tu agente de IA lo lee antes de escribir código; tú lo usas para revisar lo que escribió.

## 1 · Objetivo

Que los clientes de Tacos La Nube, la taquería de Maya y Mia (sucursal Centro, en Tulum), puedan **ver el menú y pedir desde el teléfono**, para recoger o con entrega a domicilio, y que **la cocina vea y avance los pedidos** sin papelitos.

Hoy todo llega por WhatsApp. La app crece en dos pasos, con el mismo código y un solo interruptor de configuración, `ORDER_MODE`:

- **`whatsapp`** (Nivel 3): un catálogo. El cliente ve el menú, arma su pedido y lo manda por WhatsApp ya escrito. La app no guarda datos de clientes.
- **`online`** (Nivel 4, cuando WhatsApp ya no da abasto): el cliente confirma su pedido en la app, ve en qué va y la cocina lo avanza en su tablero. WhatsApp sigue como segunda puerta.

## 2 · Usuarios

| Quién | Qué necesita |
|---|---|
| Cliente | Ver el menú con precios, armar su pedido, confirmarlo y saber en qué va. Encontrar la sucursal. |
| Cocina (Maya, Mia y su equipo) | Ver los pedidos nuevos, avanzarlos con un botón y saber cuánto llevan esperando. |

## 3 · Alcance de la v1

**Sí entra:**

0. **Modo de pedidos.** `ORDER_MODE=whatsapp` muestra solo el menú y «Pide por WhatsApp»: no hay formulario de nombre ni teléfono, la API de pedidos responde `404` y la cocina dice que los pedidos llegan por WhatsApp. `ORDER_MODE=online` enciende todo lo de abajo. Cambiar de modo no cambia el código: se cambia la variable y se reinicia la app.
1. **Menú y pedido** (`/`), con `ORDER_MODE=online`. Menú por categorías (Tacos, Antojitos, Aguas frescas, Bar), con ilustración, descripción corta y precio. El cliente suma y quita platillos, ve el total, deja nombre y teléfono, elige recoger o a domicilio y confirma. Recibe un número de pedido.
2. **Pedir por WhatsApp.** Con el mismo carrito, un botón abre WhatsApp con el pedido ya escrito (platillos, total, modo, nombre).
3. **Visítanos.** Debajo del pedido: dirección (Tulum, Quintana Roo), horario, un mapa de Google Maps con la sucursal y un botón «Cómo llegar».
4. **Estado del pedido** (`/?pedido=<id>`), con `ORDER_MODE=online`. Los pasos del pedido, el actual resaltado y la hora de cada cambio. Se actualiza solo.
5. **Cocina** (`/cocina.html`), con `ORDER_MODE=online`. Tablero en tres columnas (Nuevos, En preparación, Listos y en camino). Cada pedido muestra su modo, los minutos que lleva y un botón para el siguiente paso. Se actualiza solo.
6. **Ícono de la pestaña.** El logo de Tacos La Nube, simplificado para verse a 16 px (disco rosa, nube y taco): `favicon.svg`, `favicon.ico` (16, 32 y 48 px) y `apple-touch-icon.png` (180 px) para guardar la página en el teléfono. Igual en `/` y en `/cocina.html`.

**No entra en la v1** (llega en versiones siguientes del curso):

- Pagos en línea y cuentas de cliente.
- Asignar repartidor y seguirlo en vivo en un mapa.
- Más sucursales (Mundo 3).
- Inicio de sesión para la cocina (una lección posterior).
- Fotos reales del menú en S3 (Nivel 8).

## 4 · Restricciones

- Todo en español, pensado primero para un teléfono de 360 px de ancho.
- Node.js 18 o más nuevo. **Una sola dependencia, desde el Nivel 5:** `pg`, el cliente de PostgreSQL, con su versión fija en `package-lock.json`. En el Mundo 1 (sin `DATABASE_URL`) la app no la carga.
- Cumple el [contrato de la app](./docs/contrato-app.md): puerto por `PORT` (80 en el servidor), modo por `ORDER_MODE`, `GET /health`, configuración solo por variables de entorno, logs en JSON, semilla del menú, apagado limpio.
- Ningún secreto en el código ni en el repositorio.
- Corre en un solo servidor EC2 en el Mundo 1; los datos viven en archivos JSON en `DATA_DIR`.

## 5 · Decisiones (y por qué)

| Decisión | Por qué | Lo que cuesta |
|---|---|---|
| **Monolito modular**: un solo proceso con tres módulos (menú, pedidos, clientes) que solo se hablan por funciones públicas. | Dos personas, una sucursal: un solo despliegue es lo más simple de operar. Los módulos separados permiten partirlo después (Mundo 4) sin reescribir. | Si el servidor cae, cae todo. |
| **El acceso a datos en un solo archivo** (`src/lib/store.js`). | Pasar de archivos a RDS (Nivel 5) cambia ese archivo, no la app. | Archivos JSON no aguantan dos servidores a la vez. |
| **`pg` como única dependencia** (decidido el 29 nov, para el Nivel 5). Con `DATABASE_URL`, los pedidos van a PostgreSQL en RDS; sin ella, siguen en `DATA_DIR`. | Hablar con PostgreSQL a mano (su protocolo, TLS, el pool de conexiones) es mucho código para equivocarse; `pg` es el cliente que usa casi todo Node. Cambia `store.js` y nada más, como prometía la decisión anterior. | El servidor tiene que instalarla (`npm ci --omit=dev` al arrancar), y el `store` pasa a ser asíncrono: los módulos esperan sus respuestas. |
| **El precio sale del menú del servidor**, nunca del navegador. | Nadie puede pedir tacos a $1 editando la página. | — |
| **WhatsApp como segunda puerta**, con un enlace `wa.me` y el texto ya armado. | Los clientes ya piden así; no hay que integrar nada ni guardar un número en el código. | Ese pedido no entra al tablero de cocina. |
| **Mapa de Google Maps incrustado**, sin llave de API. | Es el mapa que los clientes ya usan, y «Cómo llegar» abre su app de mapas. | Depende de Google; si el iframe no carga, queda la dirección escrita. |
| **`ORDER_MODE` en la configuración, no en el código** (`whatsapp` u `online`; si falta, `online`). | El negocio cambia de WhatsApp a pedidos en línea sin desplegar código nuevo: en AWS se cambia un parámetro y se reinicia la app. | Hay que reiniciar la app para que tome el cambio. |
| **La cocina sin inicio de sesión** en el Mundo 1. | Para aprender a protegerla después, con su propia lección. | Cualquiera con la dirección puede avanzar pedidos. |

## 6 · Reglas

- Un pedido tiene de 1 a 30 líneas; cada línea, de 1 a 20 piezas de un platillo del menú.
- Nombre obligatorio (hasta 80 caracteres) y teléfono de al menos 8 dígitos. Un mismo teléfono es el mismo cliente.
- Sucursal: solo `Centro`.
- Estados:
  - **Para recoger:** Confirmado → En preparación → Listo para recoger → Recogido.
  - **A domicilio:** Confirmado → En preparación → Recogido (por el repartidor) → En camino → Entregado.
  - Un pedido terminado no avanza más (`409`).

## 7 · Datos

| Entidad | Campos |
|---|---|
| Platillo | `id`, `name`, `price` (pesos, entero), `category`, `description` |
| Cliente | `id`, `name`, `phone`, `createdAt` |
| Pedido | `id` (8 caracteres), `customerId`, `customerName`, `lines` [`{ id, name, qty, price }`], `total`, `mode` (`recoger` o `entrega`), `branch`, `status`, `history` [`{ status, at }`], `createdAt` |

**Menú inicial (13 platillos):** tacos al pastor 75, de suadero 75, campechanos 80 · quesadilla de queso 60, gringa 90, guacamole con totopos 95, nachos con queso 120, enchiladas verdes 130 · agua de horchata 35, agua de jamaica 35 · margarita de limón 120, michelada 95, cerveza artesanal 70.

## 8 · API

| Método y ruta | Qué hace |
|---|---|
| `GET /health` | `200 { ok, uptimeSeconds }`. Lo usan Archie y el balanceador. |
| `GET /version` | La versión que corre (`APP_VERSION`). |
| `GET /api/menu` | El menú. |
| `GET /api/config` | `{ orderMode }`: `whatsapp` u `online`. La página lo lee para saber qué mostrar. |
| `POST /api/orders` | Crea un pedido: `{ customer: { name, phone }, mode, branch, items: [{ id, qty }] }` → `201` con el pedido. |
| `GET /api/orders` | Los últimos 50 pedidos, el más nuevo primero. |
| `GET /api/orders/:id` | Un pedido. |
| `POST /api/orders/:id/advance` | Lo pasa al siguiente estado. |

Con `ORDER_MODE=whatsapp`, las rutas `/api/orders…` responden `404` con un mensaje que manda a pedir por WhatsApp.

Los errores responden JSON con un mensaje en español y el código correcto (`400`, `404`, `409`); un `500` no muestra detalles internos.

## 9 · Criterios de aceptación

La v1 está lista cuando todo esto se cumple. Cada punto se puede comprobar.

- [ ] `npm test` pasa: crea un pedido, lo avanza y rechaza un pedido vacío; revisa el contrato y el modo WhatsApp.
- [ ] `GET /api/menu` devuelve los 13 platillos, también si la semilla corre dos veces.
- [ ] Un pedido para recoger y uno a domicilio recorren todos sus estados desde la cocina, y el cliente ve cada cambio sin recargar.
- [ ] Un platillo que no existe, una cantidad de 0 o un teléfono corto responden `400` con un mensaje claro.
- [ ] Con el carrito vacío, «Confirmar pedido» y «Pedir por WhatsApp» avisan en vez de enviar.
- [ ] «Pedir por WhatsApp» abre un mensaje con los platillos, el total, el modo y el nombre.
- [ ] El mapa muestra la sucursal y «Cómo llegar» abre las indicaciones.
- [ ] Con `ORDER_MODE=whatsapp`, la página muestra solo el menú y «Pide por WhatsApp», no pide nombre ni teléfono, y `POST /api/orders` responde `404`.
- [ ] Al cambiar `ORDER_MODE` a `online` y reiniciar la app, sin tocar el código, aparecen «Confirmar pedido», el estado del pedido y la cocina.
- [ ] Todo se ve bien en un teléfono de 360 px y en modo oscuro.
- [ ] La pestaña muestra el ícono de Tacos La Nube: `/favicon.svg`, `/favicon.ico` y `/apple-touch-icon.png` responden `200` con su tipo.
- [ ] Desplegada con la ruta de Archie, `GET /health` responde `200` desde internet.

## 10 · Cómo usar este spec con tu agente

> Lee `SPEC.md` y `docs/contrato-app.md`. Antes de escribir código, dime en 5 líneas cómo vas a organizar los módulos y qué variables de entorno vas a leer, y señala cualquier punto del spec que no esté claro. Después construye la app, su prueba automática y un README. Al terminar, recorre los criterios de aceptación uno por uno y dime cuáles cumpliste y cómo lo comprobaste. No pongas ningún secreto en el código.

Para un cambio: primero propón el cambio al spec (qué sección, qué línea, por qué), y solo cuando lo aceptemos, cambia el código.
