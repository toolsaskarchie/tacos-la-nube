# Contrato de la app · Nube, pieza por pieza

Cualquier app que despliegues en el curso (la de referencia de la taquería o la que construyas tú con tu agente) tiene que cumplir este contrato. La prueba de humo de la ruta de Archie lo revisa **antes** de desplegar: si pasa, todos los niveles siguientes (RDS, balanceador, Auto Scaling, pruebas de carga, chaos) funcionan con tu app.

Cada punto dice qué se pide, por qué, y cómo lo revisa la prueba de humo.

## 1 · Arranca con un comando y escucha en `PORT`

- `npm start` (o el comando que declares) levanta la app. Escucha en el puerto de la variable `PORT`; si no existe, en el 8080.
- **Por qué:** el balanceador (Nivel 6) y los contenedores (Nivel 18) eligen el puerto, no tu código.
- **Prueba:** arranca con `PORT=9091` y llama a `GET http://localhost:9091/health`.

## 2 · `GET /health`

- Responde `200` con JSON `{ "ok": true }` en menos de 1 segundo, sin escribir nada.
- Si una dependencia que necesita para atender (la base de datos, desde el Mundo 2) no responde, contesta `503` con `{ "ok": false, "reason": "..." }`.
- **Por qué:** el balanceador saca de servicio a la instancia que no está sana. Un `/health` que siempre dice 200 esconde fallas (lo practicas en el Mundo 5).
- **Prueba:** `200` con la app sana; `503` con la base de datos apagada (desde el Nivel 5).

## 3 · Configuración y secretos, solo por variables de entorno

- Nada de contraseñas, llaves ni direcciones de base de datos en el código ni en el repositorio.
- Variables que la app entiende:

| Variable | Desde | Para qué |
|---|---|---|
| `PORT` | Nivel 3 | Puerto donde escucha |
| `ORDER_MODE` | Nivel 3 | `whatsapp` (catálogo con «Pide por WhatsApp») u `online` (pedidos en línea, Nivel 4). Si falta, `online`. En AWS viene de Parameter Store |
| `DATA_DIR` | Nivel 3 | Carpeta de datos mientras hay un solo servidor (Niveles 3 y 4) |
| `DATABASE_URL` | Nivel 5 | Conexión a RDS (la entrega Secrets Manager, no tú) |
| `APP_VERSION` | Nivel 3 | La versión que reporta `/version` |

- **Por qué:** el mismo artefacto corre en tu laptop, en desarrollo y en producción; solo cambia el entorno. Y un secreto en Git es un secreto público.
- **Prueba:** busca patrones de secretos en el repositorio y arranca la app sin variables: usa valores por defecto seguros o falla con un mensaje claro.

## 4 · Logs a la salida estándar, en JSON

- Una línea JSON por petición, como mínimo: `method`, `path`, `status`, `ms`. Los errores también van a la salida (stdout o stderr), nunca a un archivo propio.
- **Por qué:** CloudWatch Logs (Mundo 5) lee la salida del proceso. Un log en un archivo dentro del servidor muere con el servidor.
- **Prueba:** hace una petición y lee la última línea de la salida: tiene que ser JSON válido con esos cuatro campos.

## 5 · Semilla del menú

- `npm run seed` carga el menú de la taquería. Se puede correr dos veces sin duplicar nada.
- **Por qué:** cada prueba de carga y cada lab de chaos empieza con los mismos datos.
- **Prueba:** corre la semilla dos veces y revisa que `GET /api/menu` devuelva 13 platillos.

## 6 · La API mínima

Los labs de carga, de incidentes y de chaos llaman a estos endpoints. Puedes agregar los que quieras, pero estos tienen que existir con estas respuestas:

| Método y ruta | Responde |
|---|---|
| `GET /api/menu` | `200` · lista de `{ id, name, price, category }` |
| `POST /api/orders` | `201` · el pedido creado · `400` si los datos no son válidos |
| `GET /api/orders/:id` | `200` · el pedido · `404` si no existe |
| `POST /api/orders/:id/advance` | `200` · el pedido en su siguiente estado · `409` si ya terminó |

El cuerpo de `POST /api/orders`: `{ "customer": { "name", "phone" }, "mode": "recoger" | "entrega", "branch": "Centro", "items": [{ "id", "qty" }] }`.

- **Prueba:** crea un pedido, lo lee y lo avanza hasta el final.

## 7 · Sin estado en el servidor

- La app no guarda nada propio en el servidor: ni sesiones en memoria, ni pedidos, ni archivos en su disco. Los datos viven en la base de datos (RDS, desde el Nivel 5) y los archivos en S3 (desde el Nivel 8). Así cualquier servidor puede atender cualquier petición.
- `DATA_DIR` solo vale mientras hay un servidor (Niveles 3 y 4). Desde el Nivel 5 la app lee `DATABASE_URL` y deja de escribir en el disco.
- **Por qué:** desde el Nivel 6 hay dos servidores detrás del balanceador, y desde el Nivel 7 Auto Scaling los crea y los borra en plena hora pico. Un dato en el disco de un servidor se pierde con él, o queda en un servidor y no en el otro.
- **Prueba (desde el Nivel 6):** dos copias detrás del balanceador; crea un pedido en una y léelo en la otra. Después borra un servidor: el pedido sigue ahí.

## 8 · Apagado limpio

- Al recibir `SIGTERM`, termina las peticiones en curso y sale en menos de 10 segundos.
- **Por qué:** cada despliegue y cada instancia que Auto Scaling quita (Nivel 7) manda `SIGTERM`. Sin esto, se pierden pedidos a medio guardar.
- **Prueba:** manda `SIGTERM` durante una petición: la petición termina bien y el proceso sale con código 0.

## 9 · `GET /version` (recomendado)

- Responde `{ "version": "..." }` con `APP_VERSION` (o la de `package.json`).
- **Por qué:** después de desplegar, compruebas que corre la versión nueva y no la vieja (CI/CD, Mundo 6).
