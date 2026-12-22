// app/login/page.tsx
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Lock,
  Mail,
  ArrowRight,
  Loader2,
  Eye,
  EyeOff,
  ShieldCheck,
  MessageCircle,
} from "lucide-react";

const SUPPORT_WHATSAPP = "5585999999999"; // Substitua pelo WhatsApp do suporte (DDD + número)

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "E-mail ou senha inválidos.");
        setLoading(false);
        return;
      }

      if (data.needsPassword) {
        const u = data.user;
        router.push(
          `/definir-senha?email=${encodeURIComponent(u.email)}&turma=${encodeURIComponent(
            u.turma
          )}&nome=${encodeURIComponent(u.name)}`
        );
        return;
      }

      sessionStorage.setItem("user", JSON.stringify(data));
      router.push("/dashboard");
    } catch {
      setError("Erro de conexão com o servidor. Tente novamente.");
      setLoading(false);
    }
  };

  const supportMessage = encodeURIComponent(
    "Olá! Esqueci minha senha de acesso à plataforma da Mentoria Comunique com Autoridade. Pode me ajudar a redefinir?"
  );

  return (
    <div className="relative min-h-[100dvh] w-full flex flex-col justify-between bg-[#070709] text-white overflow-hidden">
      {/* Vídeo de fundo em tela cheia */}
      <video
        autoPlay
        loop
        muted
        playsInline
        poster="https://images.unsplash.com/photo-1507679799987-c73779587ccf?q=80&w=2000&auto=format&fit=crop"
        className="absolute inset-0 w-full h-full object-cover opacity-30 lg:opacity-35 scale-105 pointer-events-none"
      >
        <source src="/video-fundo.mp4" type="video/mp4" />
      </video>

      {/* Camadas cinematográficas + iluminação ambiente */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#070709]/85 via-[#070709]/65 to-[#070709] pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#070709]/95 via-[#070709]/50 to-[#070709]/85 pointer-events-none" />
      <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 lg:left-1/4 lg:translate-x-0 w-[360px] lg:w-[520px] h-[260px] lg:h-[340px] rounded-full bg-[#E50914]/[0.1] blur-[130px]" />
      <div className="pointer-events-none absolute bottom-0 right-1/4 w-[360px] lg:w-[460px] h-[240px] lg:h-[320px] rounded-full bg-[#D4AF37]/[0.08] blur-[130px]" />

      {/* Cabeçalho compacto no mobile / amplo no desktop */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-12 pt-7 sm:pt-10 pb-2 flex items-center justify-center lg:justify-between">
        <img
          src="/logo.png"
          alt="Mentoria Comunique com Autoridade"
          className="h-14 sm:h-18 lg:h-20 w-auto object-contain drop-shadow-[0_0_24px_rgba(212,175,55,0.18)]"
        />

        <div className="hidden lg:inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.04] border border-[#D4AF37]/30 backdrop-blur-md">
          <ShieldCheck size={14} className="text-[#D4AF37]" />
          <span className="text-[11px] uppercase tracking-[0.2em] text-[#F2D17B] font-semibold">
            Ambiente Seguro
          </span>
        </div>
      </header>

      {/* Conteúdo central */}
      <main className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-12 py-4 sm:py-8 my-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-16 items-center">
        {/* Lado esquerdo: exibido apenas no desktop para não poluir o celular */}
        <div className="hidden lg:block lg:col-span-7 space-y-5 text-left">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.04] border border-[#D4AF37]/30 backdrop-blur-md">
            <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37] shadow-[0_0_8px_#D4AF37]" />
            <span className="text-[10px] uppercase tracking-[0.24em] text-[#F2D17B] font-bold">
              Área Exclusiva de Membros
            </span>
          </div>

          <h1 className="text-5xl xl:text-6xl font-bold font-serif-editorial text-white leading-[1.06] tracking-tight max-w-2xl">
            Direcionamento estratégico e execução de{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FFF6D6] via-[#F2D17B] to-[#D4AF37]">
              alto nível.
            </span>
          </h1>

          <p className="text-base text-white/65 max-w-lg leading-relaxed">
            Acesse o acervo completo da sua turma, acompanhe os encontros ao vivo, faça suas anotações e evolua no seu ritmo.
          </p>

          <div className="flex items-center gap-6 pt-2 text-xs text-white/50">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37]" />
              Aulas gravadas por turma
            </div>
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37]" />
              Agenda e materiais oficiais
            </div>
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37]" />
              Anotações salvas na nuvem
            </div>
          </div>
        </div>

        {/* Card de login: centralizado e compacto no celular */}
        <div className="lg:col-span-5 w-full max-w-[400px] sm:max-w-md mx-auto lg:ml-auto lg:mr-0">
          <div className="surface-card relative p-6 sm:p-9 rounded-2xl sm:rounded-3xl overflow-hidden">
            {/* Filete dourado no topo do card */}
            <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-[#D4AF37]/60 to-transparent" />

            <div className="mb-6 text-center lg:text-left">
              <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.22em] text-[#D4AF37] font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37] lg:hidden" />
                Área Exclusiva de Membros
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold font-serif-editorial text-white mt-1">
                Acessar Plataforma
              </h1>
              <p className="text-xs sm:text-sm text-white/55 mt-1.5 leading-relaxed">
                Entre com o e-mail cadastrado na mentoria e sua senha.
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-3.5 sm:space-y-4">
              <div>
                <label className="block text-xs font-medium text-white/75 mb-1.5">
                  E-mail
                </label>
                <div className="relative group">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40 group-focus-within:text-[#D4AF37] transition-colors" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seu@email.com"
                    className="w-full bg-black/75 border border-white/12 rounded-xl py-3 sm:py-3.5 pl-10 pr-4 text-[16px] sm:text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[#D4AF37]/75 focus:ring-1 focus:ring-[#D4AF37]/30 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-white/75 mb-1.5">
                  Senha
                </label>
                <div className="relative group">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40 group-focus-within:text-[#D4AF37] transition-colors" />
                  <input
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Digite sua senha"
                    className="w-full bg-black/75 border border-white/12 rounded-xl py-3 sm:py-3.5 pl-10 pr-11 text-[16px] sm:text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[#D4AF37]/75 focus:ring-1 focus:ring-[#D4AF37]/30 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/40 hover:text-[#F2D17B] transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-500/12 border border-red-500/35 text-red-200 text-xs leading-relaxed">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-luxury-gold hover:bg-luxury-goldLight disabled:opacity-50 text-white font-semibold text-xs uppercase tracking-[0.14em] flex items-center justify-center gap-2 transition-all cursor-pointer shadow-[0_14px_34px_-10px_rgba(229,9,20,0.85)] mt-2"
              >
                {loading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" /> Entrando...
                  </>
                ) : (
                  <>
                    Entrar na Plataforma <ArrowRight size={15} />
                  </>
                )}
              </button>
            </form>

            {/* Link de suporte / esqueci minha senha */}
            <div className="mt-5 pt-4 border-t border-white/[0.08] text-center">
              <a
                href="https://wa.me/5585984460752?text=Ol%C3%A1%2C%20preciso%20de%20ajuda%20com%20meu%20acesso%20%C3%A0%20Mentoria%20Comunique%20com%20Autoridade."
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 text-xs text-white/55 hover:text-[#F2D17B] transition-colors"
              >
                <MessageCircle size={13} className="text-[#D4AF37] shrink-0" />
                Esqueci minha senha — falar com o suporte
              </a>
            </div>
          </div>
        </div>
      </main>

      {/* Rodapé limpo */}
      <footer className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-12 py-4 sm:py-6 border-t border-white/[0.05] text-[11px] text-white/40 flex items-center justify-center lg:justify-between gap-2">
        <span>© 2026 Mentoria Comunique com Autoridade</span>
        <span className="hidden lg:inline">Acesso exclusivo para membros ativos</span>
      </footer>
    </div>
  );
}