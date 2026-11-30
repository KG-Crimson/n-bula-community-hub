import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { Eye, EyeOff, Loader2, Star } from "lucide-react";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Iniciar sesión — Nébula" },
      { name: "description", content: "Accede a tu cuenta de la comunidad Nébula." },
    ],
  }),
  component: LoginPage,
});

type Mode = "login" | "register";

function LoginPage() {
  const { isConfigured, isStaff, loading: authLoading, signIn, signUp, user } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && user && isStaff) void navigate({ to: "/" });
  }, [authLoading, isStaff, navigate, user]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);

    try {
      if (mode === "login") {
        const { error } = await signIn(email, password);
        if (error) {
          setError(error.message);
        } else {
          void navigate({ to: "/" });
        }
      } else {
        if (username.trim().length < 3) {
          setError("El nombre de usuario debe tener al menos 3 caracteres.");
          return;
        }
        const { error } = await signUp(email, password, username.trim());
        if (error) {
          setError(error.message ?? "Error al registrarse. Intenta de nuevo.");
        } else {
          setSuccess("¡Registro exitoso! Revisa tu correo para confirmar tu cuenta.");
        }
      }
    } catch (error) {
      console.error("Falló la autenticación de Supabase.", error);
      setError(
        error instanceof Error
          ? error.message
          : "No se pudo completar la solicitud. Intenta de nuevo.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        {/* Logo / Título */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-4">
            <Star className="h-5 w-5 text-gold fill-gold" />
            <span className="font-display text-2xl tracking-widest text-gold-gradient">NÉBULA</span>
            <Star className="h-5 w-5 text-gold fill-gold" />
          </div>
          <h1 className="font-display text-3xl sm:text-4xl text-purple-gradient mb-2">
            {mode === "login" ? "BIENVENIDO" : "REGISTRO"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {mode === "login" ? "Inicia sesión en la comunidad" : "Únete a la comunidad Nébula"}
          </p>
        </div>

        {/* Card */}
        <div className="card-nebula rounded-2xl p-6 sm:p-8">
          {user && !isStaff && !authLoading && (
            <p
              role="status"
              className="mb-4 rounded-lg border border-gold/20 bg-gold/5 px-3 py-2 text-xs text-muted-foreground"
            >
              Tu sesión está activa como pokenauta. El panel requiere el rol de staff.
            </p>
          )}
          {!isConfigured && (
            <p
              role="alert"
              className="mb-4 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-300"
            >
              La autenticación no está configurada. Añade las variables de Supabase al entorno.
            </p>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Username — solo en registro */}
            {mode === "register" && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold tracking-[0.15em] text-muted-foreground uppercase">
                  Nombre de usuario
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="pokenauta123"
                  required
                  minLength={3}
                  maxLength={32}
                  className="w-full rounded-xl bg-background/60 border border-gold/20 px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-gold/40 transition"
                />
              </div>
            )}

            {/* Email */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold tracking-[0.15em] text-muted-foreground uppercase">
                Correo electrónico
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@correo.com"
                required
                className="w-full rounded-xl bg-background/60 border border-gold/20 px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-gold/40 transition"
              />
            </div>

            {/* Contraseña */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold tracking-[0.15em] text-muted-foreground uppercase">
                Contraseña
              </label>
              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  minLength={6}
                  className="w-full rounded-xl bg-background/60 border border-gold/20 px-4 py-2.5 pr-11 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-gold/40 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-gold transition"
                  tabIndex={-1}
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            {/* Success */}
            {success && (
              <p className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-2">
                {success}
              </p>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={submitting || !isConfigured}
              className="w-full btn-gold hover:btn-gold-hover rounded-xl py-2.5 text-sm font-bold tracking-widest transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {submitting && <Loader2 size={15} className="animate-spin" />}
              {mode === "login" ? "INICIAR SESIÓN" : "CREAR CUENTA"}
            </button>
          </form>

          {/* Toggle modo */}
          <div className="mt-5 text-center text-xs text-muted-foreground">
            {mode === "login" ? (
              <>
                ¿No tienes cuenta?{" "}
                <button
                  onClick={() => {
                    setMode("register");
                    setError(null);
                    setSuccess(null);
                  }}
                  className="text-gold hover:underline font-semibold"
                >
                  Regístrate
                </button>
              </>
            ) : (
              <>
                ¿Ya tienes cuenta?{" "}
                <button
                  onClick={() => {
                    setMode("login");
                    setError(null);
                    setSuccess(null);
                  }}
                  className="text-gold hover:underline font-semibold"
                >
                  Inicia sesión
                </button>
              </>
            )}
          </div>
        </div>

        {/* Nota sobre rol */}
        {mode === "register" && (
          <p className="mt-4 text-center text-[11px] text-muted-foreground/60">
            Al registrarte obtienes el rol de <span className="text-gold">Pokenauta</span>. El staff
            es asignado por los administradores.
          </p>
        )}
      </div>
    </section>
  );
}
