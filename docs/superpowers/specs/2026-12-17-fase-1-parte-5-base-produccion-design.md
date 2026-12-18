# Fase 1 · Parte 5 — Base de producción separada

> Estado: **aprobado por el dueño (2026-12-17)**. Primera pieza de la Parte 5 (ver el orden en `2026-12-17-fase-1-parte-5-presentacion-design.md`, sección 1).

## 1. Para qué

Hoy existe **un solo proyecto de Supabase**. Lo usan:
- la página publicada (`tuferialive.vercel.app`);
- las pruebas automáticas;
- la compu del dueño.

Por eso, mientras corren las pruebas, aparecen "vivos de prueba" en "En vivo ahora", y la base tiene datos viejos de prueba. Antes de invitar a feriantes reales, la página publicada tiene que tener **su propia base, vacía y limpia**. Así nada de lo que hagamos al probar se mezcla con las ventas reales.

**Éxito**:
- la página publicada usa una base donde solo hay feriantes y compradoras reales;
- las pruebas, la compu del dueño y las versiones de prueba de Vercel siguen usando la base de pruebas;
- si algo se borra o se rompe en producción, hay una copia reciente para volver atrás.

**No es**:
- mudar los datos actuales (producción arranca vacía);
- comprar dominio;
- separar Cloudflare (se sigue usando la misma cuenta).

**Sería un fracaso** si:
- una prueba automática escribe en producción;
- una clave de producción queda en el repositorio o se muestra en el chat;
- la base se pausa en medio del piloto;
- se pierde lo que cargaron las feriantes sin poder recuperarlo.

## 2. Enfoques

| Enfoque | A favor | En contra |
|---|---|---|
| Producción en el plan Pro de Supabase (25 USD/mes) | No se pausa nunca, copias diarias automáticas | Cuesta desde el día uno, antes de saber si el piloto anda |
| **Producción en el plan gratis, con resguardos** (elegido) | Costo cero durante el piloto. Pasar a Pro después es un botón en el mismo proyecto, sin mudar nada | Se pausa tras una semana sin uso, no tiene copias automáticas y la pantalla de Google muestra "xxxxx.supabase.co" |

El dueño eligió **arrancar gratis** y pasar a pago si el piloto va bien o si se acerca un límite.

Además:
- **Dirección**: `tuferialive.vercel.app`, sin comprar dominio por ahora.
- **Vercel**: sigue en el plan gratis.

## 3. Diseño

### 3.1 Dos proyectos

| | Pruebas (el proyecto de hoy) | Producción (nuevo) |
|---|---|---|
| Quién lo usa | Pruebas automáticas (CI), la compu del dueño, versiones de prueba de Vercel (ramas) | Solo la página publicada (`main` en Vercel) |
| Datos | Los de siempre, de prueba | Arranca vacía |
| Dónde están sus claves | `.env.local` y los secretos de GitHub (como hoy) | `.env.produccion.local` en la compu del dueño (no se sube: `.gitignore` ya ignora `.env*`) y las variables "Production" de Vercel |

El proyecto de producción:
- va en la región **São Paulo**, como el de pruebas;
- se crea en el plan gratis;
- su contraseña de base es **solo letras y números**.

### 3.2 Armar producción

Las 30 migraciones ya recrean todo:
- tablas, permisos (RLS) y funciones;
- los buckets `tienda-fotos` y `comprobantes`;
- las tareas de cada minuto (`cron`);
- el tiempo real;
- los valores de `live_config`, `chat_config`, `code_config` y `chat_blocked_words`.

**Comando nuevo `npm run db:migrate:produccion`**:
- corre las migraciones con la `DATABASE_URL` de `.env.produccion.local`;
- antes de tocar nada, pide escribir `produccion` para confirmar;
- nunca muestra la dirección ni la clave en pantalla.

(Para producción preferimos un comando a mano antes que migraciones automáticas al publicar: el dueño decide cuándo se toca la base real.)

**Comando nuevo `npm run produccion:revisar`**: solo lee, no cambia nada, y responde ✓ o ✗ con lenguaje simple. Revisa que:
- estén aplicadas todas las migraciones;
- existan los dos buckets;
- existan las tareas automáticas;
- estén las tablas del tiempo real;
- estén cargados los valores de configuración;
- haya al menos un administrador;
- el login con Google esté prendido.

Se usa:
- después de armar producción;
- después de cada migración nueva.

**Pasos a mano**: el plan incluye una guía paso a paso para el dueño, con capturas o textos exactos de dónde tocar. Son:
1. Crear el proyecto en Supabase.
2. Copiar las claves a `.env.produccion.local`, sin pegarlas en el chat. Se verifican con `produccion:revisar`.
3. **Login con Google**: prender el proveedor Google en el proyecto nuevo, con el mismo cliente de Google. En Google Cloud, agregar la dirección de vuelta del proyecto nuevo. **Revisar que la pantalla de consentimiento de Google esté "En producción" y no "En prueba"**: en prueba solo entran las cuentas anotadas a mano.
4. En Supabase → Autenticación: dirección del sitio `https://tuferialive.vercel.app` y vueltas permitidas a `https://tuferialive.vercel.app/**`. El proyecto de pruebas conserva las suyas (localhost y versiones de prueba de Vercel).
5. En Vercel, separar las variables:
   - **Production** → las de producción;
   - **Preview** y **Development** → las de pruebas.
   - Las de Cloudflare son iguales en las dos.
6. Cargarse como primer administrador con un `INSERT` en `platform_admins`. Se hace en el editor SQL de Supabase, sin escribir el email en el repo.
7. Publicar y probar en el celular: entrar con Google, abrir un puesto con una invitación, salir en vivo, lanzar un código y pagarlo con otra cuenta.

### 3.3 Que no se duerma

Hay que evitar que el plan gratis la pause tras una semana sin uso.

**Una tarea diaria de Vercel (Vercel Cron, gratis una vez por día) llama a `/api/despierta`**:
- hace una consulta mínima a la base de producción y no devuelve datos;
- sin la clave `CRON_SECRET` responde 401;
- `CRON_SECRET` es una variable nueva, solo en Vercel y solo del servidor.

### 3.4 Copia semanal en la compu del dueño

**Comando `npm run copia:produccion`**. Lo corre el dueño una vez por semana, no necesita instalar nada más y usa el conector de base que ya tiene el proyecto.
- **Qué guarda**:
  - todas las tablas de `public`;
  - las cuentas (`auth.users` y `auth.identities`);
  - los archivos de los buckets `tienda-fotos` y `comprobantes`.
- **Dónde**: en una carpeta con fecha **fuera del repositorio**, por ejemplo `Documentos/TuFeriaLive-copias/2026-12-20/`. Tiene datos privados (alias, direcciones, comprobantes), así que nunca va a GitHub ni a la carpeta del proyecto.
- **Qué muestra al terminar**: cuántas filas y archivos copió.

**Comando `npm run copia:restaurar`**:
- vuelca una copia sobre una base **vacía con las migraciones aplicadas**;
- se ensaya antes del piloto **con la copia de producción hecha después de la prueba de humo, restaurada en pruebas con `--vaciar`** (después se corren las pruebas de integración). Nunca se ensaya sobre producción. Pruebas nunca está vacía, y vaciarla no pierde nada, porque las pruebas crean sus propios datos: una copia que nunca se restauró no es una copia;
- `--vaciar` se rechaza en producción; restaurar sobre una base con datos sin `--vaciar` también se rechaza;
- pide confirmación escrita.

### 3.5 Que las pruebas nunca toquen producción

- Las pruebas solo leen `.env.local` (pruebas); nada carga `.env.produccion.local` salvo los comandos de producción.
- **Resguardo extra**: los ayudantes de prueba (`tests/helpers`) se niegan a correr si la dirección de Supabase que reciben es la de producción.
  - Para comparar, la dirección de producción se guarda como variable `SUPABASE_URL_PRODUCCION` en `.env.local` y en los secretos de GitHub.
  - No es secreta, pero no se escribe en el repo.

### 3.6 Después

- Actualizar CLAUDE.md: los dos proyectos, los comandos nuevos, el pendiente resuelto ("proyecto de Supabase separado") y cuándo pasar a Pro.
- Señales para pasar a pago:
  - el piloto anda y se empieza a cobrar;
  - la base pasa los 400 MB;
  - más de 150 personas conectadas a la vez;
  - una pausa inesperada.
  - Sentry y PostHog (pieza 3) ayudan a verlas.

## 4. Restricciones

- Ninguna clave en el chat ni en el repo. Las claves de servidor nunca con `NEXT_PUBLIC_`. Los archivos que las leen llevan `import "server-only"` (salvo los comandos de consola, que no corren en la app).
- Los comandos filtran cualquier dirección `postgres://…` de lo que muestran.
- Explicaciones y mensajes de los comandos en español simple.

## 5. A criterio de quien construye

- El formato de la copia (por ejemplo, un archivo por tabla en CSV o JSON más los archivos de Storage tal cual), siempre que la restauración probada funcione.
- El orden de restauración que respete las relaciones entre tablas.
- Cómo detecta `produccion:revisar` que el login con Google está prendido, si se puede sin clave de administración. Si no se puede, se revisa a mano y la guía lo dice.
