# Fase 1 · Parte 5 — Presentación "Cómo funciona"

> Estado: **aprobado por el dueño (2026-12-17)**. Parte 5 = preparación del piloto.

## 1. La Parte 5 y su orden

El dueño invita a las 5–10 feriantes del piloto **con links de invitación** (los de `/admin`), en un par de semanas. Quiere todo "bien armado, limpio" y una presentación animada con voz que explique cómo funciona.

Por eso **"Quiero vender" y la aprobación de feriantes salen de la Parte 5** (estaban anotadas en la Parte 0 y la Parte 1). Si algún día hace falta una entrada pública, va a una fase posterior.

La Parte 5 son piezas independientes. Cada una tiene su diseño y su plan, y se construyen en este orden (acordado con el dueño el 2026-12-17):

1. Base separada para producción (Supabase, plan pago), con datos limpios.
2. Arreglos anotados "antes del piloto" y actualización de Next.js.
3. Avisos de errores (Sentry) y métricas (PostHog).
4. Términos y condiciones.
5. **Presentación "Cómo funciona"** (este documento). Va última para mostrar la app ya firme; el diseño se cierra ahora.

## 2. Para qué es la presentación

- **Quién la ve**: la feriante y la compradora. Explica sobre todo **la dinámica del vivo**, de los dos lados.
- **Cuándo**:
  - primero, junto con la invitación (el link va en el mismo WhatsApp);
  - después queda en la página para quien quiera verla de nuevo o recordar cómo se usa el vivo.
- **Qué es**: diapositivas animadas con una voz que explica y da la bienvenida a Tu Feria Live.
- **Éxito**:
  - una feriante que la vio sabe salir en vivo, lanzar un código y confirmar un pago;
  - una compradora sabe reclamar un código y pagar;
  - ninguna de las dos se tiene que sentir perdida la primera vez.

**No es**:
- un video MP4 para redes (si hace falta, se graba la página más adelante);
- un tutorial que se pueda tocar como la app real;
- una página de venta para atraer feriantes desconocidas.

**Sería un fracaso aunque funcione** si:
- se ve como plantilla genérica;
- se corta o no se oye en el celular;
- no se entiende sin sonido;
- muestra pantallas distintas a las de la app.

## 3. Enfoques considerados

| Enfoque | A favor | En contra |
|---|---|---|
| **A. Página de la app con las piezas reales animadas** (elegido) | Nítida en cualquier celular, liviana, interactiva y se actualiza junto con la app | Más trabajo de animación |
| B. Video MP4 armado por computadora | Se manda como archivo y anda sin internet | No es interactivo, pesa megas y hay que rehacerlo con cada cambio |
| C. Capturas reales como diapositivas | Es lo más rápido | Estática, se desactualiza y la letra queda diminuta |

El dueño eligió la **A**.

## 4. Lo que decidió el dueño

- Página animada con diapositivas y voz.
- Para feriantes y compradoras, centrada en la dinámica del vivo.
- Va con la invitación y queda en la página.
- **Voz artificial con acento argentino: "Luka"**:
  - ElevenLabs v3, catálogo `elevenlabs_v3`, id `z1hfwY8uinQWlOXV5xg3`;
  - es una voz de varón joven y dinámica;
  - no había voz de mujer argentina en el catálogo disponible, y el dueño eligió esta antes que una voz de mujer de acento neutro o una cuenta propia de ElevenLabs.

## 5. Diseño

### Dirección y entradas

**Dirección**: `/como-funciona`, pública (no pide sesión).
- `/como-funciona?parte=feriante` y `?parte=compradora` arrancan directo en un recorrido, para mandar el link justo.
- La bienvenida corta se escucha igual, una sola vez.

**Desde dónde se llega**:
- La pantalla de invitación (`/invitacion/[token]`): "Mirá cómo funciona (2 min)". Abre `?parte=feriante` en la misma pestaña y al final ofrece volver a la invitación.
- La sala del vivo, para la compradora que llega por primera vez: un link chico "¿Primera vez? Mirá cómo comprar", que lleva a `?parte=compradora`.
- El Inicio y Mi cuenta: "Cómo funciona".
- El dueño lo manda por WhatsApp junto con el link de invitación.

### Estructura

```
Bienvenida (común, ~20 s)
  └─ "¿Cómo querés empezar?"  [Soy feriante]  [Soy compradora]
       ├─ Recorrido feriante  (~8 diapositivas, ~2 min)
       └─ Recorrido compradora (~8 diapositivas, ~2 min)
             └─ Cierre con un botón de acción y "Ver el otro recorrido"
```

### Cómo se ve y cómo se usa

- **Pantalla de inicio**: el logo TFL quieto y un botón grande "▶ Empezar".
  - Hace falta porque los celulares no dejan sonar audio hasta que la persona toca algo.
  - Debajo dice "Tiene sonido · 4 minutos en total".
- **Cada diapositiva**:
  - un "celular" dibujado en el centro con la pantalla de la app que corresponde;
  - el texto grande arriba, como subtítulo;
  - abajo, los controles.
  - Estilo Vidriera: fondo berenjena, toldo, limón y rojo solo para lo que importa.
- **Avance**: cuando termina la voz, la diapositiva pasa sola a la siguiente.
  - Si el audio no carga o se silenció, pasa por tiempo según el largo del texto.
- **Controles**:
  - anterior y siguiente;
  - pausa y seguir;
  - silenciar;
  - puntitos de progreso;
  - "Saltar al final".
  - Todos con área de toque de 44 px y manejables con teclado.
- **Subtítulos siempre visibles**: mucha gente la va a abrir en el colectivo, sin sonido.
- **Movimiento**: animaciones con CSS, como la apertura.
  - Con "reducir movimiento" activado, las diapositivas cambian sin animación y la voz sigue igual.
- **Las pantallas que se muestran**:
  - se arman con los componentes reales de `src/components/`, cargados con datos de ejemplo (puesto "Feria de Ana", código ROJO $8.000) y sin tocar la base de datos;
  - entre ellos: etiqueta del código, cartel de la ganadora, "¡Ganaste!" con foto, burbujas del chat, EN VIVO y logo;
  - así, si cambia una pantalla de la app, cambia también en la presentación.
  - Si un componente depende de la base o de la sesión, se arma una versión de muestra que se vea igual.
- **La foto de la prenda de ejemplo**: una imagen propia en `public/presentacion/` (sin datos personales).

### La voz

- **Generación**: los audios se generan **una sola vez** con Creative Studio IA (modelo `eleven_v3`, voz Luka). Se guardan como MP3 livianos en `public/presentacion/` (`bienvenida-1.mp3`, `feriante-3.mp3`, etc.).
- **El texto, en un solo lugar**: `src/lib/presentacion/guion.ts`. Cada diapositiva tiene:
  - `texto`, lo que se lee en pantalla;
  - `locucion`, lo que dice la voz. Puede diferir: por ejemplo "Tu Feria Laiv" para que pronuncie bien "Live", o los números escritos en letras.
- **Costo**: antes de generar se cotiza y se le muestra al dueño el precio exacto. No se gasta nada sin su OK.
  - Primero se generan 2 diapositivas de prueba para que el dueño apruebe cómo suena.
- **Si cambia el texto**: se regeneran solo los audios de esas diapositivas. Una prueba controla que cada diapositiva del guion tenga su audio.

### Guion (borrador para aprobar)

**Bienvenida**
1. "¡Hola! Te damos la bienvenida a Tu Feria Live: la feria en vivo, desde tu celular." *(sin nombrar la provincia, como la marca)* *(el logo TFL se arma)*
2. "Acá cada feriante tiene su propio puesto: sale en vivo, muestra sus cosas y vende, sin que nadie le corte el vivo."
3. "¿Cómo querés empezar?" *(botones Soy feriante / Soy compradora)*

**Recorrido feriante**
1. "Primero armás tu puesto en cuatro pasos: tu puesto, cómo cobrás, cómo entregás y tu primer producto."
2. "Tu alias y tu dirección son privados: el alias lo ve solo quien te gana una prenda, y la dirección, solo quien ya te pagó."
3. "Cuando quieras vender, tocás Salir en vivo. Tu puesto aparece en En vivo ahora y podés avisar a tus clientas por WhatsApp."
4. "Mostrás una prenda y decís: «código rojo, ocho mil». Con el micrófono prendido, la app arma el código sola. También lo podés cargar a mano con + Código."
5. "La primera que escribe ROJO en el chat se la lleva. La app decide al instante quién llegó primero: sin peleas ni capturas de pantalla."
6. "A la ganadora le aparecen tu alias y el monto exacto. Cuando te avisa que pagó, mirás tu cuenta y tocás «Llegó el pago»."
7. "Si no paga a tiempo, la prenda pasa sola a la siguiente de la lista. Y si alguien te la pide por el chat, se la podés dar directo."
8. "Tu puesto, tus reglas. ¡Te esperamos en vivo!" *(botón: Ir a Mi puesto, o Volver a la invitación si llegó desde ahí)*

**Recorrido compradora**
1. "Entrás a Tu Feria Live y en la portada ves quién está en vivo ahora. Tocás y entrás a la sala."
2. "Mirás el vivo y charlás en el chat. Para comprar, entrás con tu cuenta de Google: es un toque."
3. "Cuando la feriante muestra algo que te gusta, aparece su código en la pantalla. Por ejemplo: ROJO, ocho mil pesos."
4. "Escribís ROJO en el chat. Si sos la primera, ¡ganaste! Si no, quedás en la lista de espera, por si la otra no paga."
5. "Elegís cómo recibirla: retiro, envío o punto de encuentro."
6. "Te aparece el alias de la feriante y el monto exacto. Copiás el alias, pagás desde tu banco o billetera y tocás Ya pagué. Si querés, mandás el comprobante."
7. "Tenés un rato para pagar, y la pantalla te muestra cuánto falta. Cuando la feriante confirma el pago, coordinan la entrega por WhatsApp. Todo queda en Mis compras."
8. "La plata va directo a la feriante: Tu Feria Live no la toca. ¡Nos vemos en el vivo!" *(botón: Ver quién está en vivo)*

Al construir, se revisa cada frase contra la app tal como esté en ese momento: nombres de botones, pasos y plazos.

## 6. Restricciones

- Mobile-first, siempre oscura. Paleta y animaciones de `globals.css`. Voseo.
- Rápida de abrir con datos móviles:
  - el audio se baja diapositiva por diapositiva (la siguiente se precarga mientras suena la actual);
  - nada de video de fondo.
- No usa base de datos, ni sesión, ni claves. La generación de audios es un paso hecho por nosotros, no algo que corra en la app.
- Accesible:
  - subtítulos;
  - controles con nombre;
  - funciona con teclado;
  - respeta "reducir movimiento".
- Pruebas:
  - unitarias del guion (cada diapositiva tiene texto y audio) y del avance (por audio y por tiempo);
  - una prueba de pantalla que recorre la bienvenida y los dos recorridos sin sonido, y revisa los links de entrada.

## 7. Lo que queda a criterio de quien construye

- El dibujo exacto de cada diapositiva y su animación, siguiendo la apertura y el estilo Vidriera. Se muestran maquetas al dueño antes de construirlas todas.
- Cómo se arma la versión de muestra de los componentes que dependen de datos.
- La calidad del MP3, buscando que la voz se oiga clara y los archivos sean livianos (unos 64 kbps mono).
