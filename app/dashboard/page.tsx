"use client";

import { useState, useEffect, type MouseEvent, type FormEvent } from "react";
import Link from "next/link";
import {
  Play,
  Search,
  X,
  Download,
  Loader2,
  ArrowLeft,
  Calendar,
  BookOpen,
  CheckCircle2,
  Circle,
  Award,
  ChevronRight,
  ChevronLeft,
  ExternalLink,
  Trash2,
  StickyNote,
  Save,
  KeyRound,
  ShieldAlert,
  Eye,
  EyeOff,
  Layers,
  ListVideo,
  Video as VideoIcon,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { MomentosIndividuaisPanel } from "@/app/components/MomentoIndividualAlert";

type VideoItem = {
  id: string;
  number: string;
  title: string;
  description?: string;
  duration?: string;
  thumbnail: string;
  videoUrl: string;
  materialUrl?: string | null;
  moduleId?: string;
};

type ModuleItem = {
  id: string;
  tag: string;
  title: string;
  subtitle?: string;
  turmasPermitidas?: string[];
  coverUrl?: string | null;
  videos?: VideoItem[];
};

type SessionUser = {
  id?: string;
  name?: string;
  email?: string;
  turma?: string;
  role?: string;
  isDefaultPassword?: boolean;
};

export default function DashboardStreaming() {
  const [modules, setModules] = useState<ModuleItem[]>([]);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingProgress, setSavingProgress] = useState(false);
  const [selectedModule, setSelectedModule] = useState<ModuleItem | null>(null);
  const [activeVideo, setActiveVideo] = useState<VideoItem | null>(null);
  const [playerTab, setPlayerTab] = useState<"playlist" | "notes">("playlist");
  const [searchQuery, setSearchQuery] = useState("");
  const [user, setUser] = useState<SessionUser | null>(null);
  const [adminTurmaFilter, setAdminTurmaFilter] = useState<string>("TODAS");

  const [noteContent, setNoteContent] = useState("");
  const [loadingNote, setLoadingNote] = useState(false);
  const [savingNote, setSavingNote] = useState(false);
  const [noteSavedFeedback, setNoteSavedFeedback] = useState(false);

  const [showDefaultPassBanner, setShowDefaultPassBanner] = useState(false);
  const [showPassModal, setShowPassModal] = useState(false);
  const [passForm, setPassForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showPassChars, setShowPassChars] = useState(false);
  const [passLoading, setPassLoading] = useState(false);
  const [passError, setPassError] = useState("");
  const [passSuccess, setPassSuccess] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      const sessionUser: SessionUser = JSON.parse(
        sessionStorage.getItem("user") || "{}"
      );
      setUser(sessionUser);
      setShowDefaultPassBanner(Boolean(sessionUser.isDefaultPassword));

      const turma = sessionUser.turma || "T3";
      const role = sessionUser.role || "STUDENT";

      try {
        const requests: Promise<Response>[] = [
          fetch(
            `/api/modules?turma=${encodeURIComponent(turma)}&role=${encodeURIComponent(role)}`,
            { cache: "no-store" }
          ),
        ];

        if (sessionUser.id && sessionUser.id !== "admin-master") {
          requests.push(
            fetch(
              `/api/progress?userId=${encodeURIComponent(sessionUser.id)}`,
              { cache: "no-store" }
            )
          );
        }

        const [modRes, progRes] = await Promise.all(requests);

        if (modRes.ok) {
          const data = await modRes.json();
          setModules(Array.isArray(data) ? data : []);
        }

        if (progRes && progRes.ok) {
          const progData = await progRes.json();
          setCompletedIds(progData.completedIds || []);
        }
      } catch (err) {
        console.error("Erro ao carregar vitrine:", err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  useEffect(() => {
    const loadNote = async () => {
      setNoteSavedFeedback(false);
      if (!activeVideo?.id || !user?.id || user.id === "admin-master") {
        setNoteContent("");
        return;
      }

      setLoadingNote(true);
      try {
        const res = await fetch(
          `/api/notes?userId=${encodeURIComponent(user.id)}&videoId=${encodeURIComponent(activeVideo.id)}`,
          { cache: "no-store" }
        );
        if (res.ok) {
          const data = await res.json();
          setNoteContent(data.content || "");
        }
      } catch (err) {
        console.error("Erro ao carregar anotação:", err);
      } finally {
        setLoadingNote(false);
      }
    };

    loadNote();
  }, [activeVideo?.id, user?.id]);

  const handleSaveNote = async () => {
    if (!activeVideo?.id || !user?.id || user.id === "admin-master") return;
    setSavingNote(true);
    setNoteSavedFeedback(false);
    try {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.id,
          videoId: activeVideo.id,
          content: noteContent,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setNoteSavedFeedback(true);
        setTimeout(() => setNoteSavedFeedback(false), 2500);
      } else {
        alert(data.error || `Erro ao salvar anotação (status ${res.status}).`);
      }
    } catch (err) {
      console.error("Erro ao salvar anotação:", err);
      alert("Erro de conexão ao salvar anotação.");
    } finally {
      setSavingNote(false);
    }
  };

  const handleChangeDefaultPassword = async (e: FormEvent) => {
    e.preventDefault();
    setPassError("");
    setPassSuccess(false);

    if (passForm.newPassword.trim().length < 4) {
      setPassError("A nova senha deve ter pelo menos 4 caracteres.");
      return;
    }
    if (passForm.newPassword !== passForm.confirmPassword) {
      setPassError("As senhas não coincidem.");
      return;
    }

    setPassLoading(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user?.id,
          currentPassword: passForm.currentPassword,
          newPassword: passForm.newPassword,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPassError(data.error || "Não foi possível alterar a senha.");
        return;
      }

      const updatedUser = { ...user, isDefaultPassword: false };
      sessionStorage.setItem("user", JSON.stringify(updatedUser));
      setUser(updatedUser);
      setShowDefaultPassBanner(false);
      setPassSuccess(true);
      setPassForm({ currentPassword: "", newPassword: "", confirmPassword: "" });

      setTimeout(() => {
        setShowPassModal(false);
        setPassSuccess(false);
      }, 1500);
    } catch {
      setPassError("Erro de conexão com o servidor.");
    } finally {
      setPassLoading(false);
    }
  };

  const toggleVideoCompleted = async (videoId: string) => {
    const isAlreadyDone = completedIds.includes(videoId);
    const nextState = !isAlreadyDone;

    setCompletedIds((prev) =>
      nextState ? [...prev, videoId] : prev.filter((id) => id !== videoId)
    );

    if (!user?.id || user.id === "admin-master") return;

    setSavingProgress(true);
    try {
      await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.id,
          videoId,
          completed: nextState,
        }),
      });
    } catch (err) {
      console.error("Erro ao salvar progresso:", err);
    } finally {
      setSavingProgress(false);
    }
  };

  const handleDeleteModule = async (
    e: MouseEvent,
    moduleId: string,
    title: string
  ) => {
    e.stopPropagation();
    if (
      !confirm(
        `Tem certeza que deseja apagar o módulo "${title}" e todas as suas aulas?`
      )
    ) {
      return;
    }

    try {
      const res = await fetch(
        `/api/modules?id=${encodeURIComponent(moduleId)}`,
        {
          method: "DELETE",
        }
      );
      if (res.ok) {
        setModules((prev) => prev.filter((m) => m.id !== moduleId));
        if (selectedModule?.id === moduleId) {
          setSelectedModule(null);
        }
      } else {
        alert("Erro ao apagar módulo.");
      }
    } catch (err) {
      console.error("Erro ao apagar módulo:", err);
      alert("Erro de conexão ao apagar módulo.");
    }
  };

  const handleDeleteVideo = async (
    e: MouseEvent,
    videoId: string,
    title: string
  ) => {
    e.stopPropagation();
    if (!confirm(`Tem certeza que deseja apagar a aula "${title}"?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/videos?id=${encodeURIComponent(videoId)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setModules((prev) =>
          prev.map((m) => ({
            ...m,
            videos: (m.videos || []).filter((v) => v.id !== videoId),
          }))
        );
        setSelectedModule((prev) =>
          prev
            ? {
                ...prev,
                videos: (prev.videos || []).filter((v) => v.id !== videoId),
              }
            : null
        );
        if (activeVideo?.id === videoId) {
          setActiveVideo(null);
        }
      } else {
        alert("Erro ao apagar aula.");
      }
    } catch (err) {
      console.error("Erro ao apagar aula:", err);
      alert("Erro de conexão ao apagar aula.");
    }
  };

  const openVideoPlayer = (
    video: VideoItem,
    parentModule?: ModuleItem | null
  ) => {
    if (parentModule) {
      setSelectedModule(parentModule);
    }
    setPlayerTab("playlist");
    setActiveVideo(video);
  };

  const isZoomLink = (url?: string) =>
    Boolean(url && url.toLowerCase().includes("zoom.us"));

  const isAdmin = user?.role === "ADMIN";
  const canTakeNotes =
    !isAdmin && Boolean(user?.id) && user?.id !== "admin-master";

  const firstName = user?.name ? user.name.split(" ")[0] : "Membro";
  const turmaBadge = isAdmin
    ? "Diretoria • Visão Geral"
    : `Turma ${user?.turma || "T3"}`;

  const videosWithModule = modules.flatMap((mod) =>
    (mod.videos || []).map((video) => ({ video, parentModule: mod }))
  );

  const allVideos = videosWithModule.map((item) => item.video);

  const nextVideoEntry =
    videosWithModule.find(({ video }) => !completedIds.includes(video.id)) ||
    videosWithModule[0] ||
    null;

  const currentPlaylist = selectedModule?.videos || allVideos;
  const activeVideoIndex = activeVideo
    ? currentPlaylist.findIndex((v) => v.id === activeVideo.id)
    : -1;
  const prevVideo =
    activeVideoIndex > 0 ? currentPlaylist[activeVideoIndex - 1] : null;
  const nextVideo =
    activeVideoIndex >= 0 && activeVideoIndex < currentPlaylist.length - 1
      ? currentPlaylist[activeVideoIndex + 1]
      : null;

  const totalCompletedAll = allVideos.filter((v) =>
    completedIds.includes(v.id)
  ).length;
  const overallPercent =
    allVideos.length > 0
      ? Math.round((totalCompletedAll / allVideos.length) * 100)
      : 0;

  const filteredModules = modules.filter((m) => {
    const matchesSearch =
      m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.videos || []).some((v) =>
        v.title.toLowerCase().includes(searchQuery.toLowerCase())
      );

    const matchesAdminFilter =
      !isAdmin ||
      adminTurmaFilter === "TODAS" ||
      m.turmasPermitidas?.includes(adminTurmaFilter) ||
      m.turmasPermitidas?.includes("ALL");

    return matchesSearch && matchesAdminFilter;
  });

  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (overallPercent / 100) * circumference;

  return (
    <div className="relative min-h-screen text-white pb-24 overflow-x-hidden">
      <div className="pointer-events-none fixed inset-0 z-0">
        <div className="absolute top-[45%] -left-40 w-[420px] sm:w-[520px] h-[420px] sm:h-[520px] rounded-full bg-[#E50914]/[0.05] blur-[150px]" />
        <div className="absolute bottom-0 right-0 w-[380px] sm:w-[480px] h-[380px] sm:h-[480px] rounded-full bg-[#D4AF37]/[0.05] blur-[150px]" />
      </div>

      <section className="relative z-10 w-full overflow-hidden border-b border-white/[0.07]">
        <div className="pointer-events-none absolute -top-24 left-1/4 w-[420px] sm:w-[540px] h-[260px] sm:h-[320px] rounded-full bg-[#E50914]/[0.09] blur-[140px]" />
        <div className="pointer-events-none absolute top-0 right-1/4 w-[320px] sm:w-[420px] h-[220px] sm:h-[260px] rounded-full bg-[#D4AF37]/[0.06] blur-[130px]" />

        {showDefaultPassBanner && !isAdmin && (
          <div className="relative z-20 max-w-7xl mx-auto px-4 sm:px-10 pt-4 sm:pt-6">
            <div className="rounded-2xl bg-black/65 border border-[#D4AF37]/40 px-4 py-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 backdrop-blur-xl">
              <div className="flex items-center gap-2.5 text-xs sm:text-sm text-white/90">
                <ShieldAlert size={16} className="text-[#D4AF37] shrink-0" />
                <span>
                  Você está usando a senha padrão. Crie uma senha pessoal para proteger seu acesso.
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
                <button
                  onClick={() => {
                    setPassError("");
                    setPassSuccess(false);
                    setShowPassModal(true);
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-[#D4AF37] hover:bg-[#e5c158] text-black font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <KeyRound size={13} /> Criar minha senha
                </button>
                <button
                  onClick={() => setShowDefaultPassBanner(false)}
                  className="p-1.5 rounded-lg text-white/50 hover:text-white cursor-pointer"
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-10 pt-6 pb-8 sm:pt-14 sm:pb-14 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-end">
          <div className="lg:col-span-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.04] border border-[#D4AF37]/30 backdrop-blur-md mb-3.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37] shadow-[0_0_8px_#D4AF37]" />
              <span className="text-[10px] uppercase tracking-[0.22em] text-[#F2D17B] font-bold">
                {turmaBadge}
              </span>
            </div>

            <p className="text-xs sm:text-sm text-white/70 font-medium">
              Olá, <span className="text-white font-semibold">{firstName}</span>
            </p>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold font-serif-editorial text-white tracking-tight leading-[1.06] mt-1">
              Comunique com{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FFF6D6] via-[#F2D17B] to-[#D4AF37]">
                Autoridade.
              </span>
            </h1>

            <p className="text-xs sm:text-base text-white/65 mt-2.5 sm:mt-3.5 max-w-xl leading-relaxed hidden sm:block">
              Acesse as gravações da mentoria, acompanhe seu avanço nos módulos e prepare-se para os encontros ao vivo.
            </p>

            <div className="mt-5 sm:mt-8 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 sm:gap-3">
              {nextVideoEntry && (
                <button
                  onClick={() =>
                    openVideoPlayer(
                      nextVideoEntry.video,
                      nextVideoEntry.parentModule
                    )
                  }
                  className="group w-full sm:w-auto flex items-center justify-center gap-2.5 px-6 py-3 sm:py-3.5 rounded-xl bg-luxury-gold hover:bg-luxury-goldLight text-white font-semibold text-xs uppercase tracking-wider transition-all shadow-[0_14px_34px_-10px_rgba(229,9,20,0.85)] cursor-pointer"
                >
                  <Play
                    fill="currentColor"
                    size={14}
                    className="group-hover:scale-110 transition-transform"
                  />
                  {totalCompletedAll > 0 && totalCompletedAll < allVideos.length
                    ? "Continuar Assistindo"
                    : "Assistir Agora"}
                </button>
              )}

              <div className="grid grid-cols-2 sm:flex items-center gap-2.5 sm:gap-3">
                <Link
                  href="/dashboard/calendario"
                  className="flex items-center justify-center gap-2 px-4 sm:px-5 py-3 sm:py-3.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.11] border border-white/10 hover:border-[#D4AF37]/35 text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-white backdrop-blur-md transition-all"
                >
                  <Calendar size={14} className="text-[#D4AF37] shrink-0" />
                  <span>Agenda</span>
                </Link>

                <Link
                  href="/dashboard/aulas"
                  className="flex items-center justify-center gap-2 px-4 sm:px-5 py-3 sm:py-3.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.09] border border-white/10 text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-white/85 hover:text-white backdrop-blur-md transition-all"
                >
                  <BookOpen size={14} className="text-[#F2D17B] shrink-0" />
                  <span>Materiais</span>
                </Link>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4">
            {isAdmin ? (
              <div className="surface-card rounded-2xl p-4 sm:p-5 flex items-center gap-4">
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl bg-[#D4AF37]/15 border border-[#D4AF37]/35 flex items-center justify-center text-[#F2D17B] shrink-0">
                  <Layers size={22} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] text-[#D4AF37] font-bold">
                    Visão da Diretoria
                  </div>
                  <p className="text-sm sm:text-base font-bold text-white mt-0.5">
                    {modules.length}{" "}
                    {modules.length === 1 ? "módulo" : "módulos"} •{" "}
                    {allVideos.length}{" "}
                    {allVideos.length === 1 ? "aula" : "aulas"}
                  </p>
                  <p className="text-xs text-white/60 mt-0.5 truncate">
                    Gerencie turmas e alunos no menu superior.
                  </p>
                </div>
              </div>
            ) : (
              <div className="surface-card rounded-2xl p-3.5 sm:p-5 flex items-center gap-4">
                <div className="relative w-14 h-14 sm:w-16 sm:h-16 shrink-0 flex items-center justify-center">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 60 60">
                    <circle
                      cx="30"
                      cy="30"
                      r={radius}
                      fill="none"
                      stroke="rgba(255,255,255,0.1)"
                      strokeWidth="4.5"
                    />
                    <circle
                      cx="30"
                      cy="30"
                      r={radius}
                      fill="none"
                      stroke="url(#progressGrad)"
                      strokeWidth="4.5"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                      className="transition-all duration-700"
                    />
                    <defs>
                      <linearGradient
                        id="progressGrad"
                        x1="0%"
                        y1="0%"
                        x2="100%"
                        y2="0%"
                      >
                        <stop offset="0%" stopColor="#E50914" />
                        <stop offset="100%" stopColor="#D4AF37" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <span className="absolute text-xs sm:text-sm font-bold text-white">
                    {overallPercent}%
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] text-[#D4AF37] font-bold">
                    <Award size={12} /> Sua Jornada
                  </div>
                  <p className="text-sm sm:text-base font-bold text-white mt-0.5">
                    {totalCompletedAll} de {allVideos.length}{" "}
                    {allVideos.length === 1
                      ? "aula concluída"
                      : "aulas concluídas"}
                  </p>
                  <p className="text-[11px] sm:text-xs text-white/60 mt-0.5 truncate">
                    {overallPercent === 100 && allVideos.length > 0
                      ? "Você completou todo o acervo liberado."
                      : "Continue avançando no seu ritmo."}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-10 pt-6 sm:pt-9">
        {!loading && !selectedModule && (
          <MomentosIndividuaisPanel userId={user?.id} isAdmin={isAdmin} />
        )}

        {!loading &&
          !selectedModule &&
          !searchQuery &&
          !isAdmin &&
          nextVideoEntry && (
            <div className="mb-8 sm:mb-10">
              <div className="flex items-center gap-2.5 mb-3.5">
                <span className="w-1 h-4 sm:h-5 rounded-full bg-[#D4AF37]" />
                <h2 className="text-xs sm:text-sm uppercase tracking-[0.2em] text-[#F2D17B] font-bold">
                  {totalCompletedAll > 0
                    ? "Continuar Assistindo"
                    : "Próxima Aula"}
                </h2>
              </div>

              <div
                onClick={() =>
                  openVideoPlayer(
                    nextVideoEntry.video,
                    nextVideoEntry.parentModule
                  )
                }
                className="group surface-card rounded-2xl p-3 sm:p-5 flex items-center gap-3.5 sm:gap-5 cursor-pointer active:scale-[0.99] transition-transform"
              >
                <div className="relative w-32 sm:w-64 aspect-video rounded-xl overflow-hidden bg-black border border-white/10 shrink-0">
                  <img
                    src={nextVideoEntry.video.thumbnail}
                    alt={nextVideoEntry.video.title}
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-black/30 group-hover:bg-black/45 transition-colors flex items-center justify-center">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-luxury-gold text-white flex items-center justify-center shadow-[0_10px_25px_rgba(229,9,20,0.7)] group-hover:scale-110 transition-transform">
                      <Play
                        fill="currentColor"
                        size={15}
                        className="ml-0.5 sm:w-[18px] sm:h-[18px]"
                      />
                    </div>
                  </div>
                  <div className="absolute bottom-0 inset-x-0 h-1 bg-white/15">
                    <div
                      className="h-full bg-gradient-to-r from-[#E50914] to-[#D4AF37]"
                      style={{ width: `${Math.max(overallPercent, 10)}%` }}
                    />
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] uppercase tracking-wider font-bold">
                    <span className="text-[#D4AF37] shrink-0">
                      Aula {nextVideoEntry.video.number}
                    </span>
                    <span className="text-white/25">•</span>
                    <span className="text-white/55 truncate">
                      {nextVideoEntry.parentModule.title}
                    </span>
                  </div>
                  <h3 className="text-sm sm:text-xl font-bold text-white group-hover:text-[#F2D17B] transition-colors mt-0.5 sm:mt-1 line-clamp-2 leading-snug">
                    {nextVideoEntry.video.title}
                  </h3>
                  {nextVideoEntry.video.description && (
                    <p className="hidden sm:block text-sm text-white/55 mt-1.5 line-clamp-2">
                      {nextVideoEntry.video.description}
                    </p>
                  )}
                </div>

                <div className="shrink-0">
                  <span className="hidden sm:inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/[0.06] group-hover:bg-luxury-gold border border-white/10 group-hover:border-luxury-gold text-xs font-semibold uppercase tracking-wider text-white transition-all">
                    Assistir <ChevronRight size={14} />
                  </span>
                  <ChevronRight
                    size={18}
                    className="sm:hidden text-white/40 group-hover:text-[#D4AF37]"
                  />
                </div>
              </div>
            </div>
          )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-4 mb-5 sm:mb-8">
          <div className="flex flex-wrap items-center gap-3">
            {selectedModule ? (
              <button
                onClick={() => setSelectedModule(null)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.11] border border-white/10 text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                <ArrowLeft size={14} /> Voltar aos módulos
              </button>
            ) : (
              <>
                <div className="flex items-center gap-2.5">
                  <span className="w-1 h-5 sm:h-6 rounded-full bg-gradient-to-b from-[#E50914] to-[#D4AF37]" />
                  <h2 className="text-xl sm:text-2xl font-bold font-serif-editorial text-white tracking-tight">
                    Módulos da Mentoria
                  </h2>
                </div>

                {isAdmin && (
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.03] border border-white/[0.08] overflow-x-auto max-w-full">
                    {["TODAS", "T1", "T2", "T3", "T4"].map((t) => (
                      <button
                        key={t}
                        onClick={() => setAdminTurmaFilter(t)}
                        className={`px-2.5 sm:px-3 py-1 rounded-lg text-[11px] font-semibold cursor-pointer shrink-0 ${
                          adminTurmaFilter === t
                            ? "filter-pill-active"
                            : "text-white/55 hover:text-white transition-colors"
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          {!selectedModule && (
            <div className="relative w-full sm:w-80">
              <Search
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar aula ou módulo..."
                className="w-full bg-white/[0.04] border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-[16px] sm:text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#D4AF37]/60 backdrop-blur-md transition-colors"
              />
            </div>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-6 lg:gap-7">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="flex flex-col animate-pulse">
                <div className="aspect-[3/4] rounded-xl sm:rounded-2xl bg-white/[0.04] border border-white/[0.07]" />
                <div className="h-2.5 w-20 bg-white/[0.06] rounded mt-3" />
                <div className="h-3.5 w-32 bg-white/[0.08] rounded mt-2" />
                <div className="h-1.5 w-full bg-white/[0.05] rounded-full mt-2.5" />
              </div>
            ))}
          </div>
        ) : !selectedModule ? (
          filteredModules.length === 0 ? (
            <div className="rounded-2xl surface-card p-10 text-center text-sm text-white/55">
              Nenhum módulo disponível para esta visualização no momento.
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-6 lg:gap-7">
              {filteredModules.map((module) => {
                const coverImage =
                  module.coverUrl ||
                  module.videos?.[0]?.thumbnail ||
                  "https://images.unsplash.com/photo-1552664730-d307ca884978?q=80&w=1000&auto=format&fit=crop";
                const modVideos = module.videos || [];
                const totalAulas = modVideos.length;
                const doneAulas = modVideos.filter((v) =>
                  completedIds.includes(v.id)
                ).length;
                const percent =
                  totalAulas > 0
                    ? Math.round((doneAulas / totalAulas) * 100)
                    : 0;

                return (
                  <motion.div
                    key={module.id}
                    whileHover={{ y: -5 }}
                    transition={{ duration: 0.22 }}
                    onClick={() => setSelectedModule(module)}
                    className="group cursor-pointer flex flex-col active:scale-[0.98] transition-transform"
                  >
                    <div className="relative aspect-[3/4] rounded-xl sm:rounded-2xl overflow-hidden bg-[#0E0E12] border border-white/10 group-hover:border-[#D4AF37]/55 transition-all duration-300 shadow-[0_14px_35px_-16px_rgba(0,0,0,0.95)] group-hover:shadow-[0_24px_55px_-16px_rgba(212,175,55,0.22)]">
                      <img
                        src={coverImage}
                        alt={module.title}
                        className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-700"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent opacity-65 group-hover:opacity-90 transition-opacity" />

                      {percent === 100 && totalAulas > 0 && !isAdmin && (
                        <span className="absolute top-2 left-2 sm:top-3 sm:left-3 inline-flex items-center gap-1 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full bg-emerald-500/95 text-black text-[9px] sm:text-[10px] font-bold uppercase tracking-wider shadow">
                          <CheckCircle2 size={10} className="sm:w-3 sm:h-3" />{" "}
                          Completo
                        </span>
                      )}

                      {isAdmin && (
                        <button
                          onClick={(e) =>
                            handleDeleteModule(e, module.id, module.title)
                          }
                          title="Apagar módulo"
                          className="absolute top-2 right-2 sm:top-3 sm:right-3 z-20 w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-black/75 hover:bg-red-600 border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Trash2 size={13} className="sm:w-[15px] sm:h-[15px]" />
                        </button>
                      )}

                      <div className="hidden sm:flex absolute bottom-4 right-4 w-11 h-11 rounded-full bg-luxury-gold text-white items-center justify-center opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300 shadow-[0_10px_25px_rgba(229,9,20,0.65)]">
                        <Play fill="currentColor" size={16} className="ml-0.5" />
                      </div>
                    </div>

                    <div className="pt-2.5 sm:pt-3.5 px-0.5 sm:px-1">
                      <div className="flex items-center justify-between gap-1 text-[9px] sm:text-[10px] uppercase tracking-wider font-bold">
                        <span className="text-[#D4AF37] truncate">
                          {module.turmasPermitidas?.join("•")} • {totalAulas}{" "}
                          {totalAulas === 1 ? "aula" : "aulas"}
                        </span>
                        {!isAdmin && (
                          <span className="text-white/60 shrink-0">
                            {percent}%
                          </span>
                        )}
                      </div>

                      <div className="flex items-start justify-between gap-1.5 mt-1">
                        <h3 className="text-xs sm:text-base font-bold text-white group-hover:text-[#F2D17B] transition-colors line-clamp-2 sm:truncate leading-snug">
                          {module.title}
                        </h3>
                        <ChevronRight
                          size={14}
                          className="hidden sm:block text-white/30 group-hover:text-[#D4AF37] group-hover:translate-x-0.5 transition-all shrink-0 mt-0.5"
                        />
                      </div>

                      {!isAdmin && (
                        <div className="w-full h-1 sm:h-1.5 rounded-full bg-white/[0.08] overflow-hidden mt-2">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              percent === 100 && totalAulas > 0
                                ? "bg-emerald-400"
                                : "bg-gradient-to-r from-[#E50914] to-[#D4AF37]"
                            }`}
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
          >
            <div className="mb-5 sm:mb-8 pb-4 sm:pb-5 border-b border-white/[0.08] flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <span className="text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-[#D4AF37] font-bold">
                  {selectedModule.tag}
                </span>
                <h2 className="text-xl sm:text-3xl font-bold font-serif-editorial text-white mt-0.5 sm:mt-1">
                  {selectedModule.title}
                </h2>
              </div>
              <span className="text-xs text-white/55 font-medium">
                {selectedModule.videos?.length || 0}{" "}
                {(selectedModule.videos?.length || 0) === 1 ? "aula" : "aulas"}
              </span>
            </div>

            {(selectedModule.videos || []).length === 0 ? (
              <div className="surface-card rounded-2xl p-10 text-center text-sm text-white/55">
                Nenhuma aula publicada neste módulo ainda.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
                {(selectedModule.videos || []).map((video) => {
                  const isDone = completedIds.includes(video.id);

                  return (
                    <div
                      key={video.id}
                      onClick={() => openVideoPlayer(video, selectedModule)}
                      className="group cursor-pointer surface-card rounded-xl sm:rounded-2xl p-2.5 sm:p-3 flex flex-row sm:flex-col items-center sm:items-stretch gap-3 sm:gap-0 active:scale-[0.99] transition-transform"
                    >
                      <div className="relative w-32 sm:w-full aspect-video rounded-lg sm:rounded-xl overflow-hidden bg-black border border-white/[0.08] shrink-0">
                        <img
                          src={video.thumbnail}
                          alt={video.title}
                          className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                        />
                        {isDone && (
                          <span className="absolute top-1.5 right-1.5 sm:top-2.5 sm:right-2.5 inline-flex items-center gap-1 px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-full bg-emerald-500/95 text-black text-[9px] sm:text-[10px] font-bold uppercase tracking-wider shadow">
                            <CheckCircle2 size={10} className="sm:w-3 sm:h-3" />
                            <span className="hidden sm:inline">Concluída</span>
                          </span>
                        )}
                        {isAdmin && (
                          <button
                            onClick={(e) =>
                              handleDeleteVideo(e, video.id, video.title)
                            }
                            title="Apagar aula"
                            className="absolute top-1.5 left-1.5 sm:top-2.5 sm:left-2.5 z-20 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-black/75 hover:bg-red-600 border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Trash2 size={12} className="sm:w-3.5 sm:h-3.5" />
                          </button>
                        )}
                        <div className="absolute inset-0 bg-black/20 sm:bg-black/15 group-hover:bg-black/45 transition-colors flex items-center justify-center">
                          <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-full bg-luxury-gold/95 text-white flex items-center justify-center sm:opacity-0 group-hover:opacity-100 sm:scale-90 group-hover:scale-100 transition-all shadow-lg">
                            <Play
                              fill="currentColor"
                              size={14}
                              className="ml-0.5 sm:w-[18px] sm:h-[18px]"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex-1 min-w-0 sm:pt-3.5 sm:pb-1 sm:px-1">
                        <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-[#D4AF37] font-bold">
                          <span>Aula {video.number}</span>
                          {isZoomLink(video.videoUrl) && (
                            <span className="text-white/45">• Zoom</span>
                          )}
                        </div>
                        <h4 className="text-sm sm:text-base font-bold text-white group-hover:text-[#F2D17B] transition-colors mt-0.5 line-clamp-2 leading-snug">
                          {video.title}
                        </h4>
                        {isDone && (
                          <span className="sm:hidden inline-flex items-center gap-1 text-[10px] text-emerald-400 font-semibold mt-1">
                            <CheckCircle2 size={11} /> Concluída
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}
      </div>

      <AnimatePresence>
        {activeVideo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/95 backdrop-blur-xl flex items-end sm:items-center justify-center p-0 sm:p-6 overflow-y-auto"
          >
            <motion.div
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              className="w-full max-w-7xl surface-card rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl max-h-[95dvh] sm:max-h-[92vh] flex flex-col border-t sm:border border-white/12"
            >
              <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-white/[0.08] flex items-center justify-between gap-3 bg-black/50 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/30 text-[#F2D17B] text-[10px] font-bold uppercase tracking-wider shrink-0">
                    Aula {activeVideo.number}
                  </span>
                  <span className="text-xs sm:text-base font-semibold text-white truncate">
                    {activeVideo.title}
                  </span>
                </div>
                <button
                  onClick={() => setActiveVideo(null)}
                  className="w-8 h-8 rounded-full bg-white/[0.08] hover:bg-white/[0.16] border border-white/10 flex items-center justify-center text-white/80 hover:text-white cursor-pointer shrink-0 transition-colors"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto lg:overflow-hidden grid grid-cols-1 lg:grid-cols-12">
                <div className="lg:col-span-8 p-3.5 sm:p-6 flex flex-col justify-between">
                  <div className="relative w-full aspect-video bg-black rounded-xl sm:rounded-2xl overflow-hidden border border-white/10 shadow-2xl flex items-center justify-center">
                    {isZoomLink(activeVideo.videoUrl) ? (
                      <>
                        {activeVideo.thumbnail && (
                          <img
                            src={activeVideo.thumbnail}
                            alt={activeVideo.title}
                            className="w-full h-full object-cover object-top scale-105 opacity-35"
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/55 flex items-center justify-center p-3 sm:p-6">
                          <div className="max-w-md w-full rounded-xl sm:rounded-2xl bg-black/65 backdrop-blur-md border border-white/15 p-3.5 sm:p-6 text-center shadow-2xl">
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 sm:py-1 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/30 text-[#F2D17B] text-[9px] sm:text-[10px] font-bold uppercase tracking-widest mb-2 sm:mb-3">
                              <VideoIcon size={11} /> Gravação no Zoom
                            </div>
                            <h4 className="hidden sm:block text-lg font-bold text-white leading-snug">
                              {activeVideo.title}
                            </h4>
                            <p className="text-[11px] sm:text-xs text-white/70 mb-3 sm:mt-2 sm:mb-5 leading-relaxed">
                              Abra a gravação no Zoom e volte aqui para marcar a aula como concluída.
                            </p>
                            <a
                              href={activeVideo.videoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center justify-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl bg-luxury-gold hover:bg-luxury-goldLight text-white font-bold text-[11px] sm:text-xs uppercase tracking-wider transition-all shadow-[0_12px_30px_-8px_rgba(229,9,20,0.8)]"
                            >
                              Assistir no Zoom <ExternalLink size={13} />
                            </a>
                          </div>
                        </div>
                      </>
                    ) : (
                      <video
                        key={activeVideo.id}
                        src={activeVideo.videoUrl}
                        poster={activeVideo.thumbnail}
                        controls
                        autoPlay
                        playsInline
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>

                  <div className="mt-3.5 sm:mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toggleVideoCompleted(activeVideo.id)}
                        disabled={savingProgress}
                        className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          completedIds.includes(activeVideo.id)
                            ? "bg-emerald-500/15 border border-emerald-500/45 text-emerald-300 hover:bg-emerald-500/25"
                            : "bg-white/[0.06] border border-white/15 text-white hover:border-[#D4AF37]/60"
                        }`}
                      >
                        {completedIds.includes(activeVideo.id) ? (
                          <>
                            <CheckCircle2 size={15} /> Concluída
                          </>
                        ) : (
                          <>
                            <Circle size={15} /> Marcar concluída
                          </>
                        )}
                      </button>

                      {activeVideo.materialUrl && (
                        <a
                          href={activeVideo.materialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.12] border border-white/12 text-white text-xs font-semibold transition-colors shrink-0"
                        >
                          <Download size={14} className="text-[#D4AF37]" />{" "}
                          Material
                        </a>
                      )}
                    </div>

                    {(prevVideo || nextVideo) && (
                      <div className="grid grid-cols-2 sm:flex items-center gap-2">
                        {prevVideo ? (
                          <button
                            onClick={() => setActiveVideo(prevVideo)}
                            className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 text-xs font-semibold text-white/85 hover:text-white transition-colors cursor-pointer"
                          >
                            <ChevronLeft size={14} /> Anterior
                          </button>
                        ) : (
                          <div className="sm:hidden" />
                        )}

                        {nextVideo && (
                          <button
                            onClick={() => setActiveVideo(nextVideo)}
                            className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-luxury-gold hover:bg-luxury-goldLight text-white text-xs font-semibold transition-all cursor-pointer shadow-[0_10px_24px_-8px_rgba(229,9,20,0.75)]"
                          >
                            Próxima <ChevronRight size={14} />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-white/[0.08] bg-black/30 flex flex-col lg:max-h-[600px]">
                  <div className="p-3 border-b border-white/[0.08] grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPlayerTab("playlist")}
                      className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                        playerTab === "playlist"
                          ? "filter-pill-active"
                          : "text-white/55 hover:text-white hover:bg-white/[0.04]"
                      }`}
                    >
                      <ListVideo size={14} /> Aulas ({currentPlaylist.length})
                    </button>

                    {canTakeNotes ? (
                      <button
                        type="button"
                        onClick={() => setPlayerTab("notes")}
                        className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          playerTab === "notes"
                            ? "filter-pill-active"
                            : "text-white/55 hover:text-white hover:bg-white/[0.04]"
                        }`}
                      >
                        <StickyNote size={14} /> Anotações
                      </button>
                    ) : (
                      <div className="flex items-center justify-center text-[11px] text-white/35 font-medium">
                        Modo Diretoria
                      </div>
                    )}
                  </div>

                  {playerTab === "playlist" ? (
                    <div className="flex-1 lg:overflow-y-auto p-3 space-y-2 pb-6 lg:pb-3">
                      {currentPlaylist.map((item) => {
                        const isCurrent = item.id === activeVideo.id;
                        const isItemDone = completedIds.includes(item.id);

                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setActiveVideo(item)}
                            className={`w-full text-left p-3 rounded-xl border transition-all flex items-start gap-3 cursor-pointer ${
                              isCurrent
                                ? "bg-[#D4AF37]/12 border-[#D4AF37]/40"
                                : "bg-white/[0.02] hover:bg-white/[0.06] border-white/[0.06]"
                            }`}
                          >
                            <div className="mt-0.5 shrink-0">
                              {isItemDone ? (
                                <CheckCircle2
                                  size={16}
                                  className="text-emerald-400"
                                />
                              ) : isCurrent ? (
                                <Play
                                  size={15}
                                  fill="currentColor"
                                  className="text-[#F2D17B]"
                                />
                              ) : (
                                <Circle size={15} className="text-white/30" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-[10px] uppercase tracking-wider font-bold text-[#D4AF37]">
                                Aula {item.number}
                              </p>
                              <p
                                className={`text-xs font-semibold mt-0.5 line-clamp-2 ${
                                  isCurrent ? "text-white" : "text-white/75"
                                }`}
                              >
                                {item.title}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex-1 p-3.5 sm:p-4 flex flex-col pb-6 lg:pb-4">
                      <div className="flex items-center justify-between mb-2.5">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#F2D17B]">
                          Caderno da Aula {activeVideo.number}
                        </span>
                        {noteSavedFeedback && (
                          <span className="text-xs text-emerald-400 flex items-center gap-1">
                            <CheckCircle2 size={13} /> Salvo
                          </span>
                        )}
                      </div>

                      <textarea
                        disabled={loadingNote}
                        value={noteContent}
                        onChange={(e) => setNoteContent(e.target.value)}
                        placeholder={
                          loadingNote
                            ? "Carregando suas anotações..."
                            : "Anote aqui seus principais insights e planos de ação desta aula..."
                        }
                        className="flex-1 min-h-[160px] lg:min-h-[220px] w-full bg-black/65 border border-white/10 rounded-xl p-3.5 text-[16px] sm:text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[#D4AF37]/60 resize-none leading-relaxed"
                      />

                      <button
                        type="button"
                        onClick={handleSaveNote}
                        disabled={savingNote || loadingNote}
                        className="mt-3 w-full py-3 rounded-xl bg-[#D4AF37] hover:bg-[#e5c158] disabled:opacity-50 text-black font-bold text-xs uppercase tracking-wider transition-colors flex items-center justify-center gap-2 cursor-pointer"
                      >
                        {savingNote ? (
                          <>
                            <Loader2 size={14} className="animate-spin" />{" "}
                            Salvando...
                          </>
                        ) : (
                          <>
                            <Save size={14} /> Salvar Anotações
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {showPassModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md surface-card rounded-2xl p-6 sm:p-7 border border-white/15">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold font-serif-editorial text-white">
                Criar minha nova senha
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
                  Senha atualizada com sucesso!
                </p>
              </div>
            ) : (
              <form onSubmit={handleChangeDefaultPassword} className="space-y-4">
                <div>
                  <label className="block text-xs text-white/60 mb-1">
                    Senha atual (padrão)
                  </label>
                  <input
                    type={showPassChars ? "text" : "password"}
                    required
                    value={passForm.currentPassword}
                    onChange={(e) =>
                      setPassForm({
                        ...passForm,
                        currentPassword: e.target.value,
                      })
                    }
                    placeholder="mentoria2026"
                    className="w-full bg-black/80 border border-white/10 rounded-lg p-3 text-[16px] sm:text-sm text-white focus:border-[#D4AF37]/70 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs text-white/60 mb-1">
                    Nova senha
                  </label>
                  <input
                    type={showPassChars ? "text" : "password"}
                    required
                    minLength={4}
                    value={passForm.newPassword}
                    onChange={(e) =>
                      setPassForm({ ...passForm, newPassword: e.target.value })
                    }
                    placeholder="Escolha sua nova senha"
                    className="w-full bg-black/80 border border-white/10 rounded-lg p-3 text-[16px] sm:text-sm text-white focus:border-[#D4AF37]/70 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs text-white/60 mb-1">
                    Confirmar nova senha
                  </label>
                  <input
                    type={showPassChars ? "text" : "password"}
                    required
                    minLength={4}
                    value={passForm.confirmPassword}
                    onChange={(e) =>
                      setPassForm({
                        ...passForm,
                        confirmPassword: e.target.value,
                      })
                    }
                    placeholder="Repita sua nova senha"
                    className="w-full bg-black/80 border border-white/10 rounded-lg p-3 text-[16px] sm:text-sm text-white focus:border-[#D4AF37]/70 focus:outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setShowPassChars((p) => !p)}
                  className="inline-flex items-center gap-1.5 text-xs text-white/55 hover:text-white cursor-pointer"
                >
                  {showPassChars ? <EyeOff size={14} /> : <Eye size={14} />}
                  {showPassChars ? "Ocultar senhas" : "Mostrar senhas"}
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