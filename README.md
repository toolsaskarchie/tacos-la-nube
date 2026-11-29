# Tacos La Nube · la app de pedidos de Maya y Mia

La app del curso **Nube, pieza por pieza**. Empieza como un **monolito modular**: una sola app que se despliega en un servidor EC2 (Mundo 1), con tres módulos que no se tocan por dentro:

| Módulo | Qué hace | Cuando crezca la cadena |
|---|---|---|
| `src/modules/menu` | El menú y sus precios | Fotos en S3 (Mundo 2) |
| `src/modules/orders` | Crear pedidos y avanzar su estado | Eventos y colas para cocina y entrega (Mundo 4) |
| `src/modules/customers` | Quién pide | Fidelidad y promociones (Mundo 3) |

Los datos viven en archivos JSON (`DATA_DIR`). En el Mundo 2 solo cambia `src/lib/store.js` para usar RDS: los módulos ni se enteran.

## Correr en tu laptop

Necesitas Node.js 18 o más nuevo. Sin dependencias.

```
npm start          # http://localhost:8080 · cocina en /cocina.html
npm run seed       # carga el menú (se puede correr varias veces)
npm test           # prueba de humo y prueba del contrato
```

## Endpoints

- `GET /health`: lo revisa el balanceador (Mundo 2).
- `GET /version`: la versión que corre (`APP_VERSION`), para comprobar un despliegue.
- `GET /api/menu`
- `POST /api/orders`: `{ customer: { name, phone }, mode: "recoger" | "entrega", branch: "Centro", items: [{ id, qty }] }`
- `GET /api/orders`, `GET /api/orders/:id`
- `POST /api/orders/:id/advance`: Confirmado → En preparación → … → Entregado

## En EC2

`deploy/user-data.sh` instala Node en Amazon Linux 2023, baja la app y la deja corriendo como servicio en el puerto 8080. La ruta de Archie del Nivel 3 lo usa al crear el servidor.

## A propósito, para aprender

- `/api/orders/:id/advance` no tiene autenticación en el Mundo 1: protegerla es una lección posterior.
- Cada petición escribe una línea de log en JSON: lo primero que lees en un incidente.

## El contrato y la especificación

- [`docs/contrato-app.md`](docs/contrato-app.md): lo que toda app del curso debe cumplir (puerto, `/health`, variables de entorno, logs en JSON, semilla, API mínima, sin estado, apagado limpio). La prueba de humo de Archie lo revisa antes de desplegar.
- [`docs/spec-taqueria.md`](docs/spec-taqueria.md): la especificación pública de la app, para quien elija construirla con su agente («Constrúyela tú»).
