# Guía de producción (para el dueño)

Esta guía te lleva paso a paso para tener la página publicada con **su propia base de datos**, limpia y separada de la de pruebas.

Reglas de oro:
- **Nunca pegues una clave en el chat.** Las claves van solo en archivos de tu compu y en las pantallas de Vercel, Supabase y GitHub.
- La contraseña de la base tiene que ser **solo letras y números**.
- Los comandos con `--` (por ejemplo `--destino pruebas`) corrélos desde **Git Bash**. El PowerShell de Windows se "come" el `--` y el comando falla. Si igual querés usar PowerShell, usá `npx tsx scripts/produccion/restaurar.ts <carpeta> --destino pruebas --vaciar` directamente, sin `npm run`.

## Parte A. Armar producción (una sola vez)

### Paso 1. Crear el proyecto en Supabase
1. Entrá a supabase.com, **New project**.
2. Nombre: por ejemplo `tuferialive-produccion`. Región: **South America (São Paulo)**. Plan: **Free**.
3. En "Database password" poné una contraseña de **solo letras y números** y guardala en tu gestor de contraseñas.

### Paso 2. Crear `.env.produccion.local` (sin pegar nada en el chat)
1. En la carpeta del proyecto, copiá `.env.example` y llamá a la copia `.env.produccion.local`. Ese archivo no se sube a GitHub (el `.gitignore` lo ignora).
2. Completá estas líneas con los datos del proyecto **nuevo** de Supabase:
   - `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: Project Settings → API.
   - `SUPABASE_SECRET_KEY`: Project Settings → API (la clave secreta).
   - `DATABASE_URL`: botón **Connect** arriba → "Session pooler". Reemplazá `[YOUR-PASSWORD]` por tu contraseña.
3. Las de Cloudflare (`CLOUDFLARE_ACCOUNT_ID`, tokens) son las mismas que ya usás en `.env.local`.
4. Armá las tablas, permisos, buckets y tareas automáticas. En Git Bash:
   ```
   npm run db:migrate:produccion
   ```
   Te pide que escribas `produccion` para confirmar. No muestra la dirección ni la clave.

   **Regla de orden con Vercel:** una migración que *quita permisos o columnas* que el código viejo todavía usa se corre **después** de que Vercel publique el código nuevo (esperá que diga Ready en Production); si no, la app falla con un error de permiso hasta que termine la publicación. Si la migración solo agrega cosas, se corre antes. Ejemplo: la 0030 oculta columnas de los vivos, así que va después de publicar.
5. **Cada vez que corras `npm run db:migrate:produccion`, hacé enseguida `npm run copia:produccion`.** Una copia vieja no se puede restaurar sobre una base que ya tiene migraciones más nuevas (el comando se niega), así que la copia más reciente tiene que ser siempre posterior a la última migración.

### Paso 3. Login con Google
1. En Supabase (proyecto nuevo) → Authentication → Sign In / Providers → **Google**: prendelo y cargá el mismo Client ID y Client Secret que usa el proyecto de pruebas.
2. En Google Cloud Console → APIs y servicios → Credenciales → tu cliente OAuth: en "URI de redireccionamiento autorizados" **agregá** la dirección que muestra Supabase en esa misma pantalla de Google (termina en `/auth/v1/callback`). No borres la del proyecto de pruebas.
3. En Google Cloud → Pantalla de consentimiento de OAuth: revisá que el estado sea **En producción** y no "En prueba". En prueba solo entran las cuentas anotadas a mano.

### Paso 4. Direcciones permitidas
En Supabase (proyecto nuevo) → Authentication → URL Configuration:
- **Site URL**: `https://tuferialive.vercel.app`
- **Redirect URLs**: `https://tuferialive.vercel.app/**`

El proyecto de pruebas se queda con las suyas (localhost y versiones de prueba de Vercel).

### Paso 5. Variables en Vercel
En Vercel → tu proyecto → Settings → Environment Variables:
- **Production**: las claves del proyecto **nuevo** (producción).
- **Preview** y **Development**: las claves del proyecto de **pruebas**.
- Las de Cloudflare son iguales en las tres.
- Agregá `CRON_SECRET` **solo en Production**. Generala en Git Bash o PowerShell con:
  ```
  node -e "console.log(crypto.randomUUID())"
  ```
  Si te sale con guiones, sacáselos: tiene que tener **solo letras y números**. Con esta clave Vercel llama cada día (12:00 UTC) a `/api/despierta`, que hace una consulta mínima para que el plan gratis no pause la base. Sin la clave, esa dirección responde 401.

### Paso 6. Que las pruebas nunca toquen producción
1. Copiá la dirección del proyecto de producción (`https://xxxxx.supabase.co`, la de `NEXT_PUBLIC_SUPABASE_URL`).
2. Agregá en `.env.local` (el de pruebas) la línea `SUPABASE_URL_PRODUCCION=<esa dirección>`.
3. En GitHub → el repositorio → Settings → Secrets and variables → Actions → **New repository secret**: nombre `SUPABASE_URL_PRODUCCION`, valor la misma dirección.

Con eso, si alguna prueba intenta correr contra producción, se frena sola.

### Paso 7. Cargarte como primera administradora
1. Publicá (merge a `main`) y entrá a `https://tuferialive.vercel.app` con tu cuenta de Google, para que se cree tu usuario.
2. En Supabase (producción) → Authentication → Users: copiá tu **User UID** (el id, no el email).
3. En Supabase → SQL Editor, corré esto cambiando el texto por tu id:
   ```sql
   INSERT INTO public.platform_admins (user_id) VALUES ('PEGÁ-ACÁ-TU-ID');
   ```
4. Revisá que todo esté bien (Git Bash):
   ```
   npm run produccion:revisar
   ```
   Tiene que mostrar todo con ✓. (Con `npm run produccion:revisar -- --pruebas` revisa la base de pruebas.)

### Prueba de humo en el celular
Entrá con Google, abrí un puesto con una invitación, salí en vivo, lanzá un código y pagalo con otra cuenta.

### Ensayo de restauración (una vez, antes del piloto)
Una copia que nunca se restauró no es una copia. Con la copia de producción hecha después de la prueba de humo:
1. Hacé la copia (ver abajo).
2. Restaurala en la base de **pruebas** (nunca en producción) vaciándola primero. En Git Bash:
   ```
   npm run copia:restaurar -- "<carpeta de la copia>" --destino pruebas --vaciar
   ```
   Pruebas se puede vaciar sin perder nada: las pruebas automáticas crean sus propios datos.
3. Corré `npm run test:integracion` para ver que la base quedó sana.

## Parte B. Rutina semanal: la copia de seguridad

Una vez por semana, en Git Bash:
```
npm run copia:produccion
```
- Guarda todas las tablas, las cuentas y los archivos (fotos y comprobantes).
- Lo deja en tu carpeta de Documentos, en `Documentos\TuFeriaLive-copias\AAAA-MM-DD_HHmm\` (hora de Tucumán). Si intentás guardarla dentro del proyecto, se niega.
- Al terminar te dice cuántas filas y archivos copió.
- Además de la semanal, hacé una copia **cada vez que corras `npm run db:migrate:produccion`**: las copias hechas antes de una migración nueva ya no se pueden restaurar.
- **Esa carpeta tiene datos privados** (alias, direcciones, comprobantes): nunca la subas a GitHub ni la compartas.

## Parte C. Si algo se rompe

1. Creá un proyecto de Supabase **vacío** (Paso 1) y actualizá `.env.produccion.local` con sus datos.
2. Armalo con `npm run db:migrate:produccion`.
3. Restaurá la última copia (Git Bash):
   ```
   npm run copia:restaurar -- "<carpeta de la copia>" --destino produccion
   ```
   - Si la base de destino ya tiene datos, se niega. En producción **nunca** se acepta `--vaciar`.
   - Si se corta a mitad de camino mientras sube los archivos, el comando te muestra la línea exacta para seguir. Es la misma con `--solo-archivos`, que no toca la base y solo termina de subir los archivos que faltan.
4. Actualizá las variables "Production" de Vercel con el proyecto nuevo y hacé un **Redeploy** en Vercel (Deployments → los tres puntitos del último → Redeploy): sin eso la página sigue usando las claves viejas.
5. Repetí los Pasos 3 y 4 para el login.
6. Repetí el **Paso 6** con la dirección del proyecto nuevo (en `.env.local` y en el secreto de GitHub), para que las pruebas sigan sin poder tocar producción.
7. Corré `npm run produccion:revisar`.

## Cómo borrar una cuenta

La política de privacidad dice que cualquiera puede pedir que se borre su cuenta escribiendo a tuferialive@gmail.com. Cuando llegue un pedido, hacé esto, en el panel de Supabase del proyecto de **producción**. Antes de empezar, corré `npm run copia:produccion`, por si hay que volver atrás.

**1. Confirmá que escribe la dueña de la cuenta.** Respondé desde ese mismo mail y pedile el nombre de su puesto (si tiene) o el email con el que entra con Google. No borres nada por un pedido de otra persona.

**2. Mirá qué se va a borrar (importante si es feriante).** Al borrar la cuenta, la base borra **sola y para siempre**:
- su perfil, lo que sigue, sus mensajes de chat, sus reclamos y sus silencios;
- si es feriante: su puesto, sus datos privados (alias, titular, dirección), formas de entrega, productos y fotos registradas, vivos, códigos y la transmisión guardada;
- **todos los pedidos de su puesto, y también los pedidos que ella hizo como compradora**.

Eso último importa: si una compradora borra su cuenta, desaparecen también los pedidos de esa compradora **en el panel de la feriante** a la que le compró, con sus pagos. Si una feriante la usa para llevar sus cuentas, avisale antes y, si hace falta, que anote o saque captura de lo que quiera conservar. Los pedidos que la otra parte necesita no se pueden "anonimizar" desde el panel: se borran junto con la cuenta.

**3. Anotá lo que vas a borrar a mano.** Entrá a **Storage** y mirá estos dos buckets (el proyecto no los limpia solo):
- `tienda-fotos` (público): hay una carpeta por puesto. Si borrás un puesto, borrá su carpeta entera.
- `comprobantes` (privado): los comprobantes de pago que subió. Si es compradora, buscá los archivos de sus pedidos; si es feriante, los de los pedidos de su puesto. Antes de borrar la cuenta, mirá en **Table Editor → `payment_reports`** las rutas de sus comprobantes y anotalas.

**4. Borrá la cuenta.** En el panel: **Authentication → Users**, buscá el email, tocá los tres puntitos de esa fila y elegí **Delete user**. Confirmá. Al borrar la cuenta de acceso, todo lo de la lista del punto 2 se borra solo.

**5. Borrá los archivos** que anotaste en el punto 3 (Storage → el bucket → seleccioná → Delete).

**6. Revisá y contestá.** Buscá el email en **Authentication → Users** (no tiene que aparecer) y respondé al mail diciendo que la cuenta quedó borrada. Las copias de seguridad que ya hiciste todavía la tienen: cada `npm run copia:produccion` crea una carpeta nueva con fecha y no borra las anteriores. Después de borrar una cuenta, hacé una copia nueva y borrá a mano las carpetas de copias anteriores (en `Documentos/TuFeriaLive-copias/`). No restaures una copia vieja sin volver a aplicar este borrado.

Plazo sugerido: respondé dentro de los 10 días hábiles (es lo que dice la política). No dejes datos de nadie en el chat ni en mails sin necesidad.

## Límites del tiempo real (plan gratis)

El chat, los códigos y el aviso de "EN VIVO" viajan por el tiempo real de Supabase. En el plan gratis (según su documentación, revisada el 2026-12-18) los límites son:

- **200 conexiones a la vez** (personas con la app abierta mirando o en el estudio).
- **100 mensajes por segundo**.
- **2 millones de mensajes por mes**.

Ojo: cada cambio cuenta **una vez por cada persona que lo recibe**. Ejemplo: 50 personas mirando y 2 mensajes de chat por segundo = 100 por segundo, justo el tope. Por eso la cuenta de «unas 40 personas» de abajo supone **2 mensajes de chat por segundo**; con menos mensajes entra más gente.

Si te pasás, Supabase corta conexiones (la app se reconecta sola) y, si se abusa mucho, puede suspender el proyecto. Para 5–10 feriantes con pocas compradoras a la vez alcanza; el riesgo aparece con un vivo de más de unas 40 personas con el chat muy activo.

**Dónde mirar el uso**: en el panel de Supabase del proyecto de producción, **Reports → Realtime** (conexiones y mensajes).

**Qué hacer si se acerca al límite**:
- pasar al plan Pro (ver abajo), que sube los topes; o
- pasar el chat a un canal de difusión (Broadcast), que gasta menos mensajes que escuchar los cambios de la tabla. Es un cambio de programación: pedilo como tarea aparte.

## Cuándo pasar al plan Pro (25 USD/mes)

Es un botón en el mismo proyecto de Supabase, sin mudar nada. Pasá a Pro cuando:
- el piloto anda y se empieza a cobrar;
- la base pasa los **400 MB**;
- hay más de **150 personas conectadas a la vez**;
- hay una **pausa inesperada** de la base.

Pro suma copias diarias automáticas y evita que la base se pause.
