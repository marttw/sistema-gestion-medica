# Estado del proyecto

Registro de cada user story completada: qué se hizo, cómo y por qué. Complementa al [README](README.md), que explica cómo instalar y ejecutar el proyecto. Este archivo explica cómo llegamos hasta acá.

| US | Linear | Título | Estado |
| --- | --- | --- | --- |
| US-01 | SIS-8 | Inicializar proyecto Next.js con TypeScript | ✅ Mergeada (PR #1) |
| US-02 | SIS-9 | Configurar Tailwind CSS y shadcn/ui | ✅ Mergeada (PR #2) |
| US-03 | SIS-10 | Configurar PostgreSQL y Prisma ORM | ✅ Mergeada (PR #3) |
| US-04 | SIS-11 | Implementar login de médicos | ✅ Mergeada (PR #4) |
| US-05 | SIS-12 | Proteger rutas privadas e implementar logout | ✅ Mergeada (PR #5) |
| US-06 | SIS-13 | Crear layout principal y menú de navegación | ✅ Mergeada (PR #6) |
| US-07 | SIS-14 | Crear modelo y listado de pacientes | ✅ Mergeada (PR #7) |
| US-08 | SIS-15 | Implementar alta de pacientes | ✅ Mergeada (PR #8) |
| US-08b | SIS-22 | Normalizar teléfonos de pacientes a E.164 | ✅ Mergeada (PR #9) |
| US-09 | SIS-16 | Visualizar detalle de paciente | ✅ Mergeada (PR #10) |
| US-10 | SIS-17 | Modificar datos de pacientes | ✅ Mergeada (PR #11) |
| US-11 | SIS-18 | Implementar baja lógica de pacientes | ✅ Mergeada (PR #12) |
| US-12 | SIS-19 | Implementar búsqueda, filtros y paginación | ✅ Mergeada (PR #13) |
| US-13 | SIS-20 | Implementar testing de los flujos principales | ✅ Completa |

---

## US-01: Inicializar proyecto Next.js con TypeScript

**Fecha:** 2026-11-04

### Qué se hizo

- Se creó el proyecto con `create-next-app` 16.4.5: App Router, TypeScript, ESLint, carpeta `src/` y alias `@/*`.
- Se quitó el contenido de demostración de la plantilla y se agregó una pantalla de bienvenida en español.
- Se agregó el script `typecheck` (`next typegen && tsc --noEmit`).
- Se escribió el README y se configuró Git: el commit inicial con `CLAUDE.md` va en `main` y cada story se trabaja en su propia rama.

### Herramientas y para qué las usamos

- **Next.js (App Router):** framework full stack sobre React. Resuelve el ruteo (las carpetas definen las URLs), el renderizado en el servidor y el backend (Route Handlers y Server Actions) en un solo proyecto. Así no necesitamos un servidor aparte, como pasaría con React + Vite.
- **TypeScript strict:** detecta errores de tipos en tiempo de compilación.
- **ESLint:** detecta errores y malas prácticas en el código.
- **pnpm:** gestor de paquetes. Es más rápido que npm y usa menos espacio en disco. La versión queda fijada en `packageManager` dentro de `package.json`.

### Decisiones

- **Carpeta `src/`:** separa el código de la configuración. Las carpetas futuras (`components/`, `features/`, `lib/`) se crean recién cuando una feature las necesita, no por adelantado.
- **Se mantuvieron `cacheComponents` y `partialPrefetching`:** son el default de Next 16.4, es decir, el nuevo modelo de caché.
- **`AGENTS.md` se versiona:** lo genera Next.js para que los asistentes de IA lean la documentación de la versión instalada (`node_modules/next/dist/docs/`).
- **`typecheck` incluye `next typegen`:** los tipos globales de rutas, como `LayoutProps`, se generan en `.next/`. Sin ese paso, `tsc` falla en un clon recién hecho.
- **Ramas con el nombre que propone Linear** (por ejemplo, `mortvillalba/sis-8-...`): Linear vincula el PR con la issue y la mueve sola a "In Progress" y "Done".

---

## US-02: Configurar Tailwind CSS y shadcn/ui

**Fecha:** 2026-11-04

### Qué se hizo

- Se instaló Tailwind CSS 4.3.4 con `@tailwindcss/postcss` y se creó `postcss.config.mjs`.
- Se inicializó shadcn/ui 4.23 (estilo `base-nova`) y se agregaron Button, Input, Label y Card.
- Se definieron los tokens de diseño en `globals.css`: teal como color principal y de foco, en modo claro y oscuro, y Geist como tipografía.
- La bienvenida incluye una card temporal para probar los componentes. Se reemplaza por el login en la US-04.

### Herramientas y para qué las usamos

- **Tailwind CSS:** estilos con clases utilitarias (`flex`, `p-4`, `bg-primary`) escritas directamente en el JSX. En la versión 4 la configuración vive en el CSS (`@import "tailwindcss"`, `@theme`) y ya no existe `tailwind.config.js`.
- **shadcn/ui:** colección de componentes accesibles. No se instala como dependencia: el CLI copia el código a `src/components/ui/`, y desde ahí es nuestro y lo podemos modificar.
- **Base UI:** primitivas sin estilos que resuelven el comportamiento accesible (foco, teclado, ARIA). shadcn le pone los estilos con Tailwind.
- **`class-variance-authority` (cva) y `cn`:** `cva` define variantes tipadas (`variant="outline"`) y `cn` combina clases resolviendo los conflictos.

### Decisiones

- **Base UI en lugar de Radix:** es el default de shadcn desde julio de 2026, lo mantiene el mismo equipo que hizo Radix, y Radix sigue soportado.
- **Teal como color principal:** se cambia en un solo lugar, la variable `--primary`. Los tokens del sidebar la reutilizan con `var(--primary)`.
- **Se corrigió un error de shadcn:** generaba `--font-sans: var(--font-sans)`, una variable que se apunta a sí misma, y eso dejaba la fuente indefinida. Ahora apunta a `--font-geist-sans`.
- **Dark mode sin toggle:** los tokens oscuros existen, pero para activarlos hace falta `next-themes`, y quedó fuera de alcance. La app se ve en modo claro.

---

## US-03: Configurar PostgreSQL y Prisma ORM

**Fecha:** 2026-11-05

### Qué se hizo

- Se instaló **Docker Desktop** (con WSL 2) en la máquina de desarrollo.
- Se creó `docker-compose.yml`, que levanta PostgreSQL 17 con `docker compose up -d`.
- Se instaló Prisma ORM 7.10.1 (`prisma`, `@prisma/client`, `@prisma/adapter-pg`, `pg`, `dotenv`) y se inicializó con `prisma init`.
- Se creó la migración inicial `init`, vacía, y se aplicó.
- Se creó `src/lib/db.ts` con la instancia única de Prisma Client.
- Se creó el endpoint `GET /api/health`, que ejecuta `SELECT 1` y responde 200 si hay conexión o 503 si no.

### Herramientas y para qué las usamos

- **PostgreSQL:** base de datos relacional donde se guardarán médicos, sesiones y pacientes. Es un servidor independiente de la app, que se conecta a él por red.
- **Docker / Docker Compose:** ejecuta PostgreSQL dentro de un contenedor, sin instalarlo en Windows. `docker-compose.yml` define versión, puerto y volumen, así que cualquiera que clone el repo obtiene la misma base. Los datos viven en un volumen (`postgres-data`) y sobreviven a los reinicios del contenedor.
- **Prisma ORM:** a partir del modelo declarado en `prisma/schema.prisma` genera un cliente tipado para consultar la base desde TypeScript, y además administra las migraciones.
- **Migraciones:** historial versionado de los cambios del esquema, guardado como archivos SQL en git. `prisma migrate dev` las crea y aplica en desarrollo; `migrate deploy` las aplica en producción.
- **`pg` y `@prisma/adapter-pg`:** en Prisma 7 la conexión pasa por un *driver adapter*. `pg` es el driver de Node.js para PostgreSQL y maneja un pool de conexiones reutilizables.
- **`dotenv`:** carga `.env` para el CLI de Prisma (`prisma7.config.ts`). Next.js carga `.env` por su cuenta.

### Decisiones

- **Docker en lugar de PostgreSQL nativo o en la nube:** es reproducible, no ensucia el sistema y es lo más usado en la industria.
- **Prisma 7.10.1 y no "latest":** en npm, `latest` apunta a una release candidate de Prisma 8. Usamos la última versión estable.
- **Credenciales fuera del repo:** `docker-compose.yml` lee usuario y contraseña de `.env`, que está ignorado por git. Solo se versiona `.env.example`, con valores ficticios. El puerto se abre únicamente en `127.0.0.1`.
- **Migración inicial vacía:** inicia el historial de migraciones sin crear tablas que después habría que borrar. Las primeras tablas reales llegan con la autenticación (US-04).
- **`/api/health` como Route Handler:** es un endpoint HTTP que cualquier cliente puede consultar, incluidas herramientas de monitoreo. Usa `await connection()` para que Next no intente consultar la base durante el build. Ante un error devuelve 503 sin detalles internos; el error completo queda solo en el log del servidor.
- **`db.ts` con `import "server-only"`:** si un Client Component lo importa, el build falla. Así el acceso a la base queda garantizado del lado del servidor. El patrón `globalThis` evita abrir un pool de conexiones nuevo en cada hot reload.
- **El cliente generado no se versiona:** vive en `src/generated/prisma` (ignorado por git) y el script `postinstall` lo regenera con `prisma generate`. Corrección posterior (US-04): en Prisma 7.10, `migrate dev` **no** regenera el cliente, así que después de migrar hay que correr `pnpm db:generate`.
- **Se borraron las "skills" de IA que instaló `prisma init`:** las había instalado sin avisar en `.agents/`, `.claude/` y `.windsurf/`, y varias no aplicaban al proyecto.
- **Se habilitaron los scripts de build de `prisma` y `@prisma/engines`** en `pnpm-workspace.yaml`: descargan el binario que ejecuta las migraciones. Los de `sharp` y `unrs-resolver` siguen bloqueados porque no son necesarios.

---

## US-04: Implementar login de médicos

**Fecha:** 2026-11-05

### Qué se hizo

- Se integró **Better Auth 1.7.17** con el adaptador de Prisma, login por email y contraseña, y el registro público desactivado (`disableSignUp`).
- Se crearon las tablas de autenticación (`user`, `session`, `account`, `verification`) con la migración `add_better_auth`.
- Se creó la pantalla `/login`, con un formulario hecho con React Hook Form y Zod, y una Server Action `login` que valida de nuevo en el servidor.
- La pantalla principal `/` saluda al médico autenticado y redirige a `/login` si no hay sesión. `/login` redirige a `/` si ya hay sesión.
- Se agregó `pnpm db:seed`, que crea a la médica ficticia "Dra. Ana Pérez" (`medica@example.com`) solo en desarrollo.
- Se configuró **Vitest** con 11 tests: 6 para el schema y 5 para la Server Action.

### Herramientas y para qué las usamos

- **Better Auth:** biblioteca de autenticación. Hashea las contraseñas (scrypt), crea y valida las sesiones, emite la cookie y aplica rate limiting. Nosotros nunca guardamos contraseñas ni generamos tokens a mano.
- **Sesiones en base de datos:** al iniciar sesión, Better Auth guarda una fila en `session` y envía al navegador solo un token aleatorio en una cookie `HttpOnly` (JavaScript no la puede leer) y `SameSite=Lax` (protege contra CSRF), válida por 7 días. En producción, con HTTPS, además la marca como `Secure`. En cada request, el servidor busca ese token en la base.
- **Zod:** define el schema de validación una sola vez. Lo usa el formulario, para dar feedback inmediato, y la Server Action, como validación real, porque al servidor nunca le alcanza con lo que validó el cliente.
- **React Hook Form:** maneja el estado del formulario y los errores por campo con pocos re-renders. Se conecta con Zod mediante `@hookform/resolvers`.
- **Server Actions:** funciones `"use server"` que el formulario llama como si fueran funciones comunes; Next las convierte en un POST al servidor. El plugin `nextCookies()` de Better Auth permite que una Server Action escriba la cookie de sesión.
- **Vitest:** test runner compatible con Vite. Los tests de la Server Action reemplazan Better Auth, `headers()` y `redirect()` con mocks (`vi.mock`), para probar la lógica sin base de datos.
- **`tsx`:** ejecuta TypeScript directamente en Node. Lo usamos para el seed.

### Decisiones

- **Un mismo mensaje de error para "usuario inexistente" y "contraseña incorrecta"** ("Correo electrónico o contraseña incorrectos."). Así nadie puede averiguar qué correos están registrados (*user enumeration*). El rate limiting (429) tiene su propio mensaje, porque no revela nada. Los errores inesperados se registran en el log del servidor y el usuario ve un mensaje genérico.
- **La sesión se lee dentro de `<Suspense>`:** con Cache Components, leer cookies o headers fuera de `<Suspense>` es un error de build. Por eso `/` y `/login` son *Partial Prerender*: una cáscara estática que carga al instante, más una parte dinámica que lee la sesión. Las redirecciones desde esa parte llegan por el stream (HTTP 200 con redirect en el cliente), no como un 307.
- **`getSession()` en `src/features/auth/session.ts`:** es el único punto desde el que se lee la sesión, el inicio de una "Data Access Layer". La US-05 lo va a usar para proteger todas las rutas y operaciones.
- **Seed con la API interna de Better Auth** (`ctx.password.hash` + `internalAdapter`): crea el usuario con el mismo hashing y el mismo formato que usaría el registro, sin habilitar un endpoint público. La contraseña sale de `SEED_DOCTOR_PASSWORD` (en `.env`), y el seed se niega a correr en producción y no duplica la cuenta.
- **Better Auth 1.7.17 en lugar de 1.7.18:** la 1.7.18 se había publicado hacía horas, y pnpm 11 bloquea versiones con menos de 24 h (protección de cadena de suministro). En lugar de agregar excepciones, usamos la versión anterior. Para destrabar el lockfile hubo que restaurarlo desde `main`, porque pnpm lo verifica antes de modificarlo.
- **Modelos de auth escritos a mano:** el CLI de Better Auth (`auth generate`) se niega a cargar configuraciones que importan `server-only`, aunque sea de forma indirecta. Los modelos se tomaron de la definición del propio paquete instalado (`getAuthTables`) y se pasaron a Prisma con las convenciones de su generador.
- **`server-only` instalado como paquete:** Next lo resuelve solo, pero los scripts que corren fuera de Next (el seed) lo necesitan. Se ejecutan con la condición `--conditions=react-server`, que hace que `server-only` no falle. `auth.ts` no lo importa directamente (por el CLI), pero queda protegido porque importa `db.ts`, que sí lo hace.
- **`vitest.config.mts`:** la extensión `.mts` marca la configuración como ESM y evita un aviso de Vite.
- **Fuera de alcance:** logout, protección general de rutas y `proxy.ts` (US-05). Hasta entonces, para probar el login otra vez hay que borrar la cookie `better-auth.session_token` desde DevTools.

---

## US-05: Proteger rutas privadas e implementar logout

**Fecha:** 2026-11-06

### Qué se hizo

- Se separó la protección en dos capas:
  - **Control optimista:** `src/proxy.ts` revisa que exista la cookie de sesión y, si no está, responde con un 307 a `/login`.
  - **Control seguro:** `requireSession()` (en `src/features/auth/session.ts`) valida la sesión contra la base de datos.
- Se creó el route group `src/app/(private)/`. Todas las páginas que viven ahí comparten un layout con un encabezado que muestra el nombre del médico y el botón "Cerrar sesión". La página principal se movió adentro y su URL sigue siendo `/`.
- Se agregó la Server Action `logout`: borra la sesión de la base y la cookie, y redirige a `/login`.
- Se agregaron estados de carga: skeletons de shadcn mientras se valida la sesión, y "Cerrando sesión…" durante el logout.
- Se agregaron 8 tests (19 en total): `requireSession`, `logout` y el proxy (redirecciones y `matcher`).

### Herramientas y para qué las usamos

- **`proxy.ts`** (en versiones anteriores de Next se llamaba `middleware.ts`): código que corre antes de cada request que coincide con su `matcher`. Lo usamos solo para la redirección rápida. No consulta la base porque se ejecuta en cada navegación y en cada *prefetch*.
- **`getSessionCookie()`** de `better-auth/cookies`: lee la cookie de sesión sin validarla. Sirve para el proxy, nunca para autorizar.
- **`auth.api.getSession()`:** busca el token en la tabla `session` y descarta las sesiones vencidas o cerradas. Es la verificación real.
- **`cache()` de React:** si el layout y la página piden la sesión en el mismo render, la base se consulta una sola vez.
- **Route groups (`(private)`):** carpetas entre paréntesis que agrupan rutas y les dan un layout común, sin agregar un segmento a la URL.
- **`useActionState`:** conecta un `<form action>` con una Server Action. Da `isPending` y el valor que devuelve la acción (para mostrar errores). Además, el formulario funciona aunque JavaScript todavía no haya cargado.
- **`next/experimental/testing/server`:** utilidades oficiales para testear el proxy y su `matcher`.

### Decisiones

- **El proxy no alcanza para proteger:** acepta cualquier cookie con el nombre correcto, incluso una inventada. Por eso cada página, Server Action y Route Handler privado llama a `requireSession()`. Los tests e2e lo comprueban: una cookie falsificada pasa el proxy, pero `requireSession()` la rechaza.
- **El proxy no redirige `/login` → `/` aunque haya cookie:** si la cookie es de una sesión vencida, `/` mandaría de vuelta a `/login` y se produciría un bucle infinito. Ese caso lo resuelve `/login` en el servidor, consultando la base.
- **El `matcher` excluye `/api`, `_next` y los archivos estáticos:** las APIs se autorizan por su cuenta y los recursos estáticos no deben bloquearse. Las Server Actions se envían como POST a la página donde se usan, así que el proxy también corre para ellas, pero igual validan la sesión por su cuenta.
- **`requireSession()` devuelve un DTO `{ id, name, email }`:** el resto de la app nunca recibe el token ni la sesión completa.
- **El logout invalida la sesión en el servidor:** como las sesiones viven en la base, `signOut` borra la fila y la cookie anterior deja de servir al instante, en cualquier navegador. Con un JWT autocontenido esto no sería posible sin una lista de revocación.
- **Sesiones expiradas:** Better Auth ignora las sesiones cuyo `expiresAt` ya pasó, así que `requireSession()` redirige al login sin código adicional.
- **`useActionState` en lugar de `useFormStatus`:** además del estado de carga, permite mostrar un error si el logout falla. En ese caso el mensaje es genérico y el detalle queda solo en el log del servidor.
- **La sesión no se lee en el nivel superior del layout:** si lo hiciera, toda la página esperaría a la base. El nombre del médico se carga dentro de `<Suspense>`, como recomienda la guía de Cache Components.
- **`unstable_doesMiddlewareMatch`:** la documentación de Next 16.4.5 la llama `unstable_doesProxyMatch`, pero el paquete todavía la exporta con el nombre viejo.

---

## US-06: Crear layout principal y menú de navegación

**Fecha:** 2026-11-09

### Qué se hizo

- Se armó el layout privado (`src/app/(private)/layout.tsx`):
  - Un menú lateral, que en escritorio se colapsa a íconos y en móvil se convierte en un panel deslizable.
  - Un header con el nombre y el email del médico, y el botón "Cerrar sesión".
  - El área de contenido.
- El menú tiene una sola opción, "Pacientes", y marca la sección activa (también en sus subrutas).
- Se creó `/patients` como página placeholder ("Próximamente"). La US-07 la va a reemplazar por el ABM.
- La pantalla principal muestra un mensaje de bienvenida que invita a usar el menú.
- Cada página define su título, y un *template* agrega el nombre del sistema: "Pacientes | Sistema de Gestión Médica".
- Se agregaron 5 tests (24 en total) para la configuración del menú y la lógica de "sección activa".

### Herramientas y para qué las usamos

- **Sidebar de shadcn/ui** (`pnpm dlx shadcn@latest add sidebar`): resuelve el menú lateral, el colapso, el atajo `Ctrl+B`, el panel móvil (un `Sheet`) y la accesibilidad. Además agregó `sheet`, `tooltip` y el hook `useIsMobile`.
- **Layouts anidados:** el layout raíz envuelve al layout privado, y este a cada página. El layout privado persiste entre navegaciones: al ir de `/` a `/patients`, solo se reemplaza el contenido; el menú y el header no se vuelven a montar.
- **`usePathname()`:** hook de Next que devuelve la URL actual. Lo usa `NavMain` para marcar la sección activa. Por eso es el único componente del menú que es Client Component.
- **Prop `render` de Base UI:** permite que `SidebarMenuButton` se renderice como un `<Link>` de Next, con los estilos del menú y la navegación del lado del cliente. Es el equivalente a `asChild` de Radix.
- **`useSyncExternalStore`:** API de React para suscribirse a una fuente externa (acá, el media query del ancho de la pantalla).
- **`metadata.title.template`:** cada página define solo su nombre ("Pacientes"), y el layout raíz agrega el resto.

### Decisiones

- **El menú se define como datos:** `NAV_ITEMS`, en `src/components/layout/navigation.ts`, es la única fuente de las secciones. Agregar un módulo es agregar una entrada; no hay que tocar el layout ni el sidebar.
- **Separación de responsabilidades:**
  - `navigation.ts` define *qué* secciones hay.
  - `NavMain` decide *cuál* está activa.
  - `AppSidebar` y `AppHeader` arman la interfaz.
  - El layout solo compone las piezas.
  - Las páginas tienen el contenido.

  Ninguna de estas piezas sabe nada de pacientes.
- **`isActivePath` compara contra `href + "/"`:** un simple `startsWith("/patients")` también marcaría una ruta hermana como `/patients-archive`.
- **Placeholder en `/patients`:** permite probar la navegación y el menú activo de verdad, sin adelantar lógica de la US-07. Igual llama a `requireSession()`, como toda página privada.
- **`useIsMobile` reescrito con `useSyncExternalStore`:** la versión generada por shadcn hacía `setState` dentro de un `useEffect`, y ESLint (`react-hooks/set-state-in-effect`) lo marcó como error porque provoca renders en cascada. En el servidor asume escritorio, y el CSS oculta el menú de escritorio en móvil hasta que el cliente toma el control.
- **Textos de accesibilidad en español:** se tradujeron los textos para lectores de pantalla que shadcn trae en inglés ("Toggle Sidebar", "Sidebar").
- **Botón propio para colapsar el menú en escritorio** (`SidebarCollapseButton`): un botón circular en el borde del sidebar, con una flecha que indica hacia dónde se mueve (`‹` contraer, `›` expandir). Reemplaza al ícono de panel del header, que no comunicaba bien la acción. Cambia `aria-label` y `aria-expanded` según el estado. En móvil no se muestra: ahí el menú se abre con el botón del header, que solo aparece en pantallas chicas.
- **`SidebarInset` provee el `<main>`:** las páginas privadas usan un `<div>` como raíz, para no anidar dos `<main>`, que es HTML inválido.
- **El estado del menú (abierto o colapsado) no se recuerda entre visitas:** el Sidebar lo guarda en la cookie `sidebar_state`, pero para leerla habría que llamar a `cookies()` en el layout, lo que con Cache Components bloquearía toda la página. Siempre arranca expandido.
- **Servidores de prueba huérfanos:** al detener los `next start` de las pruebas de la US-05, el proceso de Node quedó vivo y seguía sirviendo el build viejo. Ahora el servidor se lanza con `exec` para que, al detenerlo, se cierre el proceso de Node.

---

## US-07: Crear modelo y listado de pacientes

**Fecha:** 2026-11-11

### Qué se hizo

- Se creó el modelo `Patient` con la migración `add_patient`.
  - **Obligatorios:** nombre, apellido, DNI y fecha de nacimiento.
  - **Opcionales:** teléfono, email, cobertura (obra social o prepaga) y número de afiliado.
  - Cada paciente pertenece obligatoriamente a un médico (`doctorId`, con clave foránea a `user`).
- Se creó la capa de datos de pacientes en `src/features/patients/`:
  - `repository.ts`: la consulta Prisma.
  - `queries.ts`: `getMyPatients()`, que toma al médico de la sesión.
  - `utils.ts`: formato de fechas, edad y DNI.
- Se reemplazó el placeholder de `/patients` por el listado real:
  - Una tabla en escritorio y tarjetas en celular.
  - Un contador de pacientes y un skeleton mientras carga.
  - Un estado vacío y un estado de error con un botón "Reintentar" (`error.tsx`).
- El seed ahora crea tres médicos ficticios: Ana con 8 pacientes, Bruno con 3 y Carla sin pacientes. Sirven para probar el aislamiento entre médicos y el estado vacío.
- La base de desarrollo se recreó con ICU en español para ordenar bien los apellidos.
- Se agregaron 14 tests (38 en total): utilidades, consultas y repositorio.

### Herramientas y para qué las usamos

- **Relaciones de Prisma (`@relation`):** `Patient.doctor` y `User.patients` describen la relación 1:N (un médico, muchos pacientes). Prisma genera la clave foránea, y PostgreSQL garantiza que cada paciente apunte a un médico existente.
- **`select` de Prisma + DTO (`PatientListItem`):** la consulta trae solo las columnas que muestra el listado. `satisfies Prisma.PatientSelect` valida la forma contra los tipos generados.
- **Índices compuestos:** `@@unique([doctorId, documentNumber])` y `@@index([doctorId, lastName, firstName])`.
- **`error.tsx`:** un *error boundary* de Next. Si la página falla al renderizar, muestra este componente en lugar de la página, mientras el menú y el header siguen visibles. `retry()` vuelve a pedir los datos al servidor.
- **`unstable_rethrow`:** dentro de un `try/catch`, vuelve a lanzar los errores internos de Next (como el de `redirect()`) para no romper la redirección al login.
- **Componentes `Table` y `Empty` de shadcn/ui:** la tabla del listado y los estados vacío y de error.
- **ICU (International Components for Unicode):** la biblioteca que usa PostgreSQL para ordenar y comparar texto según las reglas de un idioma.

### Decisiones

- **El DNI se guarda como texto:** es un identificador, no una cantidad. No se hacen cuentas con él, y como texto conserva los ceros a la izquierda. Se guarda sin puntos y se formatea al mostrarlo (`30.111.222`).
- **`@@unique([doctorId, documentNumber])` y no un DNI único global:** los pacientes no se comparten. Si dos médicos atienden a la misma persona, cada uno tiene su propio registro; lo que no se permite es que un mismo médico la cargue dos veces.
- **`onDelete: Restrict`:** PostgreSQL impide borrar un médico que tiene pacientes. Con `Cascade`, eliminar un usuario borraría sus pacientes sin aviso.
- **`birthDate` es `@db.Date`:** una fecha de nacimiento no tiene hora. Prisma la devuelve como medianoche UTC, así que se formatea y se calcula la edad en UTC. En hora de Argentina (UTC-3) esa medianoche todavía es el día anterior.
- **ID con UUID v7** (`@default(uuid(7))`): no es adivinable como un autoincremental, y como está ordenado por tiempo, las filas nuevas se insertan al final del índice. Lo genera Prisma Client, no la base.
- **El índice `[doctorId, lastName, firstName]` sigue la forma de la consulta:** filtra por médico y ordena por apellido y nombre, así PostgreSQL puede leer las filas ya ordenadas.
- **Repositorio y consultas separados:** el repositorio confía en el `doctorId` que recibe. Por eso solo lo llama `getMyPatients()`, que no acepta parámetros y obtiene el ID de la sesión. No hay ningún camino desde el navegador para pedir los pacientes de otro médico.
- **Lectura con un Server Component:** el listado se consulta en el servidor y al navegador llega HTML. No hace falta un endpoint de API ni JavaScript para obtener los datos.
- **Base caída ≠ "sin sesión":** si PostgreSQL no responde, Better Auth lanza un error (no devuelve `null`), así que no se manda al médico al login por error. El detalle (`ECONNREFUSED`) queda solo en el log del servidor; el navegador recibe un mensaje genérico y un código de referencia (`digest`).
- **El header tolera errores:** el nombre del médico se carga en el layout, que `patients/error.tsx` no cubre. Si esa consulta falla, el header se muestra sin el nombre, en lugar de que toda la pantalla termine en el error genérico de Next.
- **Base con ICU `es-AR`:** la imagen `postgres:17-alpine` usa musl, que no implementa el orden por idioma, y ordenaba por bytes ("Álvarez" quedaba después de "Sánchez"). Se agregó `POSTGRES_INITDB_ARGS="--locale-provider=icu --icu-locale=es-AR"` en `docker-compose.yml` y se recreó el volumen. Ordenar en TypeScript se descartó porque deja de servir cuando la base pagine (US-12).
- **Sin React Testing Library ni tests de integración todavía:** los componentes y el aislamiento contra una base real se verificaron con pruebas e2e manuales con los tres médicos. Los tests de interfaz y de integración quedan para la US-13.

---

## US-08: Implementar alta de pacientes

**Fecha:** 2026-11-15

### Qué se hizo

- Se creó la página `/patients/new` con un formulario dividido en tres grupos: datos personales, contacto y cobertura médica.
  - Obligatorios: nombre, apellido, DNI y fecha de nacimiento, marcados con `*`.
  - Opcionales: teléfono, email, obra social o prepaga y número de afiliado.
- Se agregó el botón "Nuevo paciente" en el listado y en el estado vacío.
- Se creó un schema Zod compartido (`schemas/patient-schema.ts`). Lo usa el formulario, para dar feedback inmediato, y la Server Action `createPatient`, como validación real.
- La Server Action obtiene al médico de la sesión, valida, guarda con `insertPatient` y, si el DNI está duplicado, devuelve el error en ese campo.
- Al guardar, aparece el toast "Paciente registrado" y se vuelve al listado, que ya incluye al paciente nuevo.
- Se agregaron 34 tests (72 en total): schema, Server Action y repositorio.

### Herramientas y para qué las usamos

- **React Hook Form + `zodResolver`:** valida en el navegador con el mismo schema que el servidor. `setError` muestra en cada campo los errores que devuelve el servidor (por ejemplo, el DNI duplicado), y `setFocus` lleva el foco al primero.
- **Entrada y salida de un schema Zod** (`z.input` y `z.output`): el formulario maneja texto (`"30.111.222"`, `"1983-05-14"`, `""`), y el schema lo transforma en datos listos para la base (`"30111222"`, `Date` en UTC, `null`). `useForm<Input, unknown, Output>` le indica a RHF los dos tipos.
- **`revalidatePath("/patients")`:** después de guardar, invalida el render cacheado del listado, para que muestre al paciente nuevo.
- **sonner** (componente `Sonner` de shadcn/ui): notificaciones flotantes (*toasts*). El `<Toaster />` está en el layout raíz, así que el toast sobrevive a la navegación del formulario al listado. Lo vamos a reutilizar en la edición y la baja.
- **Códigos de error de Prisma:** `P2002` significa "se violó una restricción única". El repositorio lo traduce a `DuplicateDocumentNumberError`, un error del dominio que la acción sabe manejar.

### Decisiones

- **El DNI duplicado lo detecta la base, no una consulta previa.** Con un "¿ya existe?" seguido de un `INSERT`, dos pedidos simultáneos (por ejemplo, un doble clic) pasarían los dos el chequeo y se guardarían ambos (una *condición de carrera*). Se inserta directamente y la restricción `@@unique([doctorId, documentNumber])` de la US-07 rechaza el duplicado. Se verificó contra PostgreSQL real: de dos altas simultáneas, una se guarda y la otra se rechaza, y otro médico puede registrar el mismo DNI.
- **"Pacientes activos" queda para la US-11:** hoy no hay baja lógica, así que la restricción aplica a todos los pacientes. Cuando llegue `deletedAt`, se va a convertir en un índice único parcial (`WHERE "deletedAt" IS NULL`).
- **El formulario envía los valores crudos** (`getValues()`), no los ya transformados. El servidor vuelve a validar y normalizar con el mismo schema, y no se envía un `Date` donde el schema espera texto.
- **Se ignora cualquier `doctorId` enviado por el navegador:** Zod descarta las claves que no están en el schema, y el repositorio recibe el ID de la sesión. Hay un test que lo verifica.
- **El DNI se acepta con o sin puntos y se guarda solo con dígitos** (7 u 8). El email se guarda en minúsculas y los opcionales vacíos como `null`.
- **Fecha de nacimiento con `<input type="date">` nativo:** en celular abre el selector del sistema, y el valor llega como `YYYY-MM-DD`, sin ambigüedad de formato. Se validan las fechas inexistentes (`2001-02-30`), las futuras y las anteriores a 1900.
- **El número de afiliado exige cobertura:** es una regla entre campos, resuelta con `superRefine`. Zod la evalúa cuando el resto de los campos ya es válido.
- **Los links con estilo de botón son `<Link className={buttonVariants()}>`, no `<Button render={<Link />}>`.** Al renderizarse como `<a>`, el `Button` de Base UI agrega `role="button"`, y un lector de pantalla anunciaría "botón" para algo que navega. Lo detectaron las pruebas e2e.
- **Se quitó `next-themes`:** shadcn lo agregó junto con sonner solo para leer el tema activo. La app todavía no tiene modo oscuro, así que el `Toaster` usa `theme="light"`.

---

## US-08b: Normalizar teléfonos de pacientes a formato internacional (E.164)

**Fecha:** 2026-11-16

Story agregada al backlog durante la US-08. Al cargar pacientes de prueba, los teléfonos quedaban guardados en formatos distintos (`+54 9 11…`, `11 15…`, `1131…`), lo que impediría buscarlos, compararlos o usarlos en integraciones (WhatsApp, SMS).

### Qué se hizo

- Los teléfonos se guardan en **E.164** (`+5491155550101`) y se muestran en formato nacional (`011 15-5555-0101`), o internacional si son de otro país.
- Se creó `src/features/patients/phone.ts`, que concentra toda la lógica de teléfonos:
  - `normalizePhone`: cualquier formato → E.164, o `null` si el número es inválido.
  - `formatPhone`: E.164 → formato legible.
  - `planPhoneMigration`: decide qué hacer con cada fila en la migración.
- El schema Zod valida y normaliza el teléfono con `normalizePhone`, en el cliente y en el servidor.
- El campo del formulario tiene una ayuda ("Con código de área. Para celulares, incluí el 15 o el 9."). Ahora la ayuda de cada campo también se asocia con `aria-describedby`.
- Se agregó la migración de datos `pnpm db:normalize-phones`, con modo `--dry-run`.
- El seed normaliza sus teléfonos al guardarlos y falla si alguno es inválido.
- Se agregaron 25 tests (97 en total).

### Herramientas y para qué las usamos

- **`libphonenumber-js`:** la versión en JavaScript de la biblioteca de teléfonos de Google. Conoce el plan de numeración de cada país: códigos de área, el `9` de los celulares argentinos, el `15` y la longitud correcta de cada número.
- **E.164:** el estándar internacional para teléfonos (`+`, código de país y número, sin espacios). Es único para cada número, se puede comparar y buscar, y lo aceptan directamente las APIs de SMS y WhatsApp.
- **Migración de datos:** un script que cambia el *contenido* de filas existentes, a diferencia de una migración de Prisma, que cambia la *estructura* de las tablas. No se puede hacer en SQL porque necesita las reglas de `libphonenumber-js`.

### Decisiones

- **Separar almacenamiento y presentación:** se guarda un formato canónico y se formatea al mostrar. Es el mismo criterio que el DNI (`30111222` → `30.111.222`) y la fecha de nacimiento.
- **Metadata `max` en lugar de `min`:** `min` solo verifica la longitud del número, mientras que `max` valida contra el plan de numeración real, que es lo que pide la story. Cuesta 51 KB comprimidos de JavaScript, pero solo los descarga `/patients/new`, porque Next divide el código por ruta. El listado formatea los teléfonos en el servidor, así que no suma JavaScript al navegador.
- **Un número sin `15` ni `9` se guarda como fijo:** en Argentina, `11 5555-0101` puede ser un fijo o un celular escrito sin su prefijo, y no hay forma de deducirlo. Se guarda como fijo (la lectura técnicamente correcta), y el formulario indica cómo cargar un celular.
- **Se rechazan las letras antes de validar:** `libphonenumber-js` interpreta las letras como las teclas de un teléfono (`CASA` → `2272`), lo que es correcto para números como `0800-FLORES`, pero no tiene sentido en este formulario.
- **La migración es segura:**
  - Es idempotente: lo que ya está en E.164 no se toca, y correrla dos veces da el mismo resultado.
  - Aplica todas las actualizaciones en una sola transacción.
  - Nunca borra ni modifica lo que no puede interpretar; lo lista para corregirlo a mano.
  - `formatPhone` muestra esos valores tal cual, sin romper la pantalla.
- **La validación encontró datos inválidos en el seed:** los dos teléfonos de Córdoba del seed de la US-07 (`+54 9 351 5555-0201`) tenían un dígito de más. En Argentina, el código de área más el número suman 10 dígitos. La migración los reportó en lugar de "corregirlos", y se arreglaron en el seed. Es un ejemplo de por qué conviene validar contra el plan de numeración y no solo la longitud.

---

## US-09: Visualizar detalle de paciente

**Fecha:** 2026-11-17

### Qué se hizo

- Se creó la ruta dinámica `/patients/[patientId]`, con los datos administrativos del paciente en tres secciones: datos personales, contacto y cobertura. Va a una columna en móvil y a dos desde `sm`. El teléfono y el correo son links (`tel:` y `mailto:`).
- El nombre del paciente en el listado es un link al detalle. En móvil, toda la tarjeta es clickeable.
- La consulta y la autorización:
  - `getMyPatient(id)` (en `queries.ts`) toma al médico de la sesión, valida que el ID sea un UUID y llama a `findPatientForDoctor(doctorId, id)`.
  - `findPatientForDoctor` (en `repository.ts`) filtra por `id` **y** `doctorId` en la misma consulta.
- Estados:
  - `not-found.tsx`: el mismo mensaje para un ID inválido, uno inexistente o un paciente de otro médico.
  - `error.tsx`: si falla la base, con Reintentar y un link al listado.
  - Un skeleton mientras carga.
- Se extrajo `src/components/load-error.tsx`, la UI común de los error boundaries, que ahora usan el listado y el detalle.
- El menú lateral (`NavMain`) quedó dentro de un `<Suspense>`. Ver decisiones.
- Se agregaron 14 tests (111 en total).

### Herramientas y para qué las usamos

- **Rutas dinámicas (`[patientId]`):** una carpeta entre corchetes captura un segmento de la URL. Next pasa su valor en la prop `params`, que es una promesa. El tipo `PageProps<"/patients/[patientId]">` lo genera `next typegen`.
- **`notFound()` y `not-found.tsx`:** `notFound()` corta el render y muestra el `not-found.tsx` más cercano.
- **`z.uuid()` (Zod):** valida el formato del ID antes de consultar la base.

### Decisiones

- **Un paciente ajeno es indistinguible de uno inexistente:**
  - No se busca el paciente para después revisar el médico: las dos condiciones están en el mismo `WHERE`, así que no existe un chequeo de pertenencia que alguien pueda olvidar.
  - Se responde "no encontrado" (y no "prohibido"), porque un 403 confirmaría que el ID existe en otra cuenta.
  - Verificado por HTTP: con la sesión de Ana, el ID de un paciente de Bruno muestra el mismo "no encontrado" que un ID inventado, y el HTML no contiene ningún dato de Bruno.
- **Validar el UUID antes de consultar:** la columna es `@db.Uuid`, y PostgreSQL responde con un error a un valor como `abc`. Sin la validación, esa URL mostraría "No pudimos cargar el paciente" en lugar de "No encontrado", y dejaría una consulta fallida en los logs.
- **El título de la pestaña es "Paciente", sin el nombre:** los títulos quedan en el historial del navegador y en los marcadores. En un sistema médico conviene no guardar ahí nombres de pacientes. El nombre se ve en el `<h1>`.
- **Código HTTP 200 en "no encontrado":**
  - Con Cache Components, la página envía primero el shell estático (layout y menú) y después el contenido por streaming. Cuando `notFound()` se ejecuta, el código HTTP ya se envió.
  - Next muestra igual la UI de no encontrado y agrega `<meta name="robots" content="noindex">`.
  - Para un área privada no tiene impacto. La alternativa (bloquear la página hasta consultar la base) haría más lenta cada visita al detalle.
- **El menú lateral dentro de `<Suspense>`:**
  - El build falló con la ruta nueva: en `/patients/[patientId]` el pathname no se conoce al prerenderizar, así que `usePathname()` suspende. Eso afecta incluso al menú del layout.
  - Siguiendo la documentación de Next, `NavMain` va dentro de un `<Suspense>` cuyo fallback muestra los mismos links sin marcar el activo.
  - En las rutas estáticas el pathname se resuelve en el build y el fallback nunca se ve.
- **`PatientDetail` comparte la forma de `PatientListItem`:** hoy el listado ya muestra todos los datos administrativos. Tener un tipo propio permite que el detalle sume campos sin tocar el listado.
- **Sin fecha de alta ni de modificación:** son timestamps, y mostrarlos bien requiere manejar la zona horaria de Argentina. Se agregarán cuando una story lo necesite.

---

## US-10: Modificar datos de pacientes

**Fecha:** 2026-11-17

### Qué se hizo

- El detalle del paciente tiene un botón **Editar**, que lleva a `/patients/[patientId]/edit`. Ahí está el formulario del alta, precargado con los datos actuales.
- Al guardar se muestra un toast "Cambios guardados" y se vuelve al detalle, que ya muestra los datos nuevos.
- El detalle muestra la **última modificación** (`17/11/2026 15:42`, en hora de Argentina) dentro de un `<time>`.
- Se agregaron:
  - `updatePatient` (Server Action) y `updatePatientForDoctor` (repositorio).
  - `toPatientFormValues`, que convierte un paciente guardado en los valores del formulario.
  - `formatDateTime`.
- `PatientForm` pasó a ser genérico. `CreatePatientForm` y `EditPatientForm` definen la acción y qué pasa al guardar.
- El resultado de las acciones, los mensajes y `firstErrorPerField` se movieron a `actions/patient-action-result.ts`, compartido por las dos acciones.
- Se agregaron 27 tests (138 en total).

### Herramientas y para qué las usamos

- **`updateMany` de Prisma:** genera un `UPDATE … WHERE` con cualquier filtro y devuelve cuántas filas cambió. Lo usamos para que la pertenencia y la escritura sean una sola sentencia.
- **`@updatedAt` de Prisma:** el campo existe desde la US-07. Prisma lo actualiza en cada `update` o `updateMany`, sin código propio.
- **`Function.prototype.bind` con Server Actions:** `updatePatient.bind(null, id)` crea una acción que ya recibe el ID como primer argumento.
- **`Intl.DateTimeFormat` con `timeZone`:** formatea un instante en la zona horaria de Argentina, sin importar en qué zona corre el servidor.

### Decisiones

- **Se reutiliza el formulario, pero no las reglas de negocio:**
  - El formulario y el schema Zod son comunes.
  - Cada operación tiene su Server Action, porque las reglas difieren: editar exige que el paciente exista y sea del médico.
  - `PatientForm` no tiene ningún `if (isEdit)`: recibe la acción, los valores iniciales, los textos y un callback `onSuccess`.
- **Wrappers cliente para el éxito:** un Server Component no puede pasarle funciones a un Client Component (no son serializables); sí puede pasarle Server Actions. Por eso `onSuccess` (el toast y la navegación) vive en `CreatePatientForm` y `EditPatientForm`, que son Client Components.
- **El ID ligado no es confiable:**
  - Los argumentos de `.bind` viajan desde el navegador como cualquier otro dato, así que la acción valida el UUID y la pertenencia la decide el `WHERE`.
  - Verificado por HTTP: se extrajo el ID de la acción del JavaScript del navegador y se la llamó con la sesión de Ana y el ID de un paciente de Bruno. Respondió "No encontramos este paciente" y el paciente de Bruno quedó intacto.
- **`updateMany` en lugar de leer y después escribir:**
  - Leer el paciente, verificar el médico y después actualizar deja una ventana entre la lectura y la escritura, y una regla que alguien puede olvidar.
  - Con `updateMany({ where: { id, doctorId } })`, la base hace las dos cosas juntas.
  - Si el resultado es 0 filas, el paciente no existe o es ajeno, sin distinguir entre los dos casos.
- **DNI duplicado:** lo resuelve la misma restricción única que en el alta. Conservar el propio DNI no genera conflicto, porque es la misma fila (verificado contra la base).
- **Precarga y "ida y vuelta":**
  - `toPatientFormValues` muestra el DNI con puntos, la fecha como `YYYY-MM-DD` en UTC y el teléfono en formato nacional. Los valores vacíos se muestran como `""`.
  - Un test garantiza que guardar sin tocar nada deja exactamente los mismos datos, incluidos los teléfonos fijos, los extranjeros y los DNI de 7 dígitos.
- **Valores en el HTML del servidor:** React Hook Form carga los `defaultValues` recién al hidratar, así que el HTML llegaba con el formulario vacío (lo detectó la verificación por HTTP). Ahora cada input recibe también `defaultValue` y el formulario se ve completo desde el primer render.
- **La última modificación, en hora de Argentina:**
  - `updatedAt` es un instante real, a diferencia de la fecha de nacimiento, que es solo un día.
  - El servidor puede correr en UTC, así que la zona horaria es explícita (`America/Argentina/Buenos_Aires`). Un test cubre el caso cerca de la medianoche, donde la fecha en UTC ya es el día siguiente.
- **El título de la pestaña es "Editar paciente", sin el nombre**, por el mismo motivo que en el detalle.
- **Fuera de alcance:**
  - Las ediciones concurrentes: si dos pestañas editan el mismo paciente, gana la última.
  - El aviso de "cambios sin guardar".

---

## US-11: Implementar baja lógica de pacientes

**Fecha:** 2026-11-23

Story hecha en parte por el usuario, con guía paso a paso: el campo, la migración y la primera parte del repositorio. El resto lo completó Claude.

### Qué se hizo

- **Modelo:** campo `deactivatedAt DateTime?` (migración `add_patient_deactivated_at`). `null` = activo; una fecha = inactivo desde ese momento.
- **Repositorio:**
  - `findPatientsByDoctor(doctorId, status)` filtra por estado.
  - `deactivatePatientForDoctor` y `reactivatePatientForDoctor` usan `updateMany` y filtran por médico y por estado esperado.
  - `findPatientByDocumentNumber` busca un paciente por DNI, para explicar un DNI duplicado.
  - `updatePatientForDoctor` ahora exige que el paciente esté activo.
- **Server Actions:** `deactivatePatient` y `reactivatePatient` (`actions/change-patient-status.ts`).
- **DNI de un paciente inactivo:** `duplicateDniResult` (`actions/duplicate-dni.ts`), compartido por el alta y la edición, informa el caso y devuelve `inactivePatientId`. El formulario muestra un link "Ver paciente inactivo".
- **Detalle:**
  - Paciente activo: botones **Editar** y **Dar de baja** (con un `AlertDialog` de confirmación y un toast con "Deshacer").
  - Paciente inactivo: un aviso "Paciente inactivo" con la fecha de baja y el botón **Reactivar**.
- **Edición:** la página de un paciente inactivo muestra un aviso en lugar del formulario.
- **Listado:**
  - Filtro **Activos / Inactivos** con links (`?status=inactive`); el valor se valida con `patientStatusSchema`.
  - Un estado vacío propio para los inactivos, y contadores "N pacientes inactivos".
- **Seed:** Ricardo Benítez, paciente inactivo de Ana.
- **`patientIdSchema`:** el UUID de un paciente, compartido por la consulta y las acciones.
- **Tests:** 30 nuevos (168 en total).

### Herramientas y para qué las usamos

- **Soft delete (baja lógica):** se marca la fila en lugar de borrarla. Conserva los datos, permite deshacer y, en el futuro, que turnos o consultas sigan apuntando al paciente.
- **`AlertDialog` de shadcn/ui** (`pnpm dlx shadcn@latest add alert-dialog`): la confirmación. A diferencia de `confirm()`, es accesible (el foco va al diálogo, se cierra con Escape y lo anuncian los lectores de pantalla) y respeta el diseño. A diferencia de un `Dialog` común, no se cierra al hacer clic afuera: obliga a elegir.
- **`searchParams`:** el filtro vive en la URL. Sobrevive a una recarga, se puede compartir y funciona con "Atrás". Se filtra en el servidor.
- **`.catch()` de Zod:** `z.enum([...]).catch("active")` convierte cualquier valor desconocido de la URL en el valor por defecto, en lugar de un error.

### Decisiones

- **Una columna de fecha en lugar de un booleano o un enum:** registra el estado y cuándo cambió, sin dos columnas que puedan contradecirse. Es una columna que admite `null`, así que la migración no reescribe filas: los pacientes existentes quedan activos sin una migración de datos.
- **El DNI sigue siendo único entre activos e inactivos** (decisión del usuario):
  - Un DNI es una persona, y un registro conserva toda su historia.
  - Ante un DNI repetido, la app sugiere reactivar en lugar de duplicar.
  - Consecuencia: la restricción `@@unique([doctorId, documentNumber])` no cambia, y **la reactivación nunca puede chocar** con otro paciente.
  - Se descartó el índice único parcial (`WHERE "deactivatedAt" IS NULL`) que se había anticipado en la US-10, porque habría permitido dos registros de la misma persona.
- **Los inactivos no se editan** (decisión del usuario): una baja significa "ya no lo administro". La regla está en el `WHERE` del `UPDATE`; la página de edición solo evita mostrar un formulario que no se podría guardar.
- **El estado esperado va en el `WHERE`:**
  - `deactivatedAt: null` al dar de baja y `{ not: null }` al reactivar.
  - Repetir la operación no encuentra filas y conserva la fecha original. Verificado por HTTP: la segunda baja responde con un error y la fecha no cambia.
- **Mensajes que no revelan de más:** "no figura entre tus pacientes activos" cubre a un paciente inexistente, ajeno o ya inactivo, igual que en la US-09.
- **Reactivar no pide confirmación:** es inofensivo y fácil de deshacer. La baja sí la pide, y además el toast ofrece "Deshacer".
- **El estado vacío de activos dice "No tenés pacientes activos"** (antes decía "Todavía no tenés pacientes registrados"): el médico puede tener inactivos.
- **La cancelación del diálogo no tiene test automático:** probar componentes requiere React Testing Library, que se incorpora en la US-13. Se verificó a mano, y la acción solo se llama desde el botón de confirmar.
- **Verificación por HTTP**, con llamadas directas a las Server Actions:
  - Baja, baja repetida, edición de un inactivo, reactivación y reactivación de un activo.
  - Ana dando de baja a un paciente de Bruno: rechazado, y el paciente sigue activo para Bruno.
  - Sin sesión: 307.
  - El detalle de un inactivo conserva todos sus datos.

---

## US-12: Implementar búsqueda, filtros y paginación

**Fecha:** 2026-12-04

### Qué se hizo

- **Buscador** en `/patients`: por nombre, apellido o DNI (con o sin puntos), sin distinguir mayúsculas ni acentos. Se combina con las pestañas Activos / Inactivos.
- **Paginación** de 10 pacientes por página, con "Mostrando 11–20 de 37" y los links Anterior y Siguiente.
- **Todo en la URL:** `/patients?status=inactive&q=gomez&page=2`, validada con `patientListParamsSchema`. `patientsHref` arma URLs canónicas, sin valores por defecto.
- **Columna `searchText`** (migración `add_patient_search_text`), que el repositorio completa al crear y editar.
- **Migración de datos** `pnpm db:backfill-search-text`, para completar `searchText` en los pacientes existentes. Probada con `--dry-run`, una corrida real (14 filas) y una segunda corrida sin cambios.
- **Consulta paginada:** `findMany` y `count` en una transacción, ordenadas por apellido, nombre e `id`.
- **Estados vacíos:** búsqueda sin resultados (con un link para limpiarla) y página fuera de rango (con un link a la última página).
- **Seed:** 6 pacientes más para Ana (14 activos, 2 páginas), con apellidos acentuados (Núñez, Agüero, Ibáñez) y dos homónimos "Gómez, Juan".
- **Tests:** 43 nuevos (211 en total).
- **Cambios del entorno**, a pedido del usuario:
  - `.gitignore` ignora las skills de IA instaladas localmente (`.agents/`, `.windsurf/`, `.claude/skills/` y `skills-lock.json`).
  - CLAUDE.md importa `AGENTS.md` (`@AGENTS.md`), para que Claude Code siempre lea la regla de Next sobre su documentación.

### Herramientas y para qué las usamos

- **`searchParams`:** los parámetros de la URL llegan a la página como una promesa. Con Cache Components son datos del request, así que se leen dentro de `<Suspense>`.
- **Debounce:** esperar a que el usuario deje de escribir antes de buscar. Se implementó con `setTimeout` y `clearTimeout`, sin bibliotecas.
- **`router.replace` y `useTransition`:** el buscador cambia la URL sin agregar una entrada al historial por cada letra. La transición mantiene la lista anterior visible y muestra un indicador mientras llega la nueva.
- **`String.prototype.normalize("NFD")`:** separa cada letra de su tilde ("á" → "a" + "´"); después se eliminan las marcas (`\p{M}`).
- **Paginación por offset (`skip`/`take`) y `count`** de Prisma, en un `$transaction`.

### Decisiones

- **Búsqueda sin acentos con una columna normalizada** (decisión del usuario):
  - `searchText` la calcula una única función, `buildSearchText`. La búsqueda normaliza lo que se escribe con la misma función, así que las dos puntas no pueden divergir.
  - **Alternativa descartada: la extensión `unaccent` de PostgreSQL.** Prisma no la soporta en sus consultas (habría que escribir SQL a mano), y tendríamos dos normalizaciones (SQL y JS) que podrían diferir.
  - **Costo:** todo lo que escriba pacientes tiene que pasar por el repositorio (o usar `buildSearchText`), y las filas previas necesitaron una migración de datos.
- **Cada palabra debe coincidir (AND).** Cada una puede estar en el nombre, en el apellido o, si es un número, al principio del DNI. Se conservan solo letras, dígitos, apóstrofos y guiones: eso descarta los comodines de `LIKE` (`%` y `_`).
- **Paginación por offset y no por cursor:**
  - La paginación por cursor ("los 10 siguientes a este paciente") es más eficiente con muchas filas y no se desfasa si cambian los datos, pero no permite saltar a "la página 3" ni mostrar el total.
  - Con cientos de pacientes por médico, el offset es simple y suficiente.
- **Orden determinista:** sin el `id` como desempate, PostgreSQL puede devolver en cualquier orden las filas con el mismo apellido y nombre, y un paciente podría repetirse o desaparecer entre páginas. Verificado con los dos "Gómez, Juan": las 14 filas aparecen una sola vez entre las dos páginas.
- **`count` en la misma transacción que la página**, para que el total y las filas se lean del mismo estado de la base.
- **Sin índice de texto (trigramas):**
  - `contains` se traduce a `LIKE '%texto%'`, que no usa índices comunes. Pero el `WHERE "doctorId"` ya acota la búsqueda a los pacientes de un médico (cientos).
  - Un índice GIN de trigramas (`pg_trgm`) convendría con decenas de miles de pacientes por médico.
- **Evitar consultas innecesarias:**
  - Debounce de 300 ms.
  - El buscador no navega si los términos normalizados no cambiaron (por ejemplo, "Gómez " y "gomez").
  - `router.replace` en lugar de `push`.
  - Cambiar la búsqueda o el estado vuelve a la página 1.
- **La URL es entrada del usuario:**
  - `page=abc` → página 1.
  - Un `q` repetido → sin búsqueda.
  - `q` se limita a 100 caracteres.
  - Una página fuera de rango muestra un aviso, no un error.
- **El buscador también es un `<form method="get">`:** Enter funciona aunque el JavaScript todavía no haya cargado. El estado se conserva con un campo oculto.
- **El contador usa `role="status"`:** un lector de pantalla anuncia "Mostrando 1–3 de 3 pacientes" después de cada búsqueda.
- **Lint detectó un error real:** el buscador modificaba un `ref` durante el render (`react-hooks/refs`), y React puede renderizar más de una vez o descartar un render. Se reemplazó por estado.
- **Verificación por HTTP:**
  - Búsqueda por nombre, apellido, DNI con puntos, sin acentos y con varias palabras.
  - Filtro de estado combinado con búsqueda.
  - Orden estable entre páginas y al recargar.
  - Una página fuera de rango y comodines en la búsqueda.
  - **Aislamiento:** Ana busca "torres" (paciente de Bruno) y no obtiene resultados; Bruno sí lo encuentra.

---

## US-13: Implementar testing de los flujos principales

**Fecha:** 2026-12-04

### Qué se hizo

- **Tres tipos de tests**, separados en "projects" de Vitest:

  | Tipo | Archivos | Entorno |
  | --- | --- | --- |
  | Unitarios | `*.test.ts` | Node, con mocks |
  | Componentes | `*.test.tsx` | jsdom + React Testing Library |
  | Integración | `*.integration.test.ts` | Node + PostgreSQL de test |

- **Comandos:** `pnpm test` (unitarios + componentes, sin Docker), `pnpm test:integration` y `pnpm test:all` (todo).
- **Base de datos de test** (`src/test/integration/`):
  - Una base separada en el mismo contenedor: el nombre de `DATABASE_URL` más `_test`, o `TEST_DATABASE_URL`.
  - `global-setup.ts` la crea si no existe y le aplica las migraciones con `prisma migrate deploy`, una vez por corrida.
  - `setup.ts` vacía las tablas antes de cada test, simula la sesión y `revalidatePath`.
  - `factories.ts` crea médicos y pacientes ficticios; `session.ts` define con `signInAs` quién está logueado.
- **48 tests de integración**, que corren las Server Actions y consultas reales contra PostgreSQL:
  - **Alta:** normalización, `doctorId` falsificado, validación, DNI duplicado, DNI de un paciente inactivo, mismo DNI en otro médico, sin sesión.
  - **Edición:** cambios normalizados, `searchText` sincronizado, DNI duplicado, paciente inactivo, ids inválidos, sin sesión.
  - **Baja lógica:** baja y reactivación, el paciente pasa entre listados conservando sus datos, doble baja, sin sesión.
  - **Búsqueda y filtros:** sin acentos, por DNI con puntos, varias palabras, homónimos, comodines, estado + búsqueda, orden en español (ICU), paginación sin repetidos ni faltantes, página fuera de rango.
  - **Aislamiento entre médicos:** Ana intenta ver, listar, buscar, editar, dar de baja y reactivar pacientes de Bruno; la base queda idéntica. El chequeo de DNI duplicado no revela pacientes de otro médico.
  - **Restricciones de la base:** un DNI por médico, y no se puede borrar un médico con pacientes.
- **20 tests de componentes:**
  - `PatientForm`: errores de validación (sin llamar al servidor), errores asociados al campo para lectores de pantalla, valores enviados, errores del servidor con el link "Ver paciente inactivo" y el foco en el campo, botón deshabilitado mientras guarda, valores iniciales al editar.
  - `PatientSearch`: una sola navegación después del debounce, nada mientras se sigue escribiendo, estado conservado, búsqueda sin cambios real, Enter, limpiar, cambios desde afuera, nada después de salir de la página.
  - `DeactivatePatientButton` y `ReactivatePatientButton`: confirmación, cancelar, "Deshacer" en el toast, errores del servidor.
- **CI** (`.github/workflows/ci.yml`): en cada PR y push a `main` corre lint, typecheck, `test:all` y build, con un PostgreSQL 17 temporal con ICU `es-AR`.
- **Tests:** 74 nuevos (285 en total: 217 unitarios, 20 de componentes, 48 de integración).
- **Backlog:** se definió la US-13b (tests end-to-end con Playwright) para cubrir los recorridos completos en un navegador real.

### Herramientas y para qué las usamos

- **React Testing Library:** renderiza componentes y los consulta como lo haría una persona (`getByRole`, `getByLabelText`), no por su estructura interna.
- **`@testing-library/user-event`:** simula interacciones reales (tipear, hacer clic), con los eventos intermedios que dispara un navegador.
- **`@testing-library/jest-dom`:** matchers del DOM (`toBeInTheDocument`, `toHaveAccessibleDescription`, `toBeDisabled`).
- **jsdom:** un DOM simulado en Node, para los tests de componentes.
- **Fake timers de Vitest** (`vi.useFakeTimers`): el test adelanta el reloj en lugar de esperar los 300 ms del debounce.
- **`projects`, `globalSetup` y `provide`/`inject` de Vitest:** configuración por tipo de test, preparación de la base una sola vez y paso de la URL a los tests.
- **GitHub Actions** con un *service container* de PostgreSQL.

### Decisiones

- **Integración contra una base real, no contra mocks:** los tests unitarios verifican el filtro de Prisma que construimos; los de integración, que PostgreSQL responde lo esperado (acentos, collation ICU, restricciones únicas, aislamiento). Solo se simula lo que necesita un servidor Next.js corriendo: la sesión y `revalidatePath`.
- **Base de test derivada y protegida:**
  - Sin configuración extra: `medical_app_dev` → `medical_app_dev_test`.
  - Los tests se niegan a usar una base cuyo nombre no termine en `_test`, porque vacían todas las tablas.
- **Tablas vacías antes de cada test** (`TRUNCATE`) y archivos en serie (`fileParallelism: false`): cada test arma sus propios datos y no depende del seed ni del orden de ejecución. Cuesta unos segundos, a cambio de tests independientes.
- **Las factories escriben directo en la base**, no a través del código bajo prueba, para que un bug de la app no se esconda detrás de los datos de prueba.
- **Autorización escrita desde el atacante:** Ana conoce el id de un paciente de Bruno y lo prueba en todas las operaciones; se verifica la respuesta y que los datos de Bruno no cambiaron.
- **`pnpm test` no incluye integración**, para que siga funcionando sin Docker; el CI corre `test:all`.
- **`fireEvent` en el buscador, `user-event` en el resto:** `user-event` espera con timers reales después de cada interacción, y con el reloj falso los tests se colgaban. En el buscador lo que importa es el tiempo, y `fireEvent` es sincrónico.
- **Aislamiento entre archivos de test (`isolate`):** Vitest sugiere desactivarlo para ganar unos 3 s, pero cada archivo define sus propios `vi.mock` y compartirlos haría que unos tests se contaminen con los mocks de otros.
- **E2E en una historia aparte (US-13b):** Playwright implica navegadores, la app corriendo con una base sembrada y el login; mezclarlo acá agrandaba mucho la US.
- **Mutation testing manual:** para confirmar que los tests detectan errores, se introdujeron 16 errores a propósito, uno por vez, y se corrió la suite completa. **Los 16 se detectaron:**

  | Error introducido | Lo detectan |
  | --- | --- |
  | Sin `doctorId` al ver, listar, editar, dar de baja o reactivar | Unitarios + integración (aislamiento) |
  | Alta que acepta el `doctorId` enviado por el navegador | Unitarios + integración |
  | Editar un paciente inactivo; doble baja que pisa la fecha | Unitarios + integración |
  | La edición no actualiza `searchText` | Unitarios + integración |
  | DNI duplicado activo tratado como inactivo | Unitarios + integración |
  | Validación de DNI permisiva | Unitarios + componentes + integración |
  | Búsqueda sensible a acentos | 19 tests de las tres capas |
  | Orden sin desempate por `id` | Solo unitarios (con pocos datos, PostgreSQL devolvió las filas en orden por casualidad) |
  | Debounce que no cancela el timer anterior | Componentes |
  | Botón de guardar que no se deshabilita | Componentes |
  | Baja sin diálogo de confirmación | Componentes |

  El caso del orden muestra por qué conviene tener varias capas: hay errores que no se manifiestan con pocos datos.
- **Hueco pendiente de la US-11 cubierto:** la cancelación del diálogo de baja ahora tiene test automático.
