# Configuración de Supabase

1. Crea un proyecto de Supabase.
2. Copia `.env.example` a `.env` y completa `VITE_SUPABASE_URL` y
   `VITE_SUPABASE_ANON_KEY` con la URL del proyecto y su clave publicable (anon).
   No uses ni publiques la clave `service_role`.
3. Ejecuta las migraciones, en orden, desde el SQL Editor de Supabase:
   - `migrations/20261130000100_profiles.sql`
   - `migrations/20261130000200_anuncios.sql`
   - `migrations/20261130000300_tournaments_hall_of_fame.sql`
   - `migrations/20261130000400_sectores.sql`
   - `migrations/20261130000500_aventura.sql`
   - `migrations/20261130000600_combates.sql`
   - `migrations/20261130000700_multimedia.sql`
4. En Authentication → URL Configuration, configura la URL del sitio y añade
   las URLs locales/de producción que uses.
5. Para promover una cuenta a staff, hazlo desde el SQL Editor después de
   confirmar su correo:

   ```sql
   update public.profiles
   set role = 'staff'
   where id = (
     select id
     from auth.users
     where email = 'staff@example.com'
   );
   ```

La tabla de perfiles solo permite que cada usuario lea su propio perfil. Los
clientes autenticados no tienen permisos para insertar, modificar ni eliminar
perfiles, por lo que el rol no se puede elevar desde el navegador.

La tabla de anuncios permite lectura pública y reserva las operaciones de
creación, edición y eliminación para staff mediante RLS; la migración también
activa la publicación en tiempo real cuando `supabase_realtime` está disponible.
Las tablas de torneos, eventos y Salón de la Fama tienen las mismas reglas de
lectura pública y escritura exclusiva del staff, con actualizaciones en tiempo
real. Las tablas de sectores, participantes, clasificación y reglas también
permiten lectura pública y reservan la escritura al staff mediante RLS. El RPC
`list_sector_profiles` permite que solo el staff consulte los nombres de
pokenautas disponibles para asignar a los sectores, sin hacer públicos los
perfiles completos. Las tablas de aventura permiten lectura pública y reservan
la gestión de tramos, hitos, rutas, zonas de playoffs y reglas al staff. Las
reglas, recompensas y premios de ruleta de combate también tienen lectura
pública y escritura reservada al staff; el calendario de enfrentamientos sigue
gestionándose externamente. Las obras multimedia solo son públicas después de
la aprobación del staff; los usuarios pueden enviar obras y consultar el
estado de sus propios envíos.
Los envíos multimedia se suben al bucket público `artworks`; el navegador
acepta solo JPG, PNG, WEBP y GIF de hasta 10 MB, y las políticas de Storage
limitan la escritura a usuarios autenticados en su propia carpeta.
