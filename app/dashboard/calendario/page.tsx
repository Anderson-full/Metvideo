"use client";

import { useState, useEffect, type FormEvent } from "react";
import {
  Calendar,
  Clock,
  Plus,
  X,
  Trash2,
  CalendarPlus,
  User as UserIcon,
  Sparkles,
  Radio,
  CheckCircle2,
  Ticket,
  Users,
  Mail,
  Loader2,
} from "lucide-react";
import { motion } from "framer-motion";

type RsvpEntry = {
  id: string;
  eventId: string;
  userId: string;
  name: string;
  email: string;
  turma: string;
  createdAt: string;
};

type LiveEvent = {
  id: string;
  title: string;
  mentor: string;
  date: string;
  dayOfWeek?: string;
  time: string;
  turma: string;
  description?: string;
  rsvps?: RsvpEntry[];
};

type SessionUser = {
  id?: string;
  name?: string;
  email?: string;
  role?: string;
  turma?: string;
};

type TimeLeft = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isLiveOrPast: boolean;
};

function getTimeLeft(date: string, time: string): TimeLeft {
  const target = new Date(`${date}T${time || "19:30"}:00`).getTime();
  const now = Date.now();
  const diff = target - now;

  if (Number.isNaN(target) || diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isLiveOrPast: true };
  }

  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
    isLiveOrPast: false,
  };
}

export default function CalendarioPage() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [events, setEvents] = useState<LiveEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingEvent, setSavingEvent] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [selectedRsvpEvent, setSelectedRsvpEvent] = useState<LiveEvent | null>(
    null
  );
  const [countdown, setCountdown] = useState<TimeLeft>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    isLiveOrPast: false,
  });
  const [form, setForm] = useState({
    title: "",
    mentor: "",
    date: "",
    time: "19:30",
    turma: "TODAS",
    description: "",
  });

  useEffect(() => {
    const loadEvents = async () => {
      const sessionUser: SessionUser = JSON.parse(
        sessionStorage.getItem("user") || "{}"
      );
      setUser(sessionUser);

      const turma = sessionUser.turma || "T3";
      const role = sessionUser.role || "STUDENT";

      try {
        const res = await fetch(
          `/api/events?turma=${encodeURIComponent(turma)}&role=${encodeURIComponent(role)}`,
          { cache: "no-store" }
        );
        if (res.ok) {
          const data = await res.json();
          setEvents(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        console.error("Erro ao carregar agenda:", err);
      } finally {
        setLoading(false);
      }
    };

    loadEvents();
  }, []);

  const isAdmin = user?.role === "ADMIN";
  const userTurma = user?.turma || "T3";

  const visibleEvents = [...events].sort((a, b) =>
    `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)
  );

  const featuredEvent = visibleEvents[0] || null;
  const upcomingEvents = visibleEvents.slice(1);

  useEffect(() => {
    if (!featuredEvent) return;
    const tick = () =>
      setCountdown(getTimeLeft(featuredEvent.date, featuredEvent.time));
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [featuredEvent?.id, featuredEvent?.date, featuredEvent?.time]);

  const isUserConfirmed = (ev: LiveEvent) =>
    Boolean(user?.id) && (ev.rsvps || []).some((c) => c.userId === user?.id);

  const toggleRsvp = async (eventId: string) => {
    if (!user?.id || user.id === "admin-master") return;
    setTogglingId(eventId);

    try {
      const res = await fetch("/api/events", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId,
          userId: user.id,
          name: user.name || "Aluno",
          email: user.email || "",
          turma: userTurma,
        }),
      });

      const updated: LiveEvent = await res.json();
      if (res.ok && updated?.id) {
        setEvents((prev) =>
          prev.map((ev) => (ev.id === updated.id ? updated : ev))
        );
      } else {
        alert("Não foi possível atualizar sua confirmação.");
      }
    } catch {
      alert("Erro de conexão ao confirmar presença.");
    } finally {
      setTogglingId(null);
    }
  };

  const handleAddEvent = async (e: FormEvent) => {
    e.preventDefault();
    setSavingEvent(true);

    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Erro ao agendar encontro.");
        return;
      }

      setEvents((prev) =>
        [...prev, data].sort((a, b) =>
          `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)
        )
      );
      setForm({
        title: "",
        mentor: "",
        date: "",
        time: "19:30",
        turma: "TODAS",
        description: "",
      });
      setShowModal(false);
    } catch {
      alert("Erro de conexão ao agendar encontro.");
    } finally {
      setSavingEvent(false);
    }
  };

  const handleDeleteEvent = async (id: string) => {
    if (!confirm("Deseja remover este encontro da agenda?")) return;

    try {
      const res = await fetch(`/api/events?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setEvents((prev) => prev.filter((ev) => ev.id !== id));
        if (selectedRsvpEvent?.id === id) setSelectedRsvpEvent(null);
      } else {
        alert("Erro ao excluir encontro.");
      }
    } catch {
      alert("Erro de conexão ao excluir encontro.");
    }
  };

  const formatDateParts = (isoDate: string) => {
    const [y, m, d] = isoDate.split("-").map(Number);
    if (!y || !m || !d) return { day: "--", month: "---", weekday: "" };
    const months = [
      "JAN",
      "FEV",
      "MAR",
      "ABR",
      "MAI",
      "JUN",
      "JUL",
      "AGO",
      "SET",
      "OUT",
      "NOV",
      "DEZ",
    ];
    const weekdays = [
      "Domingo",
      "Segunda",
      "Terça",
      "Quarta",
      "Quinta",
      "Sexta",
      "Sábado",
    ];
    const dateObj = new Date(y, m - 1, d);
    return {
      day: String(d).padStart(2, "0"),
      month: months[m - 1] || "---",
      weekday: weekdays[dateObj.getDay()] || "",
    };
  };

  const buildGoogleCalendarUrl = (ev: LiveEvent) => {
    const cleanDate = ev.date.replace(/-/g, "");
    const [hh, mm] = (ev.time || "19:30").split(":");
    const start = `${cleanDate}T${hh || "19"}${mm || "30"}00`;
    const endHour = String((Number(hh || 19) + 1) % 24).padStart(2, "0");
    const end = `${cleanDate}T${endHour}${mm || "30"}00`;
    const details = `${
      ev.description || "Encontro ao vivo da Mentoria Comunique com Autoridade."
    }\nO link de acesso será enviado no dia do encontro.`;
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
      ev.title
    )}&dates=${start}/${end}&details=${encodeURIComponent(details)}`;
  };

  return (
    <div className="relative p-4 sm:p-10 pt-8 sm:pt-12 max-w-6xl mx-auto pb-28">
      <div className="pointer-events-none fixed inset-0 z-0">
        <div className="absolute top-24 left-1/3 w-[420px] h-[260px] rounded-full bg-[#D4AF37]/[0.06] blur-[150px]" />
        <div className="absolute bottom-20 right-1/4 w-[380px] h-[280px] rounded-full bg-[#E50914]/[0.05] blur-[150px]" />
      </div>

      <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-10">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.04] border border-[#D4AF37]/30 mb-3">
            <Radio size={12} className="text-[#E50914] animate-pulse" />
            <span className="text-[10px] uppercase tracking-[0.22em] text-[#F2D17B] font-bold">
              {isAdmin
                ? "Diretoria • Palco Ao Vivo"
                : `Palco Ao Vivo • Turma ${userTurma}`}
            </span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-bold font-serif-editorial text-white tracking-tight">
            Agenda &{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FFF6D6] via-[#F2D17B] to-[#D4AF37]">
              Encontros VIP
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-white/55 mt-2 max-w-xl">
            Confirme sua presença nos próximos encontros ao vivo e salve o lembrete na sua agenda. O link da sala é enviado no dia do evento.
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-luxury-gold hover:bg-luxury-goldLight text-white font-semibold text-xs uppercase tracking-wider transition-all shadow-[0_12px_30px_-10px_rgba(229,9,20,0.75)] cursor-pointer shrink-0"
          >
            <Plus size={15} /> Novo Encontro
          </button>
        )}
      </div>

      {loading ? (
        <div className="relative z-10 space-y-4">
          <div className="h-64 rounded-3xl bg-white/[0.04] border border-white/[0.07] animate-pulse" />
          <div className="h-28 rounded-2xl bg-white/[0.04] border border-white/[0.07] animate-pulse" />
        </div>
      ) : !featuredEvent ? (
        <div className="relative z-10 surface-card rounded-3xl p-12 text-center">
          <Calendar size={34} className="mx-auto text-[#D4AF37]/70 mb-3" />
          <p className="text-base font-semibold text-white">
            Nenhum encontro agendado no momento
          </p>
          <p className="text-xs text-white/50 mt-1">
            {isAdmin
              ? 'Clique em "Novo Encontro" acima para publicar a próxima data.'
              : "Assim que a próxima sessão ao vivo for marcada, seu passe aparecerá aqui."}
          </p>
        </div>
      ) : (
        <div className="relative z-10 space-y-10 sm:space-y-12">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="relative rounded-3xl overflow-hidden border border-[#D4AF37]/35 bg-gradient-to-br from-[#16130D] via-[#0D0D11] to-[#13090B] shadow-[0_30px_80px_-28px_rgba(0,0,0,0.95),0_0_40px_-22px_rgba(212,175,55,0.3)]"
          >
            <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-[#F2D17B]/70 to-transparent" />

            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-8 p-6 sm:p-8 lg:p-10 flex flex-col justify-between relative">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[10px] font-bold uppercase tracking-[0.2em] text-[#F2D17B]">
                      <Sparkles size={11} /> Próximo Encontro em Destaque
                    </span>
                    <span className="text-[11px] font-semibold uppercase tracking-widest text-white/45">
                      {featuredEvent.turma === "TODAS"
                        ? "Acesso Geral"
                        : `Exclusivo ${featuredEvent.turma}`}
                    </span>
                  </div>

                  <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold font-serif-editorial text-white leading-tight">
                    {featuredEvent.title}
                  </h2>

                  <p className="text-xs sm:text-sm text-[#F2D17B] font-medium mt-2.5 flex items-center gap-2">
                    <UserIcon size={14} className="text-[#D4AF37]" />
                    Com {featuredEvent.mentor}
                  </p>

                  {featuredEvent.description && (
                    <p className="text-xs sm:text-sm text-white/65 mt-3 max-w-2xl leading-relaxed">
                      {featuredEvent.description}
                    </p>
                  )}
                </div>

                <div className="mt-7 pt-6 border-t border-white/[0.08]">
                  <p className="text-[10px] uppercase tracking-[0.22em] text-white/45 font-bold mb-3">
                    {countdown.isLiveOrPast
                      ? "Status do Encontro"
                      : "Contagem Regressiva para o Palco"}
                  </p>

                  {countdown.isLiveOrPast ? (
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-bold uppercase tracking-wider">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                      Dia do encontro — confira o link no grupo
                    </div>
                  ) : (
                    <div className="grid grid-cols-4 gap-2.5 sm:gap-3 max-w-md">
                      {[
                        { label: "Dias", value: countdown.days },
                        { label: "Horas", value: countdown.hours },
                        { label: "Min", value: countdown.minutes },
                        { label: "Seg", value: countdown.seconds },
                      ].map((unit) => (
                        <div
                          key={unit.label}
                          className="rounded-2xl bg-black/55 border border-white/10 py-3 px-2 text-center backdrop-blur-md"
                        >
                          <p className="text-xl sm:text-2xl font-bold text-white tabular-nums leading-none">
                            {String(unit.value).padStart(2, "0")}
                          </p>
                          <p className="text-[9px] sm:text-[10px] uppercase tracking-widest text-[#D4AF37] font-semibold mt-1.5">
                            {unit.label}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="lg:col-span-4 relative border-t lg:border-t-0 lg:border-l border-dashed border-[#D4AF37]/30 bg-black/45 p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="hidden lg:block absolute -top-3.5 -left-3.5 w-7 h-7 rounded-full bg-[#070709] border border-[#D4AF37]/30" />
                <div className="hidden lg:block absolute -bottom-3.5 -left-3.5 w-7 h-7 rounded-full bg-[#070709] border border-[#D4AF37]/30" />

                <div>
                  <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.2em] text-white/45 font-bold mb-4">
                    <span className="inline-flex items-center gap-1.5 text-[#F2D17B]">
                      <Ticket size={13} className="text-[#D4AF37]" /> VIP PASS
                    </span>
                    {isAdmin && (
                      <button
                        onClick={() => handleDeleteEvent(featuredEvent.id)}
                        title="Excluir encontro"
                        className="text-white/40 hover:text-red-400 transition-colors cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>

                  {(() => {
                    const { day, month, weekday } = formatDateParts(
                      featuredEvent.date
                    );
                    return (
                      <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-2xl bg-gradient-to-b from-[#D4AF37]/25 to-[#D4AF37]/5 border border-[#D4AF37]/40 flex flex-col items-center justify-center shrink-0">
                          <span className="text-2xl font-bold text-white leading-none">
                            {day}
                          </span>
                          <span className="text-[10px] font-bold tracking-[0.2em] text-[#F2D17B] mt-1">
                            {month}
                          </span>
                        </div>
                        <div>
                          <p className="text-sm font-bold text-white">
                            {weekday}
                          </p>
                          <p className="text-xs text-white/65 flex items-center gap-1.5 mt-1">
                            <Clock size={12} className="text-[#D4AF37]" />{" "}
                            {featuredEvent.time} (Horário de Brasília)
                          </p>
                        </div>
                      </div>
                    );
                  })()}
                </div>

                <div className="space-y-2.5">
                  {isAdmin ? (
                    <button
                      type="button"
                      onClick={() => setSelectedRsvpEvent(featuredEvent)}
                      className="w-full py-3 px-4 rounded-xl bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 border border-[#D4AF37]/45 text-[#F2D17B] text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      <Users size={15} />
                      Confirmados ({featuredEvent.rsvps?.length || 0})
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={togglingId === featuredEvent.id}
                      onClick={() => toggleRsvp(featuredEvent.id)}
                      className={`w-full py-3 px-4 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-60 ${
                        isUserConfirmed(featuredEvent)
                          ? "bg-emerald-500/15 border border-emerald-500/45 text-emerald-300"
                          : "bg-luxury-gold hover:bg-luxury-goldLight text-white shadow-[0_12px_28px_-10px_rgba(229,9,20,0.8)]"
                      }`}
                    >
                      {togglingId === featuredEvent.id ? (
                        <Loader2 size={15} className="animate-spin" />
                      ) : (
                        <CheckCircle2 size={15} />
                      )}
                      {isUserConfirmed(featuredEvent)
                        ? "Presença Confirmada"
                        : "Confirmar Presença"}
                    </button>
                  )}

                  <a
                    href={buildGoogleCalendarUrl(featuredEvent)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2.5 px-4 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 text-xs font-semibold text-white/80 hover:text-white flex items-center justify-center gap-2 transition-colors"
                  >
                    <CalendarPlus size={14} className="text-[#D4AF37]" /> Salvar
                    no Google Agenda
                  </a>

                  <p className="text-[11px] text-white/40 text-center pt-1">
                    O link de acesso será enviado no dia do encontro.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>

          {upcomingEvents.length > 0 && (
            <div>
              <div className="flex items-center gap-2.5 mb-6">
                <span className="w-1 h-5 rounded-full bg-gradient-to-b from-[#E50914] to-[#D4AF37]" />
                <h2 className="text-lg sm:text-xl font-bold font-serif-editorial text-white">
                  Próximas Datas na Linha do Tempo
                </h2>
              </div>

              <div className="relative pl-6 sm:pl-9 space-y-5">
                <div className="absolute left-2 sm:left-3 top-3 bottom-3 w-[2px] bg-gradient-to-b from-[#D4AF37]/70 via-white/15 to-transparent" />

                {upcomingEvents.map((ev, index) => {
                  const { day, month, weekday } = formatDateParts(ev.date);
                  const isConfirmed = isUserConfirmed(ev);
                  const totalConfirmed = ev.rsvps?.length || 0;

                  return (
                    <motion.div
                      key={ev.id}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.25, delay: index * 0.06 }}
                      className="relative"
                    >
                      <span className="absolute -left-[22px] sm:-left-[30px] top-6 w-3.5 h-3.5 rounded-full bg-[#070709] border-2 border-[#D4AF37] shadow-[0_0_12px_rgba(212,175,55,0.7)]" />

                      <div className="surface-card rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
                        <div className="flex items-start gap-4 min-w-0">
                          <div className="w-14 h-14 rounded-2xl bg-white/[0.04] border border-white/10 flex flex-col items-center justify-center shrink-0">
                            <span className="text-lg font-bold text-white leading-none">
                              {day}
                            </span>
                            <span className="text-[9px] font-bold tracking-[0.2em] text-[#D4AF37] mt-1">
                              {month}
                            </span>
                          </div>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-wider font-bold">
                              <span className="text-[#F2D17B]">
                                {weekday} • {ev.time}
                              </span>
                              <span className="text-white/25">•</span>
                              <span className="text-white/55">
                                {ev.turma === "TODAS"
                                  ? "Todas as Turmas"
                                  : `Turma ${ev.turma}`}
                              </span>
                            </div>

                            <h3 className="text-base sm:text-lg font-bold text-white mt-1 leading-snug">
                              {ev.title}
                            </h3>

                            <p className="text-xs text-white/55 mt-1 flex items-center gap-1.5">
                              <UserIcon size={12} className="text-[#D4AF37]" />{" "}
                              {ev.mentor}
                            </p>

                            {ev.description && (
                              <p className="text-xs text-white/55 mt-2 max-w-2xl leading-relaxed">
                                {ev.description}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {isAdmin ? (
                            <button
                              type="button"
                              onClick={() => setSelectedRsvpEvent(ev)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 border border-[#D4AF37]/40 text-xs font-semibold text-[#F2D17B] transition-colors cursor-pointer"
                            >
                              <Users size={13} /> Confirmados ({totalConfirmed})
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={togglingId === ev.id}
                              onClick={() => toggleRsvp(ev.id)}
                              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer disabled:opacity-60 ${
                                isConfirmed
                                  ? "bg-emerald-500/15 border border-emerald-500/40 text-emerald-300"
                                  : "bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 text-white/80"
                              }`}
                            >
                              {togglingId === ev.id ? (
                                <Loader2 size={13} className="animate-spin" />
                              ) : (
                                <CheckCircle2 size={13} />
                              )}
                              {isConfirmed ? "Confirmado" : "Confirmar Presença"}
                            </button>
                          )}

                          <a
                            href={buildGoogleCalendarUrl(ev)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 text-xs font-semibold text-white/80 hover:text-white transition-colors"
                          >
                            <CalendarPlus size={13} className="text-[#D4AF37]" />{" "}
                            Lembrar
                          </a>

                          {isAdmin && (
                            <button
                              onClick={() => handleDeleteEvent(ev.id)}
                              title="Excluir encontro"
                              className="w-9 h-9 rounded-xl bg-white/[0.04] hover:bg-red-600/85 border border-white/10 flex items-center justify-center text-white/55 hover:text-white transition-colors cursor-pointer"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {selectedRsvpEvent && isAdmin && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-lg surface-card rounded-2xl p-6 sm:p-7 border border-white/15">
            <div className="flex justify-between items-start gap-3 mb-5">
              <div>
                <span className="text-[10px] uppercase tracking-[0.2em] text-[#D4AF37] font-bold">
                  Lista de Presença ({selectedRsvpEvent.rsvps?.length || 0})
                </span>
                <h3 className="text-lg sm:text-xl font-semibold font-serif-editorial text-white mt-0.5">
                  {selectedRsvpEvent.title}
                </h3>
              </div>
              <button
                onClick={() => setSelectedRsvpEvent(null)}
                className="text-white/50 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {(selectedRsvpEvent.rsvps || []).length === 0 ? (
              <div className="py-10 text-center text-xs text-white/50">
                Nenhum aluno confirmou presença neste encontro ainda.
              </div>
            ) : (
              <div className="max-h-80 overflow-y-auto space-y-2.5 pr-1">
                {(selectedRsvpEvent.rsvps || []).map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.08] flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">
                        {item.name}
                      </p>
                      {item.email && (
                        <p className="text-xs text-white/50 flex items-center gap-1.5 mt-0.5 truncate">
                          <Mail size={11} className="text-[#D4AF37] shrink-0" />{" "}
                          {item.email}
                        </p>
                      )}
                    </div>
                    <span className="px-2.5 py-1 rounded-md bg-[#D4AF37]/12 border border-[#D4AF37]/30 text-[10px] font-bold text-[#F2D17B] shrink-0">
                      {item.turma}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {showModal && isAdmin && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-lg surface-card rounded-2xl p-6 sm:p-8 border border-white/15">
            <div className="flex justify-between items-center mb-5">
              <h3 className="text-xl font-semibold font-serif-editorial text-white">
                Agendar Encontro Ao Vivo
              </h3>
              <button
                onClick={() => setShowModal(false)}
                disabled={savingEvent}
                className="text-white/50 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddEvent} className="space-y-4">
              <div>
                <label className="block text-xs text-white/60 mb-1">
                  Tema do Encontro
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Ex: Hotseat de Oratória e Palco"
                  className="w-full bg-black/80 border border-white/10 rounded-lg p-3 text-sm text-white focus:border-[#D4AF37]/70 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-white/60 mb-1">
                    Mentor(a)
                  </label>
                  <input
                    type="text"
                    required
                    value={form.mentor}
                    onChange={(e) =>
                      setForm({ ...form, mentor: e.target.value })
                    }
                    placeholder="Nome do mentor"
                    className="w-full bg-black/80 border border-white/10 rounded-lg p-3 text-sm text-white focus:border-[#D4AF37]/70 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-white/60 mb-1">
                    Turma
                  </label>
                  <select
                    value={form.turma}
                    onChange={(e) =>
                      setForm({ ...form, turma: e.target.value })
                    }
                    className="w-full bg-black/80 border border-white/10 rounded-lg p-3 text-sm text-white focus:border-[#D4AF37]/70 focus:outline-none"
                  >
                    <option value="TODAS">Todas as Turmas</option>
                    <option value="T1">Turma T1</option>
                    <option value="T2">Turma T2</option>
                    <option value="T3">Turma T3</option>
                    <option value="T4">Turma T4</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-white/60 mb-1">
                    Data
                  </label>
                  <input
                    type="date"
                    required
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full bg-black/80 border border-white/10 rounded-lg p-3 text-sm text-white focus:border-[#D4AF37]/70 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-white/60 mb-1">
                    Horário
                  </label>
                  <input
                    type="time"
                    required
                    value={form.time}
                    onChange={(e) => setForm({ ...form, time: e.target.value })}
                    className="w-full bg-black/80 border border-white/10 rounded-lg p-3 text-sm text-white focus:border-[#D4AF37]/70 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-white/60 mb-1">
                  Descrição (opcional)
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="Resumo do que será abordado..."
                  className="w-full bg-black/80 border border-white/10 rounded-lg p-3 text-sm text-white focus:border-[#D4AF37]/70 focus:outline-none resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={savingEvent}
                className="w-full py-3.5 rounded-xl bg-luxury-gold hover:bg-luxury-goldLight disabled:opacity-50 text-white font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer shadow-[0_12px_28px_-10px_rgba(229,9,20,0.7)]"
              >
                {savingEvent ? (
                  <>
                    <Loader2 size={15} className="animate-spin" /> Publicando...
                  </>
                ) : (
                  "Publicar no Palco"
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}