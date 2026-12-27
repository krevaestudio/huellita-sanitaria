<p align="center">
  <img src="public/ico.png" alt="Logo de Huellita Sanitaria: un caniche" width="96" height="96">
</p>

<h1 align="center">Huellita Sanitaria</h1>

<p align="center">
  La historia clínica compartida de tus mascotas: documentos, medicación, análisis y estudios pendientes en un solo lugar.
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/licencia-AGPL--3.0--or--later-blue" alt="Licencia: AGPL-3.0-or-later"></a>
</p>

<p align="center"><a href="README.en.md">English</a> · <strong>Español</strong></p>

---

## Contenido

- [Acerca de](#acerca-de)
- [Ediciones](#ediciones)
- [Funcionalidades](#funcionalidades)
- [Refugios y rescatistas](#refugios-y-rescatistas)
- [Tecnologías](#tecnologías)
- [Inicio rápido (local)](#inicio-rápido-local)
- [Variables de entorno](#variables-de-entorno)
- [Roles](#roles)
- [Modos de registro](#modos-de-registro)
- [Donaciones](#donaciones)
- [Publicación (Supabase + Vercel)](#publicación-supabase--vercel)
- [Scripts y pruebas](#scripts-y-pruebas)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Tu cuenta](#tu-cuenta)
- [Seguridad y privacidad](#seguridad-y-privacidad)
- [Licencia y copias](#licencia-y-copias)
- [Cómo contribuir](#cómo-contribuir)
- [Créditos](#créditos)

## Acerca de

Huellita Sanitaria nació para cuidar a Duque, un caniche toy que pasó sus últimos años con la
salud delicada. Lo cuidábamos entre dos personas y los análisis, las recetas y los cambios de dosis
se perdían entre mensajes, fotos y papeles. Armamos una libreta compartida para tener toda su
historia en un solo lugar y saber, en cada visita al veterinario, qué había pasado y qué tocaba
hacer.

Duque ya no está, pero lo que aprendimos cuidándolo puede servirle a otras personas que están
pasando por lo mismo. Por eso el código es abierto: cualquiera puede instalar su propia copia con
su propia base de datos. Sin suscripciones, sin pagos obligatorios, sin recopilación de datos.

<p align="center">
  <img src="public/duque.webp" alt="Duque, un caniche toy blanco, durmiendo acurrucado sobre una manta" width="240">
</p>

> *Para Duque, que nos enseñó el verdadero significado del amor puro y a cuidar con paciencia.*

## Ediciones

El código tiene dos ediciones, cada una en su propia rama. Elegí cuál copiar según quién la va a usar.

| Edición | Rama | Para quién | Qué trae |
| --- | --- | --- | --- |
| **Personas** | `main` | Personas y familias que cuidan a sus mascotas. | Todo lo de [Funcionalidades](#funcionalidades). |
| **Refugios y rescatistas** | `shelters` | Una instalación compartida por refugios, rescatistas y personas. | Todo lo de `main`, más organizaciones con su equipo, listado de muchos animales, adopciones y un enlace para donar propio de cada refugio ([guía](https://github.com/krevaestudio/huellita-sanitaria/blob/shelters/README.md#refugios-y-rescatistas)). |

La edición para refugios **suma** funciones y no reemplaza a las cuentas personales. En la misma
instalación se puede registrar un refugio con todo su equipo y también una persona que cuida a su
caniche con su pareja.

Para copiar una edición, cloná su rama:

```bash
git clone --branch main https://github.com/krevaestudio/huellita-sanitaria      # personas
git clone --branch shelters https://github.com/krevaestudio/huellita-sanitaria  # refugios y rescatistas
```

Los cambios de `main` se pasan siempre a `shelters`, nunca al revés.

## Funcionalidades

| Sección | Qué podés hacer |
| --- | --- |
| **Documentos** | Subir PDF e imágenes (análisis, recetas, estudios por imágenes) a un almacenamiento privado, con vista previa, datos, edición y borrado. |
| **Medicación** | Registrar dosis y frecuencia, con todo el historial de cambios y un estado (activo, en pausa, suspendido o finalizado). |
| **Análisis** | Ver los últimos resultados por panel, con los valores fuera de rango marcados y cuánto se alejan de la referencia, la diferencia con el análisis anterior, y la evolución de cada análisis en el tiempo. |
| **Estudios pendientes** | Anotar los estudios que pidió el veterinario y marcarlos como realizados o cancelados. |
| **Lectura de análisis en PDF, sin IA** | Desde un PDF de laboratorio, Huellita lee el texto en tu propio servidor (valor, unidad, referencia, método y fecha), llena una vista previa editable y calcula si cada valor está bajo, normal o alto. Reconoce las tablas habituales de los laboratorios y las listas "Nombre: valor". No lee PDF escaneados ni fotos. |
| **Extracción con IA, sin APIs pagas (opción avanzada)** | Para fotos, escaneos o formatos que el lector no conoce: copiás unas instrucciones, las pegás junto con el archivo en el chat de IA que ya usás, pegás la respuesta, revisás la misma vista previa y confirmás. La aplicación nunca envía nada a un servicio de IA. |
| **Varias mascotas** | Perros, gatos, aves, conejos, roedores, hurones, reptiles y otras especies. |
| **Cuidadores** | Invitar a otras personas a cuidar la misma mascota con un enlace de invitación. Quien crea la mascota es su dueño (ver [Roles](#roles)). |
| **Cuentas** | Registro e inicio de sesión con correo y contraseña, recuperación y cambio de contraseña, y verificación en dos pasos opcional con una app de autenticación (ver [Tu cuenta](#tu-cuenta)). |
| **Idiomas** | Español e inglés, según la instalación. |

La interfaz está pensada primero para el celular.

## Refugios y rescatistas

Lo que agrega esta edición (rama `shelters`). Las cuentas y las mascotas personales funcionan igual
que en la edición **Personas**.

### Puesta en marcha

1. **Publicá la rama `shelters`** como se explica en [Publicación](#publicación-supabase--vercel).
   Si tu repositorio también tiene `main`, Vercel publica esa por defecto: cambiá la rama en
   Settings → Environments → Production → *Branch Tracking*.
2. **Creá tu cuenta y nombrate administrador de la plataforma** con el SQL de
   [Donaciones](#donaciones).
3. **Abrí el registro** (modo `open`, ver [Modos de registro](#modos-de-registro)). Las instalaciones
   nuevas empiezan en `invite_only`, y así ni un refugio nuevo ni su equipo pueden crear sus cuentas.
4. **El refugio crea su organización** desde el menú: **Organizaciones → Crear una organización**.
   Puede hacerlo cualquier persona con cuenta, y queda como su primer administrador.
5. **Aprobala** en **Mi cuenta → Revisar organizaciones** (`/administracion/organizaciones`). Mientras
   está pendiente, el refugio puede invitar a su equipo, pero no agregar animales.

### Funciones

| Sección | Qué podés hacer |
| --- | --- |
| **Equipo** | Invitar personas con un rol, cambiarlo o quitarlas. Cada enlace sirve una sola vez, vence a los 7 días y se puede revocar. |
| **Animales** | Ver todos los animales de la organización, buscarlos por nombre o microchip y filtrarlos por estado: disponible, en tránsito o adoptado. Cada uno tiene su fecha de ingreso y la misma historia clínica que una mascota personal. |
| **Adopciones** | Pasar un animal a la cuenta de quien lo adopta, con todo su historial (ver [Adopciones](#adopciones)). |
| **Página pública** | Publicar una página con el banner, los animales en adopción y el contacto del refugio, y otra para compartir cuando pide donaciones (ver [Página pública](#página-pública)). |
| **Enlace de donación** | Guardar un enlace o un alias bancario del refugio. Lo ve el equipo y, si la página pública está publicada, cualquier persona. La plataforma no registra esas donaciones. |
| **Almacenamiento** | Cada organización tiene un límite para los documentos y las fotos de sus animales: 1 GB por defecto. Lo cambia la administración de la plataforma, entre 1 MB y 10 TB. Las mascotas personales no tienen este límite. |

### Roles de la organización

| Acción | Administrador | Veterinario | Voluntario |
| --- | --- | --- | --- |
| Agregar animales, ver y editar su ficha y su historia clínica | Sí | Sí | Sí |
| Elegir qué animales se ven en la página pública, con su foto | Sí | Sí | Sí |
| Eliminar registros y documentos (con sus archivos) | Sí | Sí | Sí |
| Dar un animal en adopción | Sí | No | No |
| Eliminar un animal (con todos sus documentos y registros) | Sí | No | No |
| Ver el historial de cambios de un animal | Sí | No | No |
| Gestionar el equipo, las invitaciones, la página pública y el enlace de donación | Sí | No | No |
| Salir de la organización | Si queda otro administrador | Sí | Sí |

- Los animales de una organización no tienen dueño ni cuidadores personales: accede todo el equipo.
- La lista del equipo no muestra los correos de sus integrantes. Los administradores sí ven, en el
  historial de cambios de cada animal, el correo de quien hizo cada cambio.
- **En `invite_only`, la invitación a un equipo no permite crear una cuenta.** La persona invitada
  necesita tener una. Los enlaces de adopción sí lo permiten.
- Si se borra la cuenta del último administrador, pasa a serlo el integrante más antiguo.
- Al rechazar una organización, su equipo conserva los animales que ya tenía, pero no puede agregar más.

### Página pública

Cada refugio aprobado puede tener su página, que se ve sin cuenta:

| Dirección | Qué muestra |
| --- | --- |
| `/refugios/<dirección>` | Banner, nombre, descripción, [animales en adopción](#animales-en-adopción), donación, WhatsApp, Instagram y dirección. |
| `/refugios/<dirección>/donar` | Solo cómo donar: es la que conviene compartir. Existe si hay un enlace de donación guardado. |

1. Un administrador entra a la organización y elige **Editar la página pública**.
2. Guarda la dirección de la página y los datos que quiera mostrar. Todos son opcionales, menos la
   dirección de la página.
3. Si quiere, sube su banner. La app lo recorta a 1500 × 500 píxeles y le quita los datos ocultos de la
   foto, como el lugar donde se sacó. Sin banner propio se ve el de Huellita.
4. Elige **Publicar la página**. Hasta ese momento no la ve nadie de afuera, y puede dejar de
   publicarla cuando quiera.

- **Quien cuida animales en su casa** puede poner solo la zona o dejar la dirección vacía: lo que se
  publica lo ve cualquiera.
- La página no muestra el equipo ni ningún correo.
- Si la administración de la plataforma rechaza la organización, su página deja de verse.

#### Animales en adopción

Ningún animal aparece solo: el equipo elige cuáles se muestran.

1. Cualquier persona del equipo abre la página de edición del animal y va a **Página pública**.
2. Si quiere, sube una foto y escribe un texto de hasta 300 caracteres.
3. Marca **Mostrar en la página pública** y guarda. Se ve cuando la página está publicada.

| Se publica | Nunca se publica |
| --- | --- |
| Nombre, especie, raza, sexo, edad, peso, estado, foto y texto | Notas, microchip, fecha de ingreso, historia clínica y documentos |

- **Solo los animales de una organización pueden tener foto**, no las mascotas personales. Hay una por
  animal: el navegador la achica a 1000 píxeles como máximo antes de subirla y le quita los datos
  ocultos, como el lugar donde se sacó. Ocupa 512 KB como mucho y cuenta para el límite de
  almacenamiento.
- Cada animal tiene un botón para preguntar por él, por WhatsApp o, si el refugio no lo cargó, por
  Instagram.
- Un animal marcado como adoptado deja de verse. Si se adopta [por enlace](#adopciones), además se
  borran su foto y su texto.
- La página muestra los 200 animales más recientes.

#### Un subdominio por refugio (opcional)

Con un dominio propio, cada refugio puede tener su dirección, `elrefugio.tudominio.org`, y
`elrefugio.tudominio.org/donar` para pedir donaciones. Las de `/refugios/…` siguen funcionando.

1. **Agregá los dominios en Vercel** (Settings → Domains): `tudominio.org` y `*.tudominio.org`. El
   segundo pide que el dominio use los
   [servidores de nombres de Vercel](https://vercel.com/docs/platforms/multi-tenant-platforms/quickstart).
   Si ya lo usás para correo, copiá antes sus registros DNS.
2. **Configurá las variables** `NEXT_PUBLIC_SITE_URL=https://tudominio.org` y
   `NEXT_PUBLIC_SHELTERS_DOMAIN=tudominio.org`, y volvé a publicar la app.

Desde entonces, cada refugio tiene su subdominio apenas publica su página, sin configurar nada más. En
el subdominio solo están esas dos páginas: el equipo inicia sesión siempre en el dominio principal.

**Para probarlo sin tener un dominio**, en tu computadora:

```bash
NEXT_PUBLIC_SHELTERS_DOMAIN=localhost:3000 pnpm dev
# y abrí http://elrefugio.localhost:3000
```

### Adopciones

1. Un administrador abre la página de edición del animal y, en **Dar en adopción**, crea un enlace.
   Sirve una sola vez, vence a los 7 días y se puede revocar.
2. Quien adopta abre el enlace e inicia sesión o crea una cuenta. Antes de aceptar ve qué animal es,
   qué refugio lo entrega y qué podrá seguir viendo ese refugio.
3. Al aceptar, el animal pasa a su cuenta con sus documentos, medicación, estudios y microchip. La
   app no tiene una forma de deshacerlo.

Después de la adopción:

| Quién | Qué puede hacer |
| --- | --- |
| **Quien adoptó** | Es el dueño, con todo lo que eso incluye (ver [Roles](#roles)). Puede quitarle el acceso al refugio desde la página de edición; una vez quitado, no se puede volver a dar. |
| **El equipo del refugio** | Sigue viendo la ficha y el historial, también lo que se agregue después, sin poder cambiar nada. No ve el nombre ni el correo de quien adoptó, solo el identificador interno de su cuenta. |

En el historial de cambios que recibe quien adoptó, el nombre del refugio reemplaza a los correos
del equipo. Si un administrador deja de serlo, sus enlaces de adopción pendientes se revocan.

### Privacidad entre organizaciones

Cada equipo accede solo a los animales de su organización. La administración de la plataforma ve el
nombre, el estado y el almacenamiento de cada una, pero no sus animales ni sus documentos. Estas reglas
viven en la base de datos (migraciones `0016`, `0017` y `0021` a `0026`), así que no se pueden saltar
desde la API. Sin una cuenta ni un enlace de invitación o adopción, solo se ve la
[página pública](#página-pública) que el refugio publicó.

## Tecnologías

| Capa | Tecnología |
| --- | --- |
| Framework | [Next.js](https://nextjs.org) 16.4 (App Router, Cache Components), React 19.3, TypeScript 5 |
| Estilos | Tailwind CSS 4, íconos de [lucide-react](https://lucide.dev) |
| Backend | [Supabase](https://supabase.com): Postgres con seguridad por fila (RLS), Auth y Storage |
| Pruebas | Vitest 5 (unitarias), pgTAP con `supabase test db` (base de datos y RLS) |
| Herramientas | pnpm 11, ESLint 9, Supabase CLI 3.6 |

## Inicio rápido (local)

**Requisitos:** Node.js 24 (la versión con la que se desarrolla el proyecto), pnpm 11 y Docker en
ejecución (para Supabase local).

1. **Instalá las dependencias**

   ```bash
   pnpm install
   ```

2. **Iniciá Supabase local.** Aplica todas las migraciones de `supabase/migrations/`.

   ```bash
   pnpm db:start
   ```

3. **Obtené la URL local y la clave publicable**

   ```bash
   npx supabase status -o env
   ```

   Usá `API_URL` y `PUBLISHABLE_KEY` de la salida. Nunca pongas `SECRET_KEY` ni
   `SERVICE_ROLE_KEY` en la aplicación.

4. **Creá `.env.local`** en la raíz del repositorio (git lo ignora) con:

   ```bash
   NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_tu_clave_local
   ```

5. **Ejecutá la aplicación**

   ```bash
   pnpm dev
   ```

6. **Abrí <http://localhost:3000>**, elegí *Crear cuenta*, registrate y agregá tu primera mascota.
   En local también se pide confirmar el correo: el mensaje llega a Mailpit
   (<http://127.0.0.1:54324>); abrí el enlace y luego iniciá sesión. La contraseña necesita al
   menos 10 caracteres, con mayúsculas, minúsculas y un número. Supabase Studio está en
   <http://127.0.0.1:54323>.

Detené Supabase con `pnpm db:stop`. `pnpm db:reset` recrea la base local y vuelve a aplicar las
migraciones (se borran los datos locales).

## Variables de entorno

| Variable | Obligatoria | Descripción |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Sí | URL de la API de Supabase. En local: `API_URL` de `supabase status`. En la nube: la URL del proyecto en la configuración de Supabase. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Sí | Clave publicable de Supabase (`sb_publishable_…`), en las claves de API del proyecto. |
| `NEXT_PUBLIC_APP_LOCALE` | No | Idioma de la interfaz: `es` o `en`. Por defecto: `es`. |
| `NEXT_PUBLIC_SOURCE_URL` | No | URL pública del código fuente de *tu* instalación, enlazada desde la página Acerca de. Debe empezar con `http://` o `https://`. Por defecto: el repositorio original. Configurala si usás una versión modificada. |
| `NEXT_PUBLIC_SITE_URL` | En producción, sí | Origen público de tu app, por ejemplo `https://tu-app.vercel.app`, con el que se arman los enlaces de invitación. Debe ser un origen `http(s)` sin ruta; la barra final se ignora. Sin valor o inválida: los enlaces usan los encabezados `Host`/`X-Forwarded-*` del pedido. |
| `NEXT_PUBLIC_SHELTERS_DOMAIN` | No | Dominio de los subdominios de los refugios, sin `https://`, por ejemplo `tudominio.org` (ver [Un subdominio por refugio](#un-subdominio-por-refugio-opcional)). Sin valor o inválida: las páginas están solo en `/refugios/<dirección>`. |
| `NEXT_PUBLIC_APP_TIME_ZONE` | No | Zona horaria IANA para "hoy" (tratamientos vigentes, fechas), por ejemplo `America/Mexico_City`. Sin valor o inválida: `America/Argentina/Buenos_Aires`. |
| `NEXT_PUBLIC_DONATE_URL` | No | Enlace para donar a *tu* instalación (Cafecito, Mercado Pago, Ko-fi…), que activa la página pública de donaciones (ver [Donaciones](#donaciones)). Debe empezar con `http://` o `https://`. Sin valor o inválida: no hay página ni enlace para donar. |
| `NEXT_PUBLIC_DONATE_CVU` | No | CVU de *tu* instalación (22 dígitos, con o sin espacios). `/donar` lo muestra con un botón para copiarlo. Con el CVU o con `NEXT_PUBLIC_DONATE_URL` se activa la página de donaciones. Sin valor o inválido: no se muestra. |
| `NEXT_PUBLIC_DONATE_HOLDER` | No | Nombre del titular del CVU, que `/donar` muestra junto al número. |
| `NEXT_PUBLIC_SHOW_LANDING` | No | Muestra una página de presentación en `/` a quien visita sin haber iniciado sesión. Solo el valor exacto `true` la activa. Sin valor o con cualquier otro: las instalaciones conservan el inicio normal y `/` lleva a iniciar sesión. Quien ya inició sesión siempre ve su panel. |

Los valores `NEXT_PUBLIC_*` se incluyen al compilar: volvé a compilar o publicar después de
cambiarlos. Los dos valores de Supabase pueden estar en el navegador porque la seguridad por fila
controla el acceso. La aplicación nunca usa una clave secreta ni de servicio; no agregues ninguna.

## Roles

Cada mascota tiene un **dueño** (quien la creó) y puede tener **cuidadores** (personas invitadas). Los
animales de un refugio siguen los [roles de la organización](#roles-de-la-organización).

| Acción | Dueño | Cuidador |
| --- | --- | --- |
| Ver y editar la mascota y su historia clínica (documentos, medicación, análisis) | Sí | Sí |
| Crear, ver y revocar enlaces de invitación | Sí | No |
| Quitar cuidadores | Sí | No |
| Transferir la titularidad a otro cuidador | Sí | No |
| Eliminar registros y documentos (con sus archivos) | Sí | Sí |
| Eliminar la mascota (con todos sus documentos y registros) | Sí | No |
| Ver el historial de cambios | Sí | No |
| Dejar la mascota | Primero debe transferir la titularidad | Sí |

Todo se gestiona desde la página de edición de la mascota. Las reglas viven en la base de datos
(migración `0009`): las funciones `remove_pet_member`, `leave_pet`, `transfer_pet_ownership` y
`revoke_pet_invite` comprueban el rol, así que no se pueden saltar desde la API. En las mascotas
que existían antes de `0009`, el primer cuidador registrado pasó a ser el dueño. Si se borra la
cuenta del dueño, el cuidador más antiguo pasa a serlo.

Cada persona carga su nombre en **Mi cuenta**, o al crear o aceptar una invitación si todavía no lo
hizo. En la lista de personas con acceso, todos ven el nombre y el rol de cada una. El dueño ve
también el email de cada cuidador, para distinguirlos antes de transferir la titularidad o quitar a
alguien; los cuidadores no ven los emails de las demás personas (función `list_pet_members`,
migraciones `0013` y `0029`).

Ojo: un cuidador puede editar **y eliminar** cualquier registro o documento de la mascota (y su
archivo). Invita solo a personas de confianza.

### Historial de cambios

La base de datos registra quién agregó, editó o borró cada registro de la mascota: sus datos,
documentos, medicamentos y dosis, pedidos de estudio, resultados, diagnósticos y análisis con IA.
Por ejemplo: "Caro borró el documento «Análisis de marzo»". El dueño lo ve desde la página de
edición de la mascota, en **Ver historial de cambios** (los últimos 200 cambios).

- Lo escriben triggers de la base (migración `0011`): ninguna cuenta, ni siquiera la del dueño,
  puede agregar, editar ni borrar entradas, y los cuidadores no pueden leerlas.
- Cada entrada guarda el nombre de quien hizo el cambio (su nombre de cuidador o, si no tiene, el
  email de su cuenta) y el nombre del registro, así se sigue leyendo aunque después se borren.
- Lo que se borra en cascada (por ejemplo, los resultados de un documento borrado) queda cubierto
  por la entrada del registro principal. Si se elimina la mascota, se elimina también su historial.

## Modos de registro

| Modo | Quién puede crear una cuenta |
| --- | --- |
| `open` | Cualquier persona que llegue a tu URL. |
| `invite_only` | Solo quien abre un enlace de invitación válido (sin usar, sin revocar y sin vencer) y se registra desde él. **Excepción:** mientras la instalación no tenga ninguna cuenta, la primera persona puede registrarse sin invitación (para crear tu propia cuenta). Si ese registro falla (por ejemplo, porque no se pudo enviar el correo), espera un minuto antes de reintentarlo: hasta entonces se rechaza como si faltara la invitación. |

El modo se guarda en la base de datos (`public.app_settings`, migraciones `0007`, `0008`, `0009`, `0018` y
`0019`). Las instalaciones nuevas empiezan en `invite_only`. Supabase Auth lo
hace cumplir con el hook de Postgres `public.hook_before_user_created` ("before user created"),
así que las llamadas directas a la API de Auth no pueden saltarlo. Cambialo con SQL (editor SQL
de Supabase, o `psql` en local):

```sql
update public.app_settings set signup_mode = 'invite_only';
-- para volver a abrirlo:
update public.app_settings set signup_mode = 'open';
```

En `invite_only`, la página de registro muestra un aviso de "solo con invitación" salvo que la
hayas abierto desde un enlace de invitación. La invitación se acepta después de iniciar sesión,
como siempre.

- **Cada enlace de invitación permite crear una sola cuenta nueva.** El hook anota el enlace en
  `public.pet_invite_signups` al registrar la cuenta, así que un segundo registro con el mismo
  enlace se rechaza (aunque la invitación todavía no se haya aceptado, y aunque la cuenta cambie
  sus metadatos). Si ese registro falla y la cuenta no llega a crearse, el enlace vuelve a servir
  al cabo de un minuto.
- **Si falta la fila de configuración, el registro queda cerrado** (se comporta como
  `invite_only`). La fila no se puede borrar.
- **Usuarios creados por la persona administradora** (`auth.admin.createUser`, o "Add user" en el
  panel de Supabase) también pasan por el hook: en `invite_only`, incluye `invite_token` (de una
  invitación válida) en los metadatos del usuario, o cambiá el modo a `open` mientras los creás y
  volvé a `invite_only` después.
- Las variables `NEXT_PUBLIC_*` relacionadas (`NEXT_PUBLIC_SITE_URL` para los enlaces de
  invitación, `NEXT_PUBLIC_APP_TIME_ZONE`) se aplican al compilar: volvé a compilar o publicar
  después de cambiarlas. El modo de registro, en cambio, se lee de la base y cambia al instante.

**Correo de confirmación.** El enlace del correo lleva a la ruta `/autenticacion/confirmar` de la app, que
muestra un botón. Al pulsarlo, el servidor verifica el código (`verifyOtp` con `token_hash`) y te
lleva a donde ibas (por ejemplo, a la invitación). Funciona desde cualquier navegador, y abrir el
enlace no lo gasta: los antivirus de correo y las vistas previas también abren enlaces.

- **Local:** la plantilla está en `supabase/templates/confirmation.html` y se activa en
  `supabase/config.jsonc` (`auth.email.template.confirmation`). Las URL de la app en
  `additional_redirect_urls` deben coincidir con el puerto que uses. El límite local de correos es
  30 por hora (`auth.rate_limit.email_sent`).
- **Supabase en la nube:** en Authentication → Emails → *Confirm signup*, reemplazá el enlace por
  `{{ .SiteURL }}/autenticacion/confirmar?token_hash={{ .TokenHash }}&type=email&next={{ .RedirectTo }}` (o
  copiá la plantilla), y agregá `https://tu-dominio/**` a las Redirect URLs. El enlace se arma con
  la *Site URL*, así que funciona aunque Supabase rechace la redirección; `next` solo indica a qué
  página ir después. El límite de correos de la nube se
  configura en el panel (con tu SMTP propio).

**Activá el hook:**

- **Local:** ya está activado en `supabase/config.jsonc` (`auth.hook.before_user_created`).
  Reinicia el entorno (`pnpm db:stop && pnpm db:start`) si lo iniciaste antes de este cambio.
- **Supabase en la nube:** después de aplicar las migraciones, andá a Authentication → Hooks,
  agregá un hook *Before User Created*, elegí *Postgres* y seleccioná la función
  `public.hook_before_user_created`. Sin el hook, el registro queda abierto diga lo que diga el
  modo.

## Donaciones

Si configurás `NEXT_PUBLIC_DONATE_CVU` (con `NEXT_PUBLIC_DONATE_HOLDER` para el nombre del titular)
o `NEXT_PUBLIC_DONATE_URL`, la instalación tiene una página pública `/donar` (enlazada desde Acerca
de): explica a dónde va el dinero, muestra el CVU y su titular con un botón para copiarlo, lleva al
enlace para donar si lo hay y muestra quiénes donaron. Alcanza con uno de los dos, el CVU o el enlace.
Las donaciones llegan a *tu* cuenta; el reparto que muestra la página (70 % para un refugio o un
animal que necesite recaudar dinero, 30 % para el desarrollo y el mantenimiento del proyecto) lo
hacés vos por fuera de la app. Sin CVU ni enlace, la página no existe. Las donaciones se cargan a
mano, no hay formulario público ni pagos integrados.

La lista de donantes se carga a mano. Solo la escriben los **administradores de la plataforma**
(migraciones `0014` y `0015`), desde **Mi cuenta → Administrar donaciones** (`/administracion/donaciones`);
cualquiera puede leerla, incluso sin iniciar sesión. Dejá el nombre vacío salvo que la persona
haya aceptado mostrarlo: aparece como "Anónimo". La lista pública no muestra quién cargó cada
entrada.

No hay pantalla para nombrar administradores: se hace con SQL (editor SQL de Supabase, o `psql` en
local). Si la cuenta tiene activada la verificación en dos pasos, solo actúa como administradora
cuando inició sesión con el código.

```sql
insert into public.platform_admins (user_id)
  select id from auth.users where email = 'tu@correo.org';
-- para quitar el rol:
delete from public.platform_admins
  where user_id = (select id from auth.users where email = 'tu@correo.org');
```

## Publicación (Supabase + Vercel)

### 1. Creá el proyecto de Supabase

Creá un proyecto en [supabase.com](https://supabase.com) y anotá su URL y su clave publicable.

### 2. Aplicá las migraciones

Elegí una opción:

| Opción | Cómo |
| --- | --- |
| **CLI (recomendada)** | `npx supabase link --project-ref <tu-project-ref>` y luego `npx supabase db push` |
| **Editor SQL** | Ejecutá cada archivo de `supabase/migrations/` en el orden de su número (faltan algunos números: es intencional). |

Las migraciones crean las tablas, las políticas de RLS, el bucket privado `documents`, los
buckets públicos `organization-banners` y `animal-photos` (los banners y las fotos de las páginas de los
refugios) y la configuración del modo de registro con la función de su hook.

También dan los permisos de la API sobre cada tabla. Desde mayo de 2026, los proyectos nuevos de
Supabase ya no los dan solos, así que no hace falta activar *Automatically expose new tables*. Si
agregás una tabla, quitale y dale sus permisos en la misma migración que la crea, como hacen las
demás: el stack local todavía los da solo y no te avisaría si faltan.

### 3. Configurá Auth

En Authentication → URL Configuration:

- **Site URL:** tu URL de producción, por ejemplo `https://tu-app.vercel.app`. Los correos de
  confirmación llevan a esa dirección.
- **Redirect URLs:** agregá `https://tu-dominio/**` (y lo mismo para las URL de vista previa, si
  las usás). Cambiá también la plantilla *Confirm signup* (ver
  [Modos de registro](#modos-de-registro)).

**Decidí si el registro queda abierto.** En el modo `open`, *cualquier persona que
llegue a tu URL puede crear una cuenta*. Solo verá las mascotas que cree o a las que la inviten,
pero usará tu base de datos y tu almacenamiento. Para una instalación privada, cambiá a
`invite_only` y activá el hook antes de crear tu cuenta: la primera cuenta puede registrarse sin
invitación (ver [Modos de registro](#modos-de-registro)): las
personas que invites podrán registrarse desde su enlace. Para cerrar el registro por completo,
desactivá el registro de usuarios nuevos en la configuración de Auth de Supabase.

En la nube, Supabase pide confirmar el correo por defecto: cada persona nueva debe abrir el enlace
del correo antes de iniciar sesión.

**Lista de seguridad de Auth para producción.** `supabase/config.jsonc` solo aplica al stack
local; en un proyecto en la nube revisá esto a mano (Authentication → Providers → Email,
Policies/Attack Protection y URL Configuration):

- [ ] **Contraseñas:** mínimo 10 caracteres con minúsculas, mayúsculas y números (igual que el
      formulario de registro de la app).
- [ ] **Cambio seguro de contraseña** (*Secure password change*) activado: pide reautenticarse
      para cambiarla.
- [ ] **Contraseña actual al cambiarla** (*Require current password when updating*) activado:
      la página *Mi cuenta* siempre la pide.
- [ ] **Verificación en dos pasos con app de autenticación** (Authentication → Multi-Factor →
      *TOTP*) activada para inscribir y verificar.
- [ ] **Confirmación de correo** (*Confirm email*) activada.
- [ ] **Protección contra contraseñas filtradas** (*Leaked password protection*, HaveIBeenPwned)
      activada, si tu plan la incluye.
- [ ] **CAPTCHA: dejalo desactivado.** La app todavía no envía el código del CAPTCHA, así que si lo
      activás nadie puede registrarse ni iniciar sesión. Tené en cuenta que la app llama a Auth desde
      el servidor: los límites de intentos de Supabase *y* el límite propio de la app se cuentan por
      la IP del servidor, compartida por todas las personas, así que alguien que abuse del
      formulario puede agotar el límite para todos.
- [ ] **Site URL** y **Redirect URLs** con tu dominio real (sin `localhost`).
- [ ] **`NEXT_PUBLIC_SITE_URL`** configurada en Vercel con ese mismo origen (obligatoria en
      producción: sin ella, los enlaces de invitación y de confirmación dependen de los encabezados
      del pedido).
- [ ] **Modo de registro:** las instalaciones nuevas empiezan en `invite_only`. Si lo abriste para
      crear cuentas, cerralo en el editor SQL:
      `update public.app_settings set signup_mode = 'invite_only';`
- [ ] **SMTP propio, antes de invitar a otras personas.** El correo integrado de Supabase solo
      envía a los miembros del equipo de tu organización en Supabase, con un límite de 2 por hora.
      Además, los proyectos gratuitos creados desde junio de 2026 no pueden cambiar las plantillas
      de correo sin un SMTP propio, y la app necesita las suyas.
- [ ] **Plantilla *Confirm signup*** con el enlace basado en `{{ .SiteURL }}` (ver
      [Modos de registro](#modos-de-registro)).
- [ ] **Plantilla *Reset password*** con el enlace
      `{{ .SiteURL }}/autenticacion/confirmar?token_hash={{ .TokenHash }}&type=recovery&next=/nueva-contrasena`
      (o copiá `supabase/templates/recovery.html`), y plantilla *Reauthentication* con el código
      `{{ .Token }}` (o copiá `supabase/templates/reauthentication.html`).
- [ ] Rotación de *refresh tokens* activada (viene así por defecto).

### 4. Publicá en Vercel

1. Importá el repositorio en [Vercel](https://vercel.com/new). La configuración por defecto de
   Next.js funciona tal cual.
2. Agregá `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, además de
   `NEXT_PUBLIC_SITE_URL` (obligatoria en producción) y, si querés, `NEXT_PUBLIC_APP_LOCALE`,
   `NEXT_PUBLIC_APP_TIME_ZONE` y `NEXT_PUBLIC_SOURCE_URL`.
3. Publicá.

### 5. Primer inicio de sesión

Abrí tu URL, creá una cuenta, confirmá el correo, iniciá sesión y agregá tu primera mascota. Para
compartirla, abrí la página de edición de la mascota y creá un enlace de invitación.

## Scripts y pruebas

| Comando | Qué hace |
| --- | --- |
| `pnpm dev` | Servidor de desarrollo en <http://localhost:3000>. |
| `pnpm build` | Compilación de producción. |
| `pnpm start` | Sirve la compilación de producción. |
| `pnpm lint` | ESLint. |
| `pnpm test` | Pruebas unitarias con Vitest (`src/**/*.test.ts`). |
| `pnpm db:start` | Inicia Supabase local (Docker). |
| `pnpm db:stop` | Detiene Supabase local. |
| `pnpm db:reset` | Recrea la base local y vuelve a aplicar las migraciones. |
| `pnpm db:test` | Pruebas de base de datos con pgTAP (`supabase/tests/`): aislamiento por RLS, creación de mascotas, invitaciones, modos de registro, historial de cambios. Requiere `pnpm db:start`. |

Antes de abrir un pull request:

```bash
pnpm test && pnpm db:test && pnpm lint && pnpm build
```

## Estructura del proyecto

```text
src/
  app/
    (app)/          sección con sesión: inicio, documentos, medicación, estudios, mascotas, organizaciones
    acerca-de/      página pública Acerca de (licencia y enlaces al código)
    refugios/       página pública de cada refugio y su página para donar
    iniciar-sesion/ crear-cuenta/ invitacion/ invitacion-organizacion/ adopcion/
  lib/
    supabase/       clientes de navegador y servidor, validación de variables, tipos de la base
    i18n/           todos los textos de la interfaz (es, en)
    extraction/     lector de PDF (pdf/), instrucciones para la IA, lectura tolerante de la respuesta, validación
    medications/ studies/ documents/ pets/ auth/ organizations/
  proxy.ts          renueva la sesión de Supabase y protege las rutas privadas
supabase/
  migrations/       esquema, políticas de RLS y de almacenamiento (en orden)
  tests/            pruebas de base de datos con pgTAP
  config.jsonc      Supabase local
public/             logo (ico.png), foto de Duque (duque.webp) y banner de los refugios (banner-refugio.png)
```

## Tu cuenta

Desde el menú de arriba a la derecha, **Mi cuenta** permite:

- **Cambiar la contraseña.** Pide la contraseña actual. Si iniciaste sesión hace más de un día,
  también pide un código que llega por correo.
- **Activar la verificación en dos pasos.** Escaneás un código QR con una app de autenticación
  (Google Authenticator, Aegis, 1Password…) y confirmás con el primer código. Desde entonces, al
  iniciar sesión se pide la contraseña y el código de la app. Se puede desactivar desde la misma
  página.

**Olvidé mi contraseña.** En la pantalla de inicio de sesión, *¿Olvidaste tu contraseña?* envía
un enlace por correo para elegir una nueva. Si la cuenta tiene verificación en dos pasos, también
se pide el código.

**Perdí la app de autenticación.** No hay códigos de respaldo: quien administra la instalación
puede quitar el factor desde Supabase (Authentication → Users → la persona → borrar el factor),
o en el editor SQL:

```sql
delete from auth.mfa_factors
where user_id = (select id from auth.users where email = 'persona@ejemplo.com');
```

## Seguridad y privacidad

- **Seguridad por fila según la mascota.** Cada tabla está limitada a las mascotas de las que
  formas parte; otras personas no pueden ver ni cambiar tus datos.
- **Almacenamiento privado.** Los documentos se guardan en un bucket privado con las mismas reglas.
  Solo son públicos los banners y las fotos que un refugio sube para su página.
- **Archivos verificados.** Al subir un documento, el servidor lee los primeros bytes y comprueba
  que el contenido coincida con el tipo declarado (PDF, JPG, PNG, WEBP o HEIC); si no, borra el
  archivo. La vista previa de PDF se muestra en un `iframe` sin `sandbox`, porque Chrome no abre su visor
  de PDF en un marco aislado. Igual queda separada de la app: carga un enlace firmado y de corta
  duración desde el dominio de Supabase (otro origen, sin acceso a la página), la política de
  contenido solo permite ese origen en marcos y los archivos subidos no se pueden reemplazar.
- **Datos coherentes entre mascotas.** La base impide que un registro de una mascota apunte a un
  documento de otra, y la ruta, la mascota y el tipo de un documento no cambian después de subirlo.
- **Verificación en dos pasos en la base.** Si una cuenta activó la verificación en dos pasos,
  la base solo le muestra o deja cambiar los datos de sus mascotas después de escribir el código
  (sesión `aal2`, migración `0012`): una contraseña robada no alcanza, ni siquiera llamando directo
  a la API de Supabase.
- **Sin telemetría.** La aplicación no recopila estadísticas ni envía datos a ningún lado salvo a
  tu propio proyecto de Supabase.
- **Lectura de PDF local.** El texto del PDF se lee en tu servidor con pdf.js; nunca sale hacia otro servicio.
- **Extracción con IA manual.** Vos copiás y pegás, así que decidís qué compartir y con qué IA, y
  revisás todo antes de guardarlo.

**Limitaciones conocidas**

| Limitación | Detalle |
| --- | --- |
| Verificación de archivos solo en la app | La comprobación del contenido de los archivos la hace la app al subirlos; una persona con acceso a la mascota que llame directo a la API de Supabase podría guardar un documento sin pasar por ella (el tipo igual debe estar en la lista permitida). |
| Una zona horaria por instalación | `NEXT_PUBLIC_APP_TIME_ZONE` se aplica a todas las personas y mascotas de la instalación. |

## Licencia y copias

Huellita Sanitaria se publica bajo la **GNU Affero General Public License v3.0 o posterior**
([`LICENSE`](LICENSE)). En pocas palabras: podés usarla, copiarla, modificarla e instalarla en un
servidor, pero si la distribuís o dejás que otras personas la usen por la red, tenés que ofrecer
tu código fuente con la misma licencia.

[`NOTICE.md`](NOTICE.md) agrega términos permitidos por la sección 7 de la AGPL:

| Término | Qué significa |
| --- | --- |
| 7(b) Atribución | Mantener el aviso "Based on Huellita Sanitaria — https://github.com/krevaestudio/huellita-sanitaria" y la dedicatoria a Duque en la página Acerca de y en el README. |
| 7(c) Cambios marcados | Marcar las versiones modificadas como cambiadas y no presentarlas como la original. |
| 7(e) Nombre y logo | No usar el nombre "Huellita Sanitaria" ni el logo del caniche como nombre o marca de una versión modificada, salvo para indicar su origen. |

### Si hacés tu propia copia o la instalás

- [ ] Mantené la atribución y el enlace al proyecto original en la página Acerca de y en el README.
- [ ] Publicá tu código fuente y poné su dirección en `NEXT_PUBLIC_SOURCE_URL`.
- [ ] Usá otro nombre y otro logo.
- [ ] Marca tu versión como modificada (por ejemplo, en el README y en la página Acerca de).
- [ ] Conserva los archivos `LICENSE` y `NOTICE.md`.

*Esto es un resumen en lenguaje simple, no asesoramiento legal. Prevalecen `LICENSE` y
`NOTICE.md` (en inglés).*

## Cómo contribuir

Los issues y pull requests son bienvenidos.

1. Para cambios grandes, abrí primero un issue para conversarlos.
2. Mantené los textos de la interfaz en `src/lib/i18n/`, en `es` y en `en`.
3. Ejecutá `pnpm test`, `pnpm db:test`, `pnpm lint` y `pnpm build`.
4. Usá [Conventional Commits](https://www.conventionalcommits.org) (`feat:`, `fix:`, `docs:` …).

Las contribuciones se aceptan bajo AGPL-3.0-or-later.

## Créditos

- Hecho por [krevaestudio](https://github.com/krevaestudio), en memoria de Duque.
- Construido con [Next.js](https://nextjs.org), [Supabase](https://supabase.com),
  [Tailwind CSS](https://tailwindcss.com) y [Lucide](https://lucide.dev).
