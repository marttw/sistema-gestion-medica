# Sistema de Gestión Médica

Aplicación web multiusuario para que médicos gestionen a sus pacientes. Proyecto en desarrollo incremental.

> ⚠️ Solo para uso con datos ficticios. No apto para pacientes reales sin una revisión de seguridad, privacidad y cumplimiento legal.

## Stack actual

- [Next.js 16](https://nextjs.org) con App Router
- React 19
- TypeScript (modo `strict`)
- Tailwind CSS 4
- shadcn/ui sobre Base UI
- PostgreSQL 17 (Docker) + Prisma ORM 7
- Better Auth (email y contraseña, sesiones en base de datos)
- React Hook Form + Zod
- Vitest + React Testing Library
- GitHub Actions (integración continua)
- ESLint (`eslint-config-next`)
- pnpm

## Requisitos

- Node.js **20.9 o superior**
- pnpm **11** (la versión exacta está en el campo `packageManager` de `package.json`). Con Corepack: `corepack enable`.
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (en Windows, con WSL 2) para la base de datos local.

## Instalación

```bash
git clone https://github.com/marttw/sistema-gestion-medica.git
cd sistema-gestion-medica
pnpm install          # también genera el cliente de Prisma (postinstall)
cp .env.example .env  # completar con valores propios
```

En `.env`:

- Reemplazá `change-me` por una contraseña propia, tanto en `POSTGRES_PASSWORD` como dentro de `DATABASE_URL`. Usá solo letras y números, para no tener que codificar caracteres especiales en la URL.
- Generá `BETTER_AUTH_SECRET` con `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`.
- Elegí `SEED_DOCTOR_PASSWORD` (entre 8 y 128 caracteres): es la contraseña de la cuenta de prueba.

`.env` nunca se commitea.

## Base de datos

```bash
docker compose up -d   # levanta PostgreSQL en localhost:5432
docker compose ps      # el servicio "db" debe figurar como healthy
pnpm db:migrate        # aplica las migraciones pendientes
pnpm db:generate       # regenera el cliente de Prisma (Prisma 7 no lo hace al migrar)
pnpm db:seed           # crea médicos y pacientes ficticios (solo desarrollo)
```

La base se crea con ICU en español (`es-AR`), para que el texto se ordene correctamente ("Álvarez" antes que "Díaz"). Esa configuración se aplica solo cuando se crea el volumen. Si tu base es anterior a la US-07, recreala: `docker compose down -v`, `docker compose up -d`, `pnpm db:migrate` y `pnpm db:seed`.

### Cuentas de prueba

No existe registro público. En desarrollo, `pnpm db:seed` crea tres cuentas ficticias. Todas usan como contraseña el valor de `SEED_DOCTOR_PASSWORD` de tu `.env`.

| Correo                | Médico          | Pacientes                       |
| --------------------- | --------------- | ------------------------------- |
| `medica@example.com`  | Dra. Ana Pérez  | 14 activos (2 páginas) y 1 inactivo |
| `medico2@example.com` | Dr. Bruno Gómez | 3 (distintos a los de Ana)      |
| `medica3@example.com` | Dra. Carla Ruiz | Ninguno (muestra el estado vacío) |

El seed se niega a ejecutarse en producción y se puede correr varias veces: reutiliza las cuentas existentes y actualiza los pacientes sin duplicarlos.

Otros comandos útiles:

| Comando                      | Descripción                                                  |
| ---------------------------- | ------------------------------------------------------------ |
| `docker compose stop`        | Detiene la base (los datos se conservan).                    |
| `docker compose down -v`     | Elimina el contenedor **y los datos** (volumen).             |
| `pnpm prisma migrate status` | Muestra si la base está al día con las migraciones.          |
| `pnpm prisma studio`         | Abre una interfaz web para explorar los datos.               |

## Ejecución

```bash
pnpm dev
```

Abrí [http://localhost:3000](http://localhost:3000) en el navegador. Sin sesión, te redirige a `/login`. Una vez dentro, el botón **Cerrar sesión** del encabezado cierra la sesión.

Para verificar la conexión con la base: [http://localhost:3000/api/health](http://localhost:3000/api/health) responde `200 {"status":"ok","database":"up"}`, o `503` si la base no está disponible.

## Scripts

| Script           | Descripción                                                        |
| ---------------- | ------------------------------------------------------------------ |
| `pnpm dev`       | Servidor de desarrollo con recarga en caliente (Turbopack).        |
| `pnpm build`     | Compila la aplicación para producción.                             |
| `pnpm start`     | Sirve la compilación de producción (requiere `pnpm build` previo). |
| `pnpm lint`      | Analiza el código con ESLint.                                      |
| `pnpm typecheck` | Genera los tipos de rutas de Next.js y valida TypeScript.          |
| `pnpm test`      | Tests unitarios y de componentes (no necesitan la base). `pnpm test:watch` los re-ejecuta al guardar. |
| `pnpm test:integration` | Tests de integración contra una base de PostgreSQL de test (necesita Docker). |
| `pnpm test:all`  | Todos los tests: unitarios, de componentes y de integración. Es lo que corre el CI. |
| `pnpm db:migrate`| Crea (si hay cambios en el schema) y aplica migraciones en desarrollo. |
| `pnpm db:generate`| Regenera el cliente de Prisma a partir del schema.                 |
| `pnpm db:seed`   | Crea los datos de prueba de desarrollo.                            |
| `pnpm db:normalize-phones` | Migración de datos: pasa los teléfonos guardados a E.164. Con `--dry-run` muestra los cambios sin aplicarlos. |
| `pnpm db:backfill-search-text` | Migración de datos: completa la columna de búsqueda (`searchText`) de los pacientes existentes. Con `--dry-run` muestra los cambios sin aplicarlos. |

> En Windows, si PowerShell bloquea `pnpm` ("running scripts is disabled"), usá `pnpm.cmd` o habilitá scripts locales con `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.

## Estructura

```
src/
├── app/               # App Router: rutas, layouts y páginas
│   ├── layout.tsx     # Layout raíz (<html>, <body>, metadata, fuentes)
│   ├── (private)/     # Páginas que requieren sesión (el grupo no aparece en la URL)
│   │   ├── layout.tsx # Layout privado: menú lateral + header + contenido
│   │   ├── page.tsx   # Ruta "/" (bienvenida)
│   │   └── patients/  # "/patients": listado; "/new": alta; "/[patientId]": detalle; "/[patientId]/edit": edición
│   ├── login/         # Ruta "/login" (pública)
│   ├── globals.css    # Tailwind + tokens de diseño (colores, radios, fuentes)
│   └── api/
│       ├── auth/      # Endpoints de Better Auth
│       └── health/    # Route Handler que verifica la conexión con la base
├── components/
│   ├── layout/        # Menú lateral, header y configuración de la navegación
│   └── ui/            # Componentes de shadcn/ui (código propio del proyecto)
├── features/
│   ├── auth/          # Login, logout y acceso a la sesión (requireSession)
│   └── patients/      # Pacientes: schema Zod, Server Actions, repositorio, consultas y componentes
├── generated/prisma/  # Cliente de Prisma generado (no se versiona)
├── hooks/             # Hooks de React compartidos (p. ej., useIsMobile)
├── proxy.ts           # Redirección rápida al login si no hay cookie de sesión
├── lib/
│   ├── auth.ts        # Configuración de Better Auth
│   ├── db.ts          # Instancia única de Prisma Client (solo servidor)
│   └── utils.ts       # Helper `cn` para combinar clases
└── test/              # Infraestructura de tests (no son tests en sí)
    ├── setup-dom.ts   # Setup de los tests de componentes (jest-dom, cleanup)
    └── integration/   # Base de test, sesión simulada y factories
prisma/
├── schema.prisma      # Modelo de datos
├── migrations/        # Historial versionado de cambios en la base
└── seed.ts            # Datos de prueba de desarrollo
public/                # Archivos estáticos
.github/workflows/     # CI: lint, tipos, tests y build en cada PR
components.json        # Configuración de shadcn/ui
docker-compose.yml     # PostgreSQL local
prisma7.config.ts      # Configuración del CLI de Prisma (lee DATABASE_URL)
vitest.config.mts      # Configuración de los tests
```

## Tests

Los tests viven junto al código que prueban. El tipo de test se distingue por el nombre del archivo:

| Tipo | Archivos | Qué prueba | Entorno |
| --- | --- | --- | --- |
| **Unitarios** | `*.test.ts` | Funciones y módulos aislados: esquemas, normalización, repositorio y actions con la base mockeada. | Node |
| **Componentes** | `*.test.tsx` | Lo que ve y hace el médico en un componente: formulario, buscador, diálogo de baja. Con [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/). | jsdom (navegador simulado) |
| **Integración** | `*.integration.test.ts` | Server Actions y consultas reales contra PostgreSQL: alta, edición, baja, búsqueda, filtros, paginación y **aislamiento entre médicos**. | Node + base de test |

```bash
pnpm test               # unitarios + componentes (rápidos, sin Docker)
pnpm test:integration   # integración (requiere `docker compose up -d`)
pnpm test:all           # todo
pnpm test:watch         # unitarios + componentes, re-ejecuta al guardar
pnpm vitest run src/features/patients/search.test.ts   # un solo archivo
```

### Base de datos de test

Los tests de integración **no usan la base de desarrollo**:

- Usan una base separada en el mismo contenedor: el nombre de `DATABASE_URL` más `_test` (por ejemplo, `medical_app_dev_test`). No hace falta configurar nada.
- La primera corrida la crea y le aplica las migraciones; las siguientes solo aplican las migraciones nuevas.
- **Cada test empieza con las tablas vacías** y crea sus propios datos ficticios con las *factories* de `src/test/integration/factories.ts`. Así los tests no dependen del seed ni del orden en que corren.
- Para usar otra base, definí `TEST_DATABASE_URL`. Por seguridad, los tests se niegan a correr si el nombre de la base no termina en `_test`.

Lo único simulado es la sesión: `signInAs(doctor)` (de `src/test/integration/session.ts`) define qué médico "está logueado". El login en sí se prueba en los tests de `features/auth`.

### Cómo escribir un test

- **Comportamiento, no implementación.** En componentes, buscá elementos como los encuentra una persona (`getByRole`, `getByLabelText`), no por clases CSS. En integración, verificá el resultado en la base, no qué funciones se llamaron.
- **Autorización desde el atacante.** Para cada operación nueva sobre pacientes, agregá a `access-control.integration.test.ts` el caso "Ana intenta hacerlo sobre un paciente de Bruno".
- **Un bug, un test.** Antes de arreglar un bug, escribí el test que lo reproduce y falla.
- **Solo datos ficticios.** Nunca uses datos de pacientes reales en tests ni en fixtures.

### Integración continua

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) corre `lint`, `typecheck`, `test:all` y `build` en cada pull request y en cada push a `main`, con un PostgreSQL temporal configurado como el local. Un check en rojo en el PR indica que algo dejó de funcionar.

## Rutas privadas y autorización

La protección tiene dos capas:

1. **`src/proxy.ts` (control optimista):** si no hay cookie de sesión, redirige a `/login` antes de renderizar. Es rápido, pero no consulta la base, así que acepta cualquier cookie.
2. **`requireSession()` (control seguro):** valida la sesión contra la base (que exista, que no haya vencido y que no se haya cerrado). Si no es válida, redirige a `/login`. Si lo es, devuelve `{ id, name, email }` del médico.

**Regla:** toda página, Server Action o Route Handler privado debe llamar a `requireSession()` (de `@/features/auth/session`) antes de leer o modificar datos. Las páginas nuevas que requieren sesión van dentro de `src/app/(private)/`.

## Acceso a datos

Cada dominio separa el acceso a datos en dos capas (por ejemplo, en `src/features/patients/`):

- **`repository.ts`:** solo consultas Prisma. Recibe el ID del médico como parámetro y lo usa en el filtro.
- **`queries.ts`:** lo que llaman las páginas. **No recibe IDs**: obtiene al médico con `requireSession()` y le pasa su ID al repositorio.

Así, la identidad del médico siempre sale de la sesión del servidor y nunca de datos enviados por el navegador, y cada médico solo ve sus propios pacientes.

Para un recurso individual (por ejemplo `getMyPatient(id)`), el ID de la URL **no autoriza nada**:

- La consulta filtra por el ID **y** por el médico de la sesión en el mismo `WHERE`, y devuelve `null` si no hay coincidencia.
- La página responde con `notFound()`, tanto si el paciente no existe como si es de otro médico, para no confirmar que el ID existe en otra cuenta.
- Los IDs que no son UUID se descartan antes de consultar la base.

Las escrituras siguen el mismo principio. Una Server Action (por ejemplo `actions/create-patient.ts`) hace lo siguiente:

1. Obtiene al médico con `requireSession()`.
2. Valida los datos con el **mismo schema Zod** que usa el formulario (`schemas/patient-schema.ts`).
3. Guarda con el repositorio.

Las reglas de unicidad (un DNI por médico) las garantiza una restricción de la base, no una consulta previa, para que dos pedidos simultáneos no puedan saltearla.

Las modificaciones (por ejemplo `actions/update-patient.ts`) agregan una regla: el `UPDATE` filtra por el ID **y** por el médico de la sesión (`updateMany({ where: { id, doctorId } })`). Si no actualiza ninguna fila, el paciente no existe, es de otro médico o está inactivo, y la respuesta es la misma para todos los casos. El ID que llega a la acción, aunque esté ligado con `.bind`, viene del navegador y se trata como cualquier otro dato no confiable.

### Búsqueda, filtros y paginación

El listado se controla con la URL: `/patients?status=inactive&q=gomez&page=2`. Los parámetros se validan con Zod (`patientListParamsSchema`), y un valor inválido cae en el valor por defecto. Todo se resuelve en PostgreSQL: el navegador solo recibe la página pedida (10 pacientes).

- **Búsqueda** por nombre, apellido o los primeros dígitos del DNI (con o sin puntos), sin distinguir mayúsculas ni acentos: "gomez" encuentra a "Gómez". Con varias palabras, todas tienen que coincidir.
- **Cómo se ignoran los acentos:** la columna `searchText` guarda "nombre apellido" en minúsculas y sin tildes. La calcula `buildSearchText` (`features/patients/search.ts`) en el repositorio, cada vez que se crea o edita un paciente, y la búsqueda normaliza lo que se escribe con la misma función.
- **El buscador** espera 300 ms sin teclear (debounce) y no navega si la búsqueda no cambió. También funciona como un formulario común, sin JavaScript.
- **Orden determinista:** apellido, nombre e `id`, para que los homónimos no cambien de página.

Si un paciente se crea o edita fuera del repositorio (por ejemplo, con un script), hay que calcular `searchText` con `buildSearchText`. Si no, no aparece en las búsquedas. `pnpm db:backfill-search-text` corrige las filas desactualizadas.

### Baja lógica de pacientes

Un paciente no se borra nunca: se da de baja (`deactivatedAt` con fecha) y se puede reactivar. Las reglas:

- El listado muestra los activos por defecto. El filtro **Inactivos** (`/patients?status=inactive`) muestra los dados de baja.
- Un paciente inactivo se puede consultar, pero no editar: primero hay que reactivarlo.
- **El DNI sigue siendo único entre activos e inactivos.** Un DNI es una persona y tiene un solo registro. Si se intenta registrar o asignar el DNI de un paciente inactivo, el formulario lo informa y ofrece un link para reactivarlo. Por eso la reactivación nunca choca con otro paciente.
- Dar de baja y reactivar filtran en el `UPDATE` por médico **y** por el estado esperado. Repetir la operación (doble clic, dos pestañas) no hace nada y conserva la fecha original de la baja.

El formulario de pacientes (`components/patient-form.tsx`) se comparte entre el alta y la edición: recibe la acción, los valores iniciales y qué hacer al guardar. Cada flujo tiene su propio componente (`create-patient-form.tsx` y `edit-patient-form.tsx`) y su propia Server Action. Lo único compartido es el schema Zod, que define qué es un paciente válido.

### Formatos de almacenamiento

Algunos datos se guardan en un formato canónico y se formatean al mostrarlos:

| Dato | Se guarda | Se muestra |
| --- | --- | --- |
| DNI | `30111222` | `30.111.222` |
| Fecha de nacimiento | `DATE` (sin hora) | `14/05/1983` |
| Teléfono | E.164: `+5491155550101` | `011 15-5555-0101` (los números extranjeros, en formato internacional) |
| Última modificación | `timestamp` en UTC (`updatedAt`, lo actualiza Prisma) | `17/11/2026 15:42` (hora de Argentina) |
| Baja lógica | `deactivatedAt`: `NULL` = activo; fecha = inactivo desde entonces | "Dado de baja el 01/10/2026 10:00" |
| Texto de búsqueda | `searchText`: `"lucia fernandez"` (minúsculas, sin acentos) | No se muestra |

Toda la lógica de teléfonos está en `src/features/patients/phone.ts`, sobre `libphonenumber-js`. Si no se indica el código de país, se asume Argentina. Un número sin `15` ni `9` se interpreta como fijo, porque no hay forma de saber si es un celular.

Los cambios en el **contenido** de datos existentes (no en la estructura de las tablas) se hacen con scripts en `prisma/data-migrations/`. Estos scripts son idempotentes y tienen modo `--dry-run`.

## Navegación

El área privada comparte un layout (`src/app/(private)/layout.tsx`):

- Un menú lateral, que en escritorio se puede colapsar a íconos (`Ctrl+B`) y en móvil se abre como panel deslizable.
- Un header con el médico autenticado y el botón para cerrar sesión.
- El área de contenido.

Para agregar una sección al menú:

1. Creá la página dentro de `src/app/(private)/` (por ejemplo `src/app/(private)/turnos/page.tsx`) y validá la sesión con `requireSession()`.
2. Agregá una entrada en `NAV_ITEMS` (`src/components/layout/navigation.ts`) con el título, la ruta y un ícono de `lucide-react`.

El menú marca la sección activa automáticamente, también en sus subrutas (por ejemplo `/patients/123`).

En las rutas con parámetros dinámicos, la URL recién se conoce al recibir el pedido. Por eso el menú está dentro de un `<Suspense>` que, mientras tanto, muestra los mismos links sin marcar el activo.

### Errores y "no encontrado"

- `error.tsx` muestra un error de carga (por ejemplo, si la base no responde) con un botón Reintentar. La UI es común: `src/components/load-error.tsx`.
- `not-found.tsx` se muestra cuando la página llama a `notFound()`.

Ambos reemplazan solo el contenido: el menú y el header siguen visibles.

## Estilos y componentes

- Los colores y radios se definen como variables CSS en `src/app/globals.css` (`:root` para modo claro, `.dark` para oscuro) y se exponen como clases de Tailwind (`bg-primary`, `text-muted-foreground`, etc.). Para cambiar la paleta, se modifican esas variables.
- Para agregar un componente de shadcn/ui:

  ```bash
  pnpm dlx shadcn@latest add <componente>
  ```

  El código se copia en `src/components/ui/` y pasa a ser parte del proyecto.

### Convención para nuevas carpetas

Las carpetas se crean cuando una funcionalidad real las necesita:

- `src/components/` — componentes de UI compartidos.
- `src/features/<dominio>/` — código agrupado por dominio (por ejemplo, `features/patients/`), separado en componentes, esquemas de validación, acciones de servidor, servicios y repositorios.
- `src/lib/` — utilidades e infraestructura (base de datos, autenticación).

El código se escribe en inglés y la interfaz en español.
