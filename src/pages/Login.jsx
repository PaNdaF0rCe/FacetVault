import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

function Login() {
  const { login, loginWithGoogle, user, loading, isAdmin } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const getPostLoginRoute = () => (isAdmin ? "/admin" : "/collection");

  useEffect(() => {
    if (!loading && user) {
      sessionStorage.removeItem("fv_google_redirect_pending");
      navigate(getPostLoginRoute(), { replace: true });
      return;
    }

    if (!loading && !user) {
      const pendingRedirect = sessionStorage.getItem(
        "fv_google_redirect_pending"
      );
      if (pendingRedirect) {
        setSubmitting(false);
        sessionStorage.removeItem("fv_google_redirect_pending");
      }
    }
  }, [user, loading, isAdmin, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const cred = await login(email, password);
      const nextRoute =
        cred?.user?.uid &&
        import.meta.env.VITE_ADMIN_UID &&
        cred.user.uid === import.meta.env.VITE_ADMIN_UID
          ? "/admin"
          : "/collection";

      navigate(nextRoute, { replace: true });
    } catch (err) {
      let message = "Something went wrong. Please try again.";

      if (err.code === "auth/user-not-found") {
        message = "No account found with this email.";
      } else if (err.code === "auth/wrong-password") {
        message = "Incorrect password. Please try again.";
      } else if (err.code === "auth/invalid-email") {
        message = "Please enter a valid email address.";
      } else if (err.code === "auth/invalid-credential") {
        message = "Invalid email or password.";
      }

      setError(message);
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError("");
    setSubmitting(true);

    try {
      await loginWithGoogle();
    } catch (err) {
      setError(err.message || "Google sign-in failed.");
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-[calc(100vh-2rem)] items-center justify-center overflow-x-hidden px-4 py-6 sm:px-6 sm:py-10">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute left-1/2 top-[-120px] h-[320px] w-[320px] -translate-x-1/2 rounded-full bg-amber-400/8 blur-3xl" />
        <div className="absolute bottom-[-80px] right-[-60px] h-[240px] w-[240px] rounded-full bg-sapphire-600/40 blur-3xl" />
      </div>

      <div className="relative w-full max-w-md">
        <div className="rounded-[28px] border border-white/10 bg-[linear-gradient(180deg,rgba(17,35,56,0.94),rgba(17,35,56,0.88))] p-5 shadow-[0_24px_70px_rgba(0,0,0,0.34)] backdrop-blur sm:p-7">
          <div className="mb-7 text-center sm:mb-8">
            <p className="lux-eyebrow text-[10px]">FacetVault</p>
            <h1 className="lux-display mt-3 text-[1.85rem] text-white sm:text-[2.2rem]">
              Welcome back
            </h1>
            <div className="mx-auto mt-3 h-px w-10 bg-gradient-to-r from-transparent via-amber-300/55 to-transparent" />
            <p className="mt-3 text-[13.5px] leading-relaxed text-slate-400">
              Sign in to continue.
            </p>
          </div>

          {error && (
            <div className="mb-4 rounded-2xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-sm text-red-200">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <input
              type="email"
              required
              placeholder="Email address"
              className="lux-input w-full"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <input
              type="password"
              required
              placeholder="Password"
              className="lux-input w-full"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <button
              type="submit"
              disabled={submitting}
              className="lux-button-primary mt-1 w-full"
            >
              {submitting ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 sm:my-6">
            <div className="h-px flex-1 bg-white/10" />
            <span className="text-[10px] uppercase tracking-[0.24em] text-slate-500">
              or
            </span>
            <div className="h-px flex-1 bg-white/10" />
          </div>

          <button
            type="button"
            onClick={handleGoogle}
            disabled={submitting}
            className="lux-button-secondary w-full"
          >
            {submitting ? "Opening Google..." : "Continue with Google"}
          </button>

          <p className="mt-5 text-center text-sm text-slate-400 sm:mt-6">
            Don&apos;t have an account?{" "}
            <Link
              to="/signup"
              className="font-medium text-amber-300 transition hover:text-amber-200"
            >
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;