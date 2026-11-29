# La app de la taquería · especificación pública

Esta es la especificación de la app de pedidos de Tacos La Nube, la taquería de Maya y Mia. La app de referencia del curso la cumple. Si eliges el camino **«Constrúyela tú»** (desde el Nivel 4), dásela a tu agente de IA, revisa lo que escriba y despliégala por la ruta de Archie. Tu app tiene que cumplir también el [contrato de la app](./contrato-app.md).

## El negocio

Maya y Mia tienen una taquería, Tacos La Nube, sucursal Centro. Quieren recibir pedidos en línea: para recoger en el local o con entrega a domicilio. La cocina necesita ver los pedidos y avanzarlos.

## Pantallas

1. **Menú y pedido (cliente, primero en el teléfono).** El menú por categorías (Tacos, Antojitos, Aguas frescas, Bar), con descripción corta y precio. El cliente arma su pedido, elige recoger o entrega, deja su nombre y teléfono y confirma. Ve un número de pedido. También puede mandar el mismo pedido por WhatsApp, como lo hacen hoy muchos clientes.
2. **Estado del pedido (cliente).** Con el número de pedido ve en qué estado va y a qué hora cambió cada uno.
3. **Cocina.** La lista de los pedidos recientes, el más nuevo arriba, con su estado. Un botón avanza cada pedido al siguiente estado. Se actualiza sola cada pocos segundos.

Todo en español. Sin inicio de sesión en el Mundo 1: proteger la pantalla de cocina es una lección posterior.

## Reglas

- Un pedido tiene de 1 a 30 líneas; cada línea, de 1 a 20 piezas de un platillo del menú.
- El teléfono, al menos 8 dígitos. Un mismo teléfono es el mismo cliente.
- Sucursal: solo `Centro` por ahora (la cadena crece en el Mundo 3).
- El precio se toma del menú al crear el pedido, no del navegador.
- Estados:
  - **Para recoger:** Confirmado → En preparación → Listo para recoger → Recogido.
  - **Con entrega:** Confirmado → En preparación → En camino → Entregado.
  - Un pedido terminado no avanza más.

## Datos

| Entidad | Campos |
|---|---|
| Platillo | `id`, `name`, `price` (pesos, entero), `category` |
| Cliente | `id`, `name`, `phone`, `createdAt` |
| Pedido | `id` (corto), `customerId`, `customerName`, `lines` [`{ id, name, qty, price }`], `total`, `mode`, `branch`, `status`, `history` [`{ status, at }`], `createdAt` |

El menú inicial (la semilla): tacos al pastor 75, de suadero 75, campechanos 80, quesadilla de queso 60, gringa 90, agua de horchata 35, agua de jamaica 35.

## Diseño de la app

- **Un monolito modular:** una sola app con tres módulos (menú, pedidos, clientes) que solo se hablan por funciones públicas. Así, en el Mundo 4, separar pedidos con colas no rompe lo demás.
- **El acceso a datos en un solo lugar**, para que pasar de archivos a RDS (Nivel 5) cambie un archivo y no la app entera.
- Responde errores en JSON, con un mensaje en español y el código HTTP correcto; los errores 500 no muestran detalles internos.

## Criterios de aceptación

- [ ] Cumple los 9 puntos del [contrato de la app](./contrato-app.md).
- [ ] Un pedido para recoger y uno con entrega recorren todos sus estados en la pantalla de cocina.
- [ ] Un pedido con un platillo que no existe, una cantidad de 0 o un teléfono corto responde `400` con un mensaje claro.
- [ ] La pantalla del cliente funciona en un teléfono de 360 px de ancho.
- [ ] Tiene una prueba automática que crea un pedido y lo avanza hasta el final.

## Prompt sugerido para tu agente

> Construye la app de pedidos de la taquería según esta especificación y el contrato de la app que te pego abajo. Usa Node.js 18 sin frameworks, o el lenguaje que prefieras si cumple el contrato. Antes de escribir código, dime cómo vas a organizar los módulos y qué variables de entorno vas a leer. Después escribe la app, su prueba automática y un README. No pongas ningún secreto en el código.
