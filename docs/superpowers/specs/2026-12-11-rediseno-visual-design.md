# Rediseño visual de Tu Feria Live — Diseño

**Fecha:** 2026-12-11 · **Estado:** aprobado por el dueño (2026-12-11) e implementado en la rama rediseno-visual
**Maquetas:** `docs/superpowers/specs/rediseno-visual/` (abrir los `.html` en el navegador) · **Marca:** `docs/marca/`

## 1. Para qué

Antes de invitar a las primeras feriantes al piloto, el dueño quiere que la app **cause una muy buena primera impresión, tanto visual como de funcionamiento**, a las dos puntas: la compradora y la feriante. Hoy la app funciona, pero se ve sencilla: el ícono son las letras "TF" sobre lapacho, las pantallas son listas y botones planos, y cada parte se armó con su propio estilo a medida que se construía.

Lo que pidió, con sus palabras: "imágenes de fondo, spinners, carrusel, animaciones de otro nivel, más profesional". Y para el logo: "algo excepcional, único", "que incluya las letras de Tu Feria Live, algo relacionado con una cámara o celular, tienda, y las siglas".

## 2. Qué se decidió (elegido por el dueño en las maquetas)

| Tema | Elección |
|---|---|
| Logo | **Visor TFL** (`docs/marca/siglas-marca.svg`, lámina `lamina-visor-tfl.png`) |
| Estilo de las pantallas | **Vidriera**: oscura e inmersiva, con carrusel de vivos |
| Color de fondo | **Berenjena** `#3A0E3F` (elegido para la apertura; se extiende a toda la app, ver §5) |
| "¡Ganaste!" | **Versión A, "La foto"** |
| Animaciones de apertura, cargando, reconectando y EN VIVO | Aprobadas como se mostraron |
| Prenda de ejemplo en las maquetas | Una **remera** (el vestido no se entendía). En la app real va la foto de la prenda |

### Caminos que se descartaron (y por qué)

- **Estilos de pantalla.** Hubo tres propuestas:
  - **Vidriera** (oscura, tipo Instagram/TikTok): la elegida.
  - **Toldo de feria** (alegre, rayas y banderines): descartada.
  - **Vitrina luminosa** (clara, tipo tienda de moda): descartada.

  Ganó Vidriera porque combina con la apertura en morado y porque en lo oscuro el video y las fotos de las prendas se destacan más.
- **Logos.** Antes del Visor TFL se probaron otros, todos descartados por el dueño en busca de algo más atrevido y con las siglas:
  - **Sombrilla de lapacho**: una sombrilla vista desde arriba que forma la flor.
  - **Puesto de bolsillo**: un celular con toldo.
  - Cuatro bocetos simples al principio.

  Sus archivos quedan en `docs/marca/` como historia.

## 3. Objetivos, lo que no entra y lo que sería un fracaso

**Objetivos**
- Que toda la app se sienta **una sola cosa**, con una identidad propia y reconocible: logo, colores, letra y movimiento.
- Que las esperas **nunca se vean vacías**: indicadores de carga con el toldo y tarjetas que brillan mientras cargan.
- Que los momentos importantes **se sientan especiales**: abrir la app, ganar un código, salir en vivo.
- Rediseñar **todas** las pantallas, las de la compradora y las de la feriante.

**No entra en este trabajo**
- Funciones nuevas. Lo que cada pantalla hace hoy se mantiene; solo cambia cómo se ve y cómo se mueve. Las excepciones mínimas están en §8.
- La versión de escritorio. Sigue el criterio "primero el celular"; en la compu la app se ve centrada y angosta, ahora sobre fondo berenjena.
- La parte de administración (`/admin`) y la muestra interna `/diseno`. Solo heredan los colores nuevos, sin rediseño.

**Sería un fracaso aunque "funcione"**
- Que la app quede **lenta o trabada** en un celular de gama media, o que gaste muchos datos.
- Que algo se mueva tanto que **moleste o distraiga**, sobre todo a la feriante mientras vende.
- Que se pierda **legibilidad**: textos chicos o grises sobre fondo oscuro, o bajo el sol en la feria.
- Que se rompa algo que ya anda: el código en vivo, el chat, los pagos, la voz.

## 4. Restricciones (no negociables)

- **Mobile-first.** Todo se diseña y se prueba primero en un celular de unos 360 px de ancho.
- **Rendimiento.** Las animaciones mueven solo **posición, tamaño y transparencia**, igual que hoy. Nada de animar sombras, desenfoques grandes ni colores sobre áreas grandes. Las imágenes de fondo son las fotos que ya existen (portadas y productos, comprimidas en el celular); **no se agregan imágenes decorativas pesadas**.
- **Movimiento reducido.** Si el celular tiene activado "reducir movimiento", las animaciones se apagan o se vuelven instantáneas.
- **Duraciones.** Se mantiene la regla actual: nada de la interfaz dura más de 300 ms. Hay **dos excepciones**, porque son momentos de marca que se ven pocas veces:
  - la **apertura**: menos de 2 s, solo la primera vez que se abre la app en el día;
  - **"¡Ganaste!"**: alrededor de 1,2 s.
- **Contraste.** Todo texto sobre fondo oscuro cumple al menos 4,5:1 (texto normal) o 3:1 (texto grande). El texto secundario usa `#CDB5C8`, nunca un gris más apagado.
- **Español rioplatense** en todos los textos. Los textos que ya existen **no se cambian** salvo que este documento lo diga: las pruebas automáticas (Playwright) buscan botones y mensajes por su texto.
- **Sin librerías de animación nuevas.** Todo se hace con CSS. El carrusel usa el desplazamiento nativo del navegador ("scroll snap").
- La regla de seguridad del proyecto sigue igual: nada de esto toca datos privados ni claves.

## 5. Identidad

### Logo: Visor TFL

Las siglas **TFL** dentro del visor de la cámara de un celular:
- **La T** tiene por travesaño un **toldo de feria**: cinco paños alternados lapacho y limón, con ondas abajo.
- **La F** es blanca, simple.
- **La L** es limón y cierra el cuadro de la cámara abajo a la derecha.
- **Arriba a la izquierda y abajo a la izquierda** hay dos esquinas finas del visor.
- **Arriba a la derecha** está el **punto rojo de "grabando"**, que late cuando hay algo en vivo.

Las medidas exactas están en `docs/marca/generar-siglas.mjs`: caja de 120 × 120, letras de 9 de grosor, de y = 33 a y = 104. Ese script regenera los archivos.

- **Ícono de la app:** el logo sobre fondo Berenjena `#3A0E3F` (*decisión mía*: el archivo actual `siglas-icono.svg` usa el fondo noche `#20131C`; se cambia a Berenjena para que coincida con la apertura). Reemplaza al ícono "TF" actual en `assets/icono.svg`, `src/app/icon.svg` y los PNG de `public/icons/`, que genera el script que ya existe.
- **Firma:** el logo + "tu feria **live**" en minúsculas, con Bricolage Grotesque Bold y "live" en limón.

### Colores

| Nombre | Valor | Uso |
|---|---|---|
| Fondo | `#1E0820` | Fondo general de las pantallas |
| Berenjena | `#3A0E3F` | Tarjetas, ícono de la app, apertura |
| Berenjena clara | `#4A1550` | Tarjetas sobre tarjetas, brillo de carga, separadores |
| Texto | `#F8EFF4` | Texto principal |
| Texto suave | `#CDB5C8` | Texto secundario |
| Lapacho | `#B0135F` | Marca, rayas del toldo, sellos |
| Rosa | `#E0549A` | Lapacho para textos y bordes sobre fondo oscuro (el `#B0135F` no se lee bien sobre berenjena) |
| Limón | `#F5D90A` | **Lo importante**: códigos, botón principal de la feriante, "live", alertas de pago para revisar |
| Rojo vivo | `#FF3B30` | EN VIVO, "Salir en vivo", punto de grabar |
| Éxito | `#5BBF60` | Pagado, "alguien ganó", "Llegó el pago" |

- **La app es siempre oscura** (*decisión mía*): hoy sigue el modo claro u oscuro del celular. El estilo Vidriera se eligió oscuro y toda la identidad se apoya en eso; mantener además un modo claro duplicaría el trabajo y diluiría la marca.

  Lo que hay que vigilar es la lectura bajo el sol: se resuelve con el contraste alto de §4. Si en el piloto las feriantes dicen que no ven bien afuera, se revisa.
- El `manifest` de la app pasa a fondo y color de tema `#1E0820`.

### Letra

Se mantiene **Bricolage Grotesque**, la que ya usa la app, con títulos en 800 y apretados.

## 6. Animaciones de la marca

Están en las maquetas:
- `animaciones-1.html`: apertura en su primera versión, cargando, reconectando y EN VIVO.
- `animaciones-2.html`: apertura **en Berenjena**, que es la versión final, y "¡Ganaste!" A y B.

De `animaciones-1.html` **no** se usan ni la apertura en negro ni el "¡Ganaste!" original. De `animaciones-2.html` **no** se usa la versión B.

1. **Apertura.**
   - Fondo Berenjena con un brillo lapacho suave detrás.
   - Secuencia del logo: el visor hace foco, el toldo cae raya por raya, crecen la T y la F, la L se traza, aparece el punto rojo y queda latiendo, y sube "tu feria live".
   - Menos de 2 s. Se muestra **la primera vez que se abre la app en el día** (*decisión mía*, para que no canse) y se puede saltear tocando la pantalla.
2. **Cargando.**
   - El toldo solo, con sus ondas haciendo una ola.
   - **Reemplaza a todos los indicadores de carga** de la app. Se usa para cargas que pueden tardar: entrar a una sala, salir en vivo, subir una foto.
3. **Tarjetas que brillan mientras cargan.** Las listas (Inicio, puestos, pedidos, Mis compras) muestran tarjetas berenjena con un brillo que pasa, en lugar de pantalla vacía.
4. **Se está reconectando.**
   - Sobre la foto del puesto, las esquinas del visor "buscan foco" y el punto de grabar titila entre gris y rojo.
   - Se usa en "vuelve en un momento" y "se está reconectando". Cumple la idea que el dueño anotó el 2026-10-29.
5. **EN VIVO.**
   - El cartel lleva el logo chico y el punto que late.
   - Los puestos en vivo tienen un aro lapacho y limón que gira alrededor de su foto.
6. **¡Ganaste! (La foto).**
   - Pantalla Berenjena. El visor se cierra sobre la prenda, hay un flash y la prenda queda como foto instantánea, apenas torcida, con su nombre.
   - Estalla un confeti con forma de las ondas del toldo, en lapacho, limón y blanco.
   - Aparecen "¡Ganaste!", el código con el precio en limón y "Tenés N minutos para pagar".
   - **Solo la ve la compradora que ganó**, como entrada del panel de pago que ya existe (el paso "¡Ganaste el código …!" de `panel-pago.tsx`).
   - Después de la animación sigue el mismo recorrido de hoy: elegir la entrega, ver el alias y "Ya pagué".
   - El resto de la sala sigue viendo el cartel "🎉 ROJO es de Caro" (`cartel-ganadora.tsx`), ahora con los colores nuevos.

## 7. Pantallas

Las maquetas muestran el Inicio, la sala, Mi puesto, el estudio y pedidos. **Las demás pantallas siguen el mismo sistema**:
- fondo `#1E0820`;
- tarjetas berenjena con esquinas de 18 a 22 px;
- botón principal en limón (feriante) o lapacho/rosa;
- títulos grandes;
- la barra inferior con el botón activo en limón.

### Compradora (`rediseno-visual/compradora.html`)

- **Inicio**
  - Cabecera con la firma.
  - Fila de **puestos que sigue** en círculos, con aro que gira si están en vivo.
  - **"En vivo ahora"** como **carrusel grande** de tarjetas verticales: EN VIVO, cuánta gente mira y el código que está sonando.
    - De fondo va la **foto del código activo** si hay uno; si no, la **portada del puesto**; y si no tiene, un degradado berenjena con su foto de perfil (*decisión mía*).
    - No se puede usar una imagen del video, porque WebRTC no genera miniaturas. Pasa solo cada ~3 s y se puede deslizar con el dedo; los puntitos indican la posición. Si hay un solo vivo, es una tarjeta sin carrusel.
  - Debajo, **Puestos** como tarjetas con foto, nombre, estado ("En vivo ahora", "Vuelve el jueves" si existe ese dato) y Seguir.
  - Sin vivos, "En vivo ahora" muestra un mensaje cálido en vez del carrusel.
- **Sala del vivo**
  - Video a pantalla completa con degradado oscuro abajo.
  - Arriba: foto del puesto, nombre, cuánta gente mira, EN VIVO y cerrar.
  - El **código activo** en un cartel con miniatura de la prenda, la palabra en limón y el precio.
  - El **chat flota** sobre el video, a la izquierda, y se desvanece hacia arriba. Un mensaje que es el código se resalta en limón.
  - Abajo, el campo para escribir y el botón de enviar en limón.
- **Tienda pública (`/@usuario`) y producto:** portada grande arriba, foto del puesto, botón Seguir, catálogo en grilla de dos columnas con fotos grandes, y la foto del producto en carrusel (hasta 4 fotos).
- **Mis compras y el pago:** tarjetas por pedido con la foto, el estado con el mismo código de colores que Pedidos, y el panel de pago (alias para copiar y "Ya pagué") con los colores nuevos.
- **Seguidos, Cuenta, invitación, login, "no encontrada", errores:** mismo sistema, sin maqueta propia.

### Feriante (`rediseno-visual/feriante.html`)

- **Mi puesto**
  - Portada y foto del puesto arriba, con nombre, @usuario y seguidoras.
  - Botón grande rojo **"Salir en vivo"** (o "Volver a tu vivo") con un brillo que pasa, y debajo "Avisar por WhatsApp".
  - **Tres números**: pagos para revisar (tarjeta limón), vendidas y productos.
  - Accesos en grilla: Pedidos (con contador), Mis productos, Mi tienda y Ver mi tienda.
  - Personas silenciadas abajo, como hoy.
- **Estudio (transmitiendo)**
  - Cámara a pantalla completa.
  - Arriba: "EN VIVO · tiempo", gente mirando y Terminar.
  - Al costado: cambiar cámara y silenciar.
  - El **código en pantalla** con lo vendido (1/2). El **aviso verde** "🎉 Mica ganó ROJO". El chat que flota.
  - **La voz** con micrófono, ondas, barritas y "Escuché: «…»".
  - Abajo: **"+ Nuevo código"** en limón a todo el ancho y, debajo, "Darle una prenda" y "Pedidos" con contador.
  - El cartel grande de "código ya usado" pasa a los colores nuevos.
- **Pedidos**
  - Primero, **Pagos para revisar**, con el comprobante a la vista y dos botones grandes ("No llegó" / "✓ Llegó el pago").
  - Después, pedidos **agrupados por vivo**, con cantidad, compradoras y total. El estado va en una etiqueta de color: verde pagado, limón por pagar (con los minutos que quedan), gris vencido o anulado.
- **Armar el puesto (los 4 pasos), Mi tienda, Mis productos y el formulario de producto:** mismo sistema, con los pasos del recorrido mostrados como una barra de progreso.

### Íconos

Las maquetas usan emojis como ejemplo. En la app van **íconos dibujados de una misma familia** (*decisión mía*: Lucide, que ya viene con shadcn/ui), con trazo redondeado, en el color del texto o en limón si están activos.

## 8. Datos que las pantallas nuevas podrían necesitar

El objetivo es **no agregar funciones**, pero algunas maquetas muestran números que hoy quizás no se calculan. Quien construya debe revisar cada uno:
- **Si el dato ya existe**, se muestra.
- **Si no existe y es una consulta simple** a tablas que ya tiene la app (contar seguidoras, prendas vendidas, productos o pagos para revisar), se puede agregar.
- **Si haría falta algo nuevo**, como una columna o una función de la base, ese elemento **se omite** y se anota como pendiente.

Los datos en cuestión:
- **Inicio:**
  - el código activo y la gente mirando **ya están** en la tarjeta de vivo actual (`tarjeta-vivo.tsx`);
  - "Vuelve el jueves" **no existe**: se omite.
- **Mi puesto:** seguidoras, vendidas y pagos para revisar son consultas simples sobre tablas que ya existen.

## 9. Orden de construcción sugerido

1. **Base:**
   - colores y fondo oscuro en `globals.css`;
   - logo e ícono de la app (SVG + PNG + manifest);
   - componentes base (botón, tarjeta, campo, avisos) con el estilo nuevo;
   - íconos.
2. **Animaciones de marca** como piezas reutilizables: cargando, brillo de carga, reconectando, EN VIVO, ¡Ganaste! y apertura.
3. **Pantallas de la compradora:** Inicio, sala, tienda y producto, Mis compras con el pago, y el resto.
4. **Pantallas de la feriante:** Mi puesto, estudio, pedidos, armar el puesto, Mi tienda y productos.
5. **Revisión final:**
   - en celulares reales Android e iPhone, al sol y con "reducir movimiento";
   - todas las pruebas automáticas en verde;
   - revisión de contraste.

Cada paso puede publicarse por separado si el dueño lo prefiere, porque el paso 1 ya cambia el aspecto de toda la app.

## 10. Lo que queda a criterio de quien construya

- Tamaños exactos, espaciados y radios dentro de lo que muestran las maquetas.
- Cómo partir los componentes y dónde poner las animaciones reutilizables, siguiendo la estructura del proyecto (`src/components/marca/` para logo y animaciones de marca).
- El orden fino de las tareas dentro de cada paso de §9.
- Cualquier pantalla sin maqueta, siempre dentro del sistema de §5 y §7.
