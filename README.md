# Duque AI

Aplicación web compartida para quienes cuidan a Duque: estudios, recetas, medicación y estudios pendientes en un solo lugar.

Está construida con Next.js (App Router, TypeScript y Tailwind CSS) sobre un proyecto de Supabase en la nube, y está pensada para publicarse en Vercel.

## Funcionalidades

- **Inicio**: resumen del estado de Duque, la medicación activa, los últimos resultados y los estudios pendientes.
- **Documentos**: subida de PDF e imágenes a un bucket privado, ficha con vista previa, edición y borrado.
- **Medicación**: nombre, para qué sirve, cantidad (1, 3/4, 1/2, 1/4 u otra) y frecuencia (cada 24, 12 u 8 horas, etc.), con historial de cambios de dosis y estados (activa, pausada, suspendida, finalizada).
- **Estudios**: últimos resultados por panel (hemograma, bioquímica, orina, endocrino), filtro de valores fuera de rango, evolución de cada análisis, carga manual de resultados y pedidos pendientes.
- **Extracción con IA** (en la ficha de cada documento): copia unas instrucciones para pegar en ChatGPT o Claude junto con el PDF, lee la respuesta, muestra una vista previa editable con los valores fuera de rango marcados y guarda los resultados solo después de confirmar. No usa APIs pagas: la aplicación nunca envía nada a un servicio de IA.
- Interfaz en español y adaptada para el celular.

## Requisitos

- Node.js 20 o superior y pnpm.
- Un proyecto de Supabase con las migraciones de `supabase/migrations/` aplicadas en orden desde el SQL Editor (`0001`, `0002` y `0004`; la `0003` no existe).
- El registro público desactivado en Supabase Auth. Las cuentas se crean desde el panel de Supabase y se agregan a `pet_members` con `supabase/seed.sql`.

## Variables de entorno

Cree `.env.local` en la raíz del repositorio (está excluido de git):

```bash
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable key>
```

| Variable | Dónde se obtiene |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Panel de Supabase → Project Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Panel de Supabase → Project Settings → API Keys → Publishable key |

Ambas pueden exponerse en el navegador: el acceso a los datos lo controlan las políticas de seguridad por fila (RLS). La clave secreta de Supabase no se usa y nunca debe cargarse en el repositorio ni en Vercel.

## Desarrollo

```bash
pnpm install
pnpm dev     # http://localhost:3000
pnpm test    # pruebas con Vitest
pnpm lint
pnpm build
```

## Publicación en Vercel

1. Importe el repositorio en Vercel (o use `npx vercel link`).
2. Cargue las dos variables de entorno en el entorno *Production*.
3. Publique (`npx vercel --prod` o con cada push a `main`).
4. En Supabase, vaya a Authentication → URL Configuration y cargue la dirección de Vercel como *Site URL*.

## Estructura

- `src/proxy.ts`: renueva la sesión de Supabase en cada pedido y redirige a `/login` a quien no inició sesión.
- `src/app/login/`: inicio de sesión con correo y contraseña (sin registro).
- `src/app/(app)/`: sección protegida con Inicio, Documentos, Medicación y Estudios.
- `src/lib/supabase/`: clientes de navegador y servidor, validación de variables y tipos de la base de datos.
- `src/lib/i18n/`: todos los textos de la interfaz.
- `src/lib/extraction/`: instrucciones para la IA, lectura tolerante de su respuesta y validación de los resultados.
- `supabase/`: esquema, políticas de RLS y de almacenamiento, y datos iniciales.
- `odd/tasks/`: seguimiento de las tareas de cada fase.

## Privacidad

- Los archivos médicos originales de `docs/` y los datos importados de `supabase/private/` están excluidos de git y de Vercel, y nunca deben subirse.
- Solo las cuentas registradas en `pet_members` pueden leer o modificar datos y archivos.
- Las recetas electrónicas indican como "Paciente" a la persona dueña, no a la mascota: esos datos personales no se copian a la aplicación.

## Próximas fases

- **Fase 3**: análisis de Claude y ChatGPT lado a lado y gráficos de evolución, sin APIs pagas (copiar y pegar, conector MCP de Claude).
