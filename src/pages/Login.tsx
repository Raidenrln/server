import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Eye,
  EyeOff,
  LockKeyhole,
  UserRound,
  Wifi,
  Loader2,
} from "lucide-react";
import { useProfile } from "../context/ProfileContext";
import { useTotalServerPlayers } from "../context/TotalPlayersContext";

const API_LOGIN_URL = "http://192.168.0.101:3000/api/login";

export default function Login() {
  const navigate = useNavigate();
  const { fetchProfile } = useProfile();
  const { players } = useTotalServerPlayers();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (loading) return;

    setError(null);
    setLoading(true);

    try {
      const response = await axios.post(API_LOGIN_URL, {
        username: username.trim(),
        password,
      });

      const token = response.data?.token;

      if (!token) {
        setError("Login failed. No token was returned.");
        return;
      }

      localStorage.setItem("token", token);
      await fetchProfile();
      navigate("/home");
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message || "Invalid username or password.",
        );
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const isSubmitDisabled = loading || !username.trim() || !password;

  return (
    <div className="login-page min-h-screen w-full flex items-center justify-center bg-(--bg-deep) px-4 py-8 text-white">
      <div className="w-full max-w-105">
        {/* Card */}
        <div className="overflow-hidden rounded-lg border border-(--border-light) bg-(--panel-raised) shadow-2xl shadow-black/30">
          {/* Header */}
          <div className="flex flex-col items-center justify-center border-b border-(--border) px-6 py-10">
            <h1 className="font-pixel text-lg font-bold tracking-wide">
              KRAZY
            </h1>
            <p className="mt-2 text-center font-body text-[11px] text-(--text-muted)">
              Log in to access your Krazy account
            </p>
          </div>

          {/* Form */}
          <div className="p-6 sm:p-7">
            {error && (
              <div className="mb-5 flex items-start gap-3 rounded-md border border-red-500/30 bg-red-950/30 px-3 py-3">
                <div className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-red-400" />
                <p className="font-body text-[11px] leading-5 text-red-300">
                  {error}
                </p>
              </div>
            )}

            <form onSubmit={handleLogin} className="flex flex-col gap-5">
              {/* Username Input */}
              <FormInput
                id="username"
                label="USERNAME"
                type="text"
                value={username}
                placeholder="Enter your username"
                disabled={loading}
                autoComplete="username"
                onChange={(e) => setUsername(e.target.value)}
                icon={
                  <UserRound
                    size={16}
                    strokeWidth={1.8}
                    className="text-(--text-muted)"
                  />
                }
              />

              {/* Password Input */}
              <FormInput
                id="password"
                label="PASSWORD"
                type={showPassword ? "text" : "password"}
                value={password}
                placeholder="Enter your password"
                disabled={loading}
                autoComplete="current-password"
                onChange={(e) => setPassword(e.target.value)}
                icon={
                  <LockKeyhole
                    size={16}
                    strokeWidth={1.8}
                    className="text-(--text-muted)"
                  />
                }
                action={
                  <button
                    type="button"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    disabled={loading}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="text-(--text-muted) transition-colors hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                }
              />

              {/* Login Button */}
              <button
                type="submit"
                disabled={isSubmitDisabled}
                className="mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-md bg-(--violet-dim) font-body text-[12px] font-bold tracking-wide text-white transition-all hover:bg-(--violet) hover:shadow-lg hover:shadow-(--violet)/10 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-(--violet-dim) disabled:hover:shadow-none"
              >
                {loading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    LOGGING IN...
                  </>
                ) : (
                  "LOGIN"
                )}
              </button>
            </form>
          </div>

          {/* Footer */}
          <div className="border-t border-(--border)">
            <div className="flex items-center justify-center gap-1 px-6 py-5">
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-(--violet)/10">
                <Wifi size={12} className="text-(--violet)" />
              </div>
              <p className="font-body text-[11px] text-(--text-muted)">
                <span className="font-bold text-white">{players.online}</span>{" "}
                players online right now
              </p>
            </div>
          </div>
        </div>

        {/* Card Subtitle */}
        <p className="mt-5 text-center font-body text-[10px] text-(--text-muted)">
          Welcome back to KRAZY
        </p>
      </div>
    </div>
  );
}

interface FormInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  icon: React.ReactNode;
  action?: React.ReactNode;
}

function FormInput({ id, label, icon, action, ...inputProps }: FormInputProps) {
  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={id}
        className="font-body text-[11px] font-bold tracking-wide text-(--text-muted)"
      >
        {label}
      </label>

      <div className="relative flex items-center">
        <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2">
          {icon}
        </div>

        <input
          id={id}
          required
          {...inputProps}
          className={`h-12 w-full rounded-md border border-(--border) bg-(--bg-deep) pl-10 ${
            action ? "pr-11" : "pr-3"
          } font-body text-[13px] text-white placeholder:text-(--text-muted)/50 outline-none transition-all focus:border-(--violet) focus:ring-2 focus:ring-(--violet)/15 disabled:cursor-not-allowed disabled:opacity-60`}
        />

        {action && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            {action}
          </div>
        )}
      </div>
    </div>
  );
}
