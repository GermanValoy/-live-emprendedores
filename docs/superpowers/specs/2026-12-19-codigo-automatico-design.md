# Código por voz que se lanza solo — diseño corto

Aprobado por el dueño el 2026-12-19 ("lo demás me parece bien, dale caña").

## Por qué

Probando en el celular, el dueño encontró dos cosas:
- Si la feriante repite por voz el código que está en pantalla con el mismo precio, no aparece ningún aviso y no pasa nada.
- Mientras vende, tener que tocar "Lanzar" la frena.

## Qué cambia

1. **Aviso de código repetido.** Si la feriante dice por voz un código ya usado en el vivo **con precio**, aparece el cartel grande "ROJO ya lo usaste en este vivo". Esto vale también para el código que está en pantalla con el mismo precio. Antes ese caso se tomaba como un recordatorio y no mostraba nada. Solo queda callado si lo nombra **sin precio** ("¡acuérdense, código ROJO!").
2. **Cuenta regresiva.** Cuando la voz arma el cartel de un código, arranca una cuenta regresiva visible ("Se lanza en 5…", con una barra que se achica). Al llegar a cero, el código se lanza solo.
   - Solo en los carteles de la voz. El de "+ Código" sigue con su botón.
   - Si la feriante toca o escribe algo en el cartel, la cuenta se frena y ella lanza con el botón, como hoy.
   - Si el lanzamiento automático falla (por ejemplo, sin conexión), se muestra el error en el cartel y queda el botón para reintentar.
3. **Se descarta solo si falta algo.** Si al llegar a cero falta el precio o la palabra, el cartel se cierra sin lanzar y sale un aviso corto: "No se lanzó: faltó el precio. Decilo de nuevo." La foto no es obligatoria: si la cámara no pudo sacarla, no se pierde la venta por eso.

## Decisiones (mías, para que el dueño revise)

- La duración de la cuenta es un número de `code_config`: columna nueva `voz_lanzar_ms`, 5000 por defecto. Como los demás números, se cambia con un `UPDATE` y nunca en el código.
- Orden para producción: **primero** `npm run db:migrate:produccion`, **después** se une el PR. El código nuevo lee la columna nueva; la columna nueva no molesta al código viejo.

## Fuera de esto

- No cambia nada para las compradoras ni en la base de los códigos (`lanzar_codigo` valida igual que antes).
