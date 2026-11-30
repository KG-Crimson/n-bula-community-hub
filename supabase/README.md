# Configuración de Supabase — Fase 1

1. Crea un proyecto de Supabase.
2. Copia `.env.example` a `.env` y completa `VITE_SUPABASE_URL` y
   `VITE_SUPABASE_ANON_KEY` con la URL del proyecto y su clave publicable (anon).
   No uses ni publiques la clave `service_role`.
3. Ejecuta `migrations/20261130000100_profiles.sql` desde el SQL Editor de
   Supabase.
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

La guarda de `/admin` es una protección de navegación; cada tabla de contenido
que se conecte en fases posteriores también debe tener sus propias políticas
RLS antes de permitir operaciones desde el cliente.
