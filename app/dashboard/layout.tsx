"use client";

import { useState, useEffect, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  PlayCircle,
  BookOpen,
  Calendar,
  UploadCloud,
  Users,
  LogOut,
  Menu,
  X,
  KeyRound,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
} from "lucide-react";

type SessionUser = {
  id?: string;
  name?: string;
  email?: string;
  turma?: string;
  role?: string;
  isDefaultPassword?: boolean;
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [authorized, setAuthorized] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [showPassModal, setShowPassModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [passLoading, setPassLoading] = useState(false);
  const [passError, setPassError] = useState("");
  const [passSuccess, setPassSuccess] = useState(false);

  useEffect(() => {
    const stored = sessionStorage.getItem("user");
    if (!stored) {
      setAuthorized(false);
      router.replace("/login");
      return;
    }

    try {
      const parsed: SessionUser = JSON.parse(stored);
      if (!parsed?.id && !parsed?.email) {
        sessionStorage.removeItem("user");
        setAuthorized(false);
        router.replace("/login");
        return;
      }

      const isAdminRoute =
        pathname.startsWith("/dashboard/admin") ||
        pathname.startsWith("/dashboard/conteudo");

      if (isAdminRoute && parsed.role !== "ADMIN") {
        router.replace("/dashboard");
        return;
      }

      setUser(parsed);
      setAuthorized(true);
    } catch {
      sessionStorage.removeItem("user");
      setAuthorized(false);
      router.replace("/login");
    }
  }, [pathname, router]);

  const handleLogout = () => {
    sessionStorage.removeItem("user");
    router.replace("/login");
  };

  const openPasswordModal = () => {
    setMobileMenuOpen(false);
    setPassError("");
    setPassSuccess(false);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setShowPassModal(true);
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPassError("");
    setPassSuccess(false);

    if (newPassword.trim().length < 4) {
      setPassError("A nova senha deve ter pelo menos 4 caracteres.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPassError("A confirmação de senha não confere.");
      return;
    }

    setPassLoading(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user?.id,
          currentPassword,
          newPassword,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPassError(data.error || "Não foi possível alterar a senha.");
        return;
      }

      if (user) {
        const updated = { ...user, isDefaultPassword: false };
        sessionStorage.setItem("user", JSON.stringify(updated));
        setUser(updated);
      }

      setPassSuccess(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      setTimeout(() => {
        setShowPassModal(false);
        setPassSuccess(false);
      }, 1400);
    } catch {
      setPassError("Erro de conexão com o servidor.");
    } finally {
      setPassLoading(false);
    }
  };

  if (!authorized) {
    return (
      <div className="min-h-screen bg-[#070709] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-[#D4AF37] border-t-transparent animate-spin" />
      </div>
    );
  }

  const isAdmin = user?.role === "ADMIN";
  const canChangePassword = Boolean(user?.id && user.id !== "admin-master");

  const initials = user?.name
    ? user.name
        .split(" ")
        .filter(Boolean)
        .map((n: string) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "MC";

  const navItems = [
    { name: "Início", href: "/dashboard", icon: PlayCircle },
    { name: "Módulos", href: "/dashboard/aulas", icon: BookOpen },
    { name: "Agenda", href: "/dashboard/calendario", icon: Calendar },
    ...(isAdmin
      ? [
          { name: "Publicar", href: "/dashboard/conteudo", icon: UploadCloud },
          { name: "Alunos", href: "/dashboard/admin", icon: Users },
        ]
      : []),
  ];

  return (
    <div className="min-h-screen text-white flex flex-col relative">
      <header className="sticky top-0 z-40 w-full glass-nav">
        <div className="max-w-7xl mx-auto px-5 sm:px-10 h-20 flex items-center justify-between gap-4">
          <Link
            href="/dashboard"
            className="flex items-center gap-3 shrink-0 group"
          >
            <img
              src="/logo.png"
              alt="Mentoria Comunique com Autoridade"
              className="h-14 sm:h-16 w-auto object-contain transition-opacity group-hover:opacity-90"
            />
          </Link>

          <nav className="hidden md:flex items-center gap-1 p-1.5 rounded-full bg-white/[0.03] border border-white/[0.08] backdrop-blur-2xl shadow-[0_12px_32px_-16px_rgba(0,0,0,0.9)]">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold transition-all duration-300 ${
                    isActive
                      ? "nav-pill-active"
                      : "text-white/60 hover:text-white hover:bg-white/[0.05] border border-transparent"
                  }`}
                >
                  <Icon
                    size={14}
                    className={isActive ? "text-[#D4AF37]" : "text-white/40"}
                  />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            {user && (
              <div className="flex items-center gap-3 pl-3.5 pr-1.5 py-1.5 rounded-full bg-white/[0.03] border border-white/[0.08]">
                <div className="text-right leading-tight">
                  <p className="text-xs font-semibold text-white max-w-[140px] truncate">
                    {user.name}
                  </p>
                  <p className="text-[9px] text-[#D4AF37] font-bold uppercase tracking-[0.18em]">
                    {isAdmin ? "Diretoria" : `Turma ${user.turma || "T3"}`}
                  </p>
                </div>
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#D4AF37]/25 to-white/[0.04] border border-[#D4AF37]/35 flex items-center justify-center text-[11px] font-bold text-[#F2D17B] shrink-0">
                  {initials}
                </div>
              </div>
            )}

            {canChangePassword && (
              <button
                onClick={openPasswordModal}
                title="Alterar minha senha"
                className="flex items-center gap-1.5 h-10 px-3.5 rounded-full bg-white/[0.04] hover:bg-[#D4AF37]/15 border border-white/[0.08] hover:border-[#D4AF37]/40 text-xs font-medium text-white/75 hover:text-[#F2D17B] transition-all cursor-pointer"
              >
                <KeyRound size={14} className="text-[#D4AF37]" />
                <span className="hidden lg:inline">Senha</span>
              </button>
            )}

            <button
              onClick={handleLogout}
              title="Sair da conta"
              className="w-10 h-10 rounded-full bg-white/[0.04] hover:bg-red-500/15 border border-white/[0.08] hover:border-red-500/40 flex items-center justify-center text-white/60 hover:text-red-300 transition-all cursor-pointer"
            >
              <LogOut size={15} />
            </button>
          </div>

          <button
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Abrir menu"
            className="md:hidden w-10 h-10 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 flex items-center justify-center text-white cursor-pointer transition-colors"
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>

        <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-[#D4AF37]/25 to-transparent" />

        {mobileMenuOpen && (
          <div className="md:hidden bg-[#09090C]/95 backdrop-blur-2xl border-b border-white/10 px-5 py-5 space-y-2">
            {user && (
              <div className="flex items-center gap-3 px-3 py-3 mb-3 rounded-2xl bg-white/[0.03] border border-white/[0.08]">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#D4AF37]/25 to-white/[0.04] border border-[#D4AF37]/35 flex items-center justify-center text-xs font-bold text-[#F2D17B] shrink-0">
                  {initials}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate">
                    {user.name}
                  </p>
                  <p className="text-[10px] text-[#D4AF37] font-bold uppercase tracking-widest">
                    {isAdmin ? "Diretoria" : `Turma ${user.turma || "T3"}`}
                  </p>
                </div>
              </div>
            )}

            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold transition-all ${
                    isActive
                      ? "nav-pill-active"
                      : "text-white/70 hover:text-white hover:bg-white/[0.05]"
                  }`}
                >
                  <Icon
                    size={18}
                    className={isActive ? "text-[#D4AF37]" : "text-white/45"}
                  />
                  {item.name}
                </Link>
              );
            })}

            {canChangePassword && (
              <button
                onClick={openPasswordModal}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold text-[#F2D17B] hover:bg-[#D4AF37]/10 transition-colors cursor-pointer"
              >
                <KeyRound size={18} className="text-[#D4AF37]" /> Alterar minha senha
              </button>
            )}

            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
            >
              <LogOut size={18} /> Sair da Conta
            </button>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {showPassModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md surface-card rounded-2xl p-7 border border-white/15">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-semibold font-serif-editorial text-white">
                Alterar minha senha
              </h3>
              <button
                onClick={() => setShowPassModal(false)}
                disabled={passLoading}
                className="text-white/50 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {passSuccess ? (
              <div className="py-6 text-center space-y-2">
                <CheckCircle2 size={36} className="mx-auto text-emerald-400" />
                <p className="text-sm font-semibold text-white">
                  Senha alterada com sucesso!
                </p>
              </div>
            ) : (
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div>
                  <label className="block text-xs text-white/60 mb-1">
                    Senha atual
                  </label>
                  <input
                    type={showPasswords ? "text" : "password"}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Digite sua senha atual"
                    className="w-full bg-black/80 border border-white/10 rounded-lg p-3 text-sm text-white focus:border-[#D4AF37]/70 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs text-white/60 mb-1">
                    Nova senha
                  </label>
                  <input
                    type={showPasswords ? "text" : "password"}
                    required
                    minLength={4}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Digite a nova senha"
                    className="w-full bg-black/80 border border-white/10 rounded-lg p-3 text-sm text-white focus:border-[#D4AF37]/70 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs text-white/60 mb-1">
                    Confirmar nova senha
                  </label>
                  <input
                    type={showPasswords ? "text" : "password"}
                    required
                    minLength={4}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repita a nova senha"
                    className="w-full bg-black/80 border border-white/10 rounded-lg p-3 text-sm text-white focus:border-[#D4AF37]/70 focus:outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setShowPasswords((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs text-white/55 hover:text-white cursor-pointer"
                >
                  {showPasswords ? <EyeOff size={14} /> : <Eye size={14} />}
                  {showPasswords ? "Ocultar senhas" : "Mostrar senhas"}
                </button>

                {passError && (
                  <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/25 rounded-lg p-2.5">
                    {passError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={passLoading}
                  className="w-full py-3 rounded-xl bg-luxury-gold hover:bg-luxury-goldLight disabled:opacity-50 text-white font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer shadow-[0_12px_28px_-10px_rgba(229,9,20,0.7)]"
                >
                  {passLoading ? (
                    <>
                      <Loader2 size={15} className="animate-spin" /> Salvando...
                    </>
                  ) : (
                    "Salvar nova senha"
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}