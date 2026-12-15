"use client";

import { useState, useEffect, type FormEvent } from "react";
import { KeyRound, X, Loader2, CheckCircle2, Eye, EyeOff } from "lucide-react";

export default function ChangePasswordButton() {
  const [userId, setUserId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const raw = sessionStorage.getItem("user");
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      if (parsed?.id && parsed.id !== "admin-master") {
        setUserId(parsed.id);
      }
    } catch {
      // ignora
    }
  }, []);

  if (!userId) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess(false);

    if (newPassword.trim().length < 4) {
      setError("A nova senha deve ter pelo menos 4 caracteres.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("A confirmação de senha não confere.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          currentPassword,
          newPassword,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Não foi possível alterar a senha.");
        return;
      }

      setSuccess(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => {
        setOpen(false);
        setSuccess(false);
      }, 1500);
    } catch {
      setError("Erro de conexão com o servidor.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        onClick={() => {
          setError("");
          setSuccess(false);
          setOpen(true);
        }}
        title="Alterar senha"
        className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 text-xs font-medium text-white/80 hover:text-white transition-colors cursor-pointer"
      >
        <KeyRound size={14} className="text-[#D4AF37]" />
        <span className="hidden sm:inline">Alterar senha</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md surface-card rounded-2xl p-7 border border-white/15">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-white">Alterar minha senha</h3>
              <button
                onClick={() => setOpen(false)}
                disabled={loading}
                className="text-white/50 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {success ? (
              <div className="py-6 text-center space-y-2">
                <CheckCircle2 size={36} className="mx-auto text-emerald-400" />
                <p className="text-sm font-semibold text-white">
                  Senha alterada com sucesso!
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs text-white/60 mb-1">Senha atual</label>
                  <input
                    type={showPasswords ? "text" : "password"}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Digite sua senha atual"
                    className="w-full bg-black border border-white/10 rounded-lg p-3 text-sm text-white focus:border-luxury-gold focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs text-white/60 mb-1">Nova senha</label>
                  <input
                    type={showPasswords ? "text" : "password"}
                    required
                    minLength={4}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Digite a nova senha"
                    className="w-full bg-black border border-white/10 rounded-lg p-3 text-sm text-white focus:border-luxury-gold focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs text-white/60 mb-1">Confirmar nova senha</label>
                  <input
                    type={showPasswords ? "text" : "password"}
                    required
                    minLength={4}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repita a nova senha"
                    className="w-full bg-black border border-white/10 rounded-lg p-3 text-sm text-white focus:border-luxury-gold focus:outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setShowPasswords((p) => !p)}
                  className="inline-flex items-center gap-1.5 text-xs text-white/55 hover:text-white cursor-pointer"
                >
                  {showPasswords ? <EyeOff size={14} /> : <Eye size={14} />}
                  {showPasswords ? "Ocultar senhas" : "Mostrar senhas"}
                </button>

                {error && (
                  <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/25 rounded-lg p-2.5">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-lg bg-luxury-gold hover:bg-luxury-goldLight disabled:opacity-50 text-white font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading ? (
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
    </>
  );
}