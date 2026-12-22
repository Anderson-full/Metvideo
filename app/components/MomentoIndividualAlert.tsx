"use client";

import { useState, useEffect } from "react";
import {
  BellRing,
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  Users,
  X,
  Sparkles,
  Loader2,
  Search,
  UserCheck,
  Clock,
} from "lucide-react";

type MomentoItem = {
  id: string;
  userId: string;
  mentorName: string;
  status: string;
};

type StudentWithMomentos = {
  id: string;
  name: string;
  email: string;
  turma: string;
  momentos: MomentoItem[];
};

type Props = {
  userId?: string;
  isAdmin: boolean;
};

const MENTORES_SUGERIDOS = [
  "Gabriele Bonet",
  "Amanda Ribeiro",
  "Édem Davanzzo",
  "Rogério Magalhães",
  "Lara Medeiros",
  "Cleidir Rossarolla",
];

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function MomentosIndividuaisPanel({ userId, isAdmin }: Props) {
  const [studentMomentos, setStudentMomentos] = useState<MomentoItem[]>([]);
  const [students, setStudents] = useState<StudentWithMomentos[]>([]);
  const [selectedMentor, setSelectedMentor] = useState(MENTORES_SUGERIDOS[0]);
  const [customMentor, setCustomMentor] = useState("");
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [turmaFilter, setTurmaFilter] = useState("TODAS");
  const [searchStudent, setSearchStudent] = useState("");
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const activeMentor = customMentor.trim() || selectedMentor;

  const loadData = async () => {
    try {
      if (isAdmin) {
        const res = await fetch("/api/momentos?role=ADMIN", {
          cache: "no-store",
        });
        if (res.ok) {
          const data: StudentWithMomentos[] = await res.json();
          setStudents(Array.isArray(data) ? data : []);
        }
      } else if (userId && userId !== "admin-master") {
        const res = await fetch(
          `/api/momentos?userId=${encodeURIComponent(userId)}`,
          { cache: "no-store" }
        );
        if (res.ok) {
          const data: MomentoItem[] = await res.json();
          setStudentMomentos(Array.isArray(data) ? data : []);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
  }, [userId, isAdmin]);

  const toggleSelectStudent = (id: string) => {
    setSelectedUserIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAssignBulk = async () => {
    if (!activeMentor || selectedUserIds.length === 0) return;
    setSaving(true);
    try {
      const res = await fetch("/api/momentos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mentorName: activeMentor,
          userIds: selectedUserIds,
        }),
      });
      if (res.ok) {
        setSelectedUserIds([]);
        await loadData();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (item: MomentoItem) => {
    const nextStatus = item.status === "CONCLUIDO" ? "PENDENTE" : "CONCLUIDO";
    await fetch("/api/momentos", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, status: nextStatus }),
    });
    await loadData();
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/momentos?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    await loadData();
  };

  if (isAdmin) {
    const totalPendentes = students.reduce(
      (acc, s) =>
        acc + s.momentos.filter((m) => m.status !== "CONCLUIDO").length,
      0
    );

    const turmasDisponiveis = [
      "TODAS",
      ...Array.from(new Set(students.map((s) => s.turma).filter(Boolean))),
    ];

    const filteredStudents = students.filter((s) => {
      const matchTurma = turmaFilter === "TODAS" || s.turma === turmaFilter;
      const matchSearch =
        s.name.toLowerCase().includes(searchStudent.toLowerCase()) ||
        s.email.toLowerCase().includes(searchStudent.toLowerCase());
      return matchTurma && matchSearch;
    });

    const unassignedVisible = filteredStudents.filter(
      (s) =>
        !s.momentos.some(
          (m) => m.mentorName.toLowerCase() === activeMentor.toLowerCase()
        )
    );

    const handleSelectAllUnassigned = () => {
      const ids = unassignedVisible.map((s) => s.id);
      const allSelected =
        ids.length > 0 && ids.every((id) => selectedUserIds.includes(id));
      if (allSelected) {
        setSelectedUserIds((prev) => prev.filter((id) => !ids.includes(id)));
      } else {
        setSelectedUserIds((prev) => Array.from(new Set([...prev, ...ids])));
      }
    };

    return (
      <>
        <div className="mb-7 sm:mb-9 relative overflow-hidden rounded-2xl border border-[#D4AF37]/30 bg-gradient-to-r from-[#15120C] via-[#0D0D11] to-[#110B0D] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[0_18px_45px_-22px_rgba(212,175,55,0.22)]">
          <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-[#F2D17B]/50 to-transparent" />
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/35 flex items-center justify-center text-[#F2D17B] shrink-0">
              <Users size={19} />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#D4AF37] font-bold">
                Controle de Momentos Individuais
              </p>
              <p className="text-sm sm:text-base font-bold text-white mt-0.5">
                {totalPendentes}{" "}
                {totalPendentes === 1
                  ? "momento pendente"
                  : "momentos pendentes"}{" "}
                entre {students.length} alunos
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowAdminModal(true)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#e5c158] text-black font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer shrink-0"
          >
            <Plus size={14} /> Gerenciar Pendências
          </button>
        </div>

        {showAdminModal && (
          <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
            <div className="w-full max-w-2xl surface-card rounded-2xl p-5 sm:p-7 border border-white/15 max-h-[90dvh] flex flex-col">
              <div className="flex items-center justify-between gap-3 mb-5">
                <div>
                  <span className="text-[10px] uppercase tracking-[0.2em] text-[#D4AF37] font-bold">
                    Diretoria
                  </span>
                  <h3 className="text-lg sm:text-xl font-bold font-serif-editorial text-white">
                    Alertas por Palestrante
                  </h3>
                </div>
                <button
                  onClick={() => setShowAdminModal(false)}
                  className="text-white/50 hover:text-white cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="mb-4">
                <label className="block text-xs text-white/60 mb-2">
                  1. Escolha ou digite o palestrante
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2.5">
                  {MENTORES_SUGERIDOS.map((mentor) => {
                    const isSelected =
                      !customMentor.trim() && selectedMentor === mentor;
                    return (
                      <button
                        key={mentor}
                        type="button"
                        onClick={() => {
                          setSelectedMentor(mentor);
                          setCustomMentor("");
                          setSelectedUserIds([]);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                          isSelected
                            ? "bg-[#D4AF37] text-black"
                            : "bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-white/80"
                        }`}
                      >
                        {mentor}
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  value={customMentor}
                  onChange={(e) => {
                    setCustomMentor(e.target.value);
                    setSelectedUserIds([]);
                  }}
                  placeholder="Ou digite outro nome de palestrante..."
                  className="w-full bg-black/80 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-white/35 focus:border-[#D4AF37]/70 focus:outline-none"
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-2 mb-3">
                <div className="relative flex-1">
                  <Search
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40"
                  />
                  <input
                    type="text"
                    value={searchStudent}
                    onChange={(e) => setSearchStudent(e.target.value)}
                    placeholder="Buscar aluno..."
                    className="w-full bg-black/80 border border-white/10 rounded-xl py-2 pl-9 pr-3 text-xs text-white placeholder:text-white/35 focus:border-[#D4AF37]/70 focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-1 overflow-x-auto">
                  {turmasDisponiveis.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTurmaFilter(t)}
                      className={`px-2.5 py-2 rounded-lg text-[11px] font-semibold cursor-pointer shrink-0 ${
                        turmaFilter === t
                          ? "bg-white/15 text-white border border-[#D4AF37]/50"
                          : "bg-white/[0.04] text-white/55 hover:text-white border border-white/10"
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="text-[11px] text-white/55 truncate">
                  2. Alunos para{" "}
                  <strong className="text-[#F2D17B]">{activeMentor}</strong>
                </span>
                {unassignedVisible.length > 0 && (
                  <button
                    type="button"
                    onClick={handleSelectAllUnassigned}
                    className="text-[11px] font-semibold text-[#D4AF37] hover:underline cursor-pointer shrink-0"
                  >
                    Selecionar todos ({unassignedVisible.length})
                  </button>
                )}
              </div>

              <div className="flex-1 overflow-y-auto space-y-2 pr-1 mb-4">
                {filteredStudents.length === 0 ? (
                  <p className="text-xs text-white/45 text-center py-8">
                    Nenhum aluno encontrado.
                  </p>
                ) : (
                  filteredStudents.map((student) => {
                    const existingMomento = student.momentos.find(
                      (m) =>
                        m.mentorName.toLowerCase() ===
                        activeMentor.toLowerCase()
                    );
                    const isChecked = selectedUserIds.includes(student.id);

                    return (
                      <div
                        key={student.id}
                        className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.08] flex items-center justify-between gap-3"
                      >
                        {existingMomento ? (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                handleToggleStatus(existingMomento)
                              }
                              className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                            >
                              {existingMomento.status === "CONCLUIDO" ? (
                                <CheckCircle2
                                  size={18}
                                  className="text-emerald-400 shrink-0"
                                />
                              ) : (
                                <BellRing
                                  size={17}
                                  className="text-[#D4AF37] shrink-0"
                                />
                              )}
                              <div className="min-w-0">
                                <p
                                  className={`text-sm font-semibold truncate ${
                                    existingMomento.status === "CONCLUIDO"
                                      ? "text-white/50 line-through"
                                      : "text-white"
                                  }`}
                                >
                                  {student.name}{" "}
                                  <span className="text-[11px] text-white/45 font-normal">
                                    ({student.turma})
                                  </span>
                                </p>
                                <p className="text-[10px] uppercase tracking-wider font-bold text-[#F2D17B]">
                                  {existingMomento.status === "CONCLUIDO"
                                    ? "Concluído — clique para reabrir"
                                    : "Alerta ativo — clique para concluir"}
                                </p>
                              </div>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDelete(existingMomento.id)}
                              title="Remover alerta"
                              className="p-2 rounded-lg text-white/40 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer shrink-0"
                            >
                              <Trash2 size={14} />
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => toggleSelectStudent(student.id)}
                            className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                          >
                            {isChecked ? (
                              <UserCheck
                                size={18}
                                className="text-[#D4AF37] shrink-0"
                              />
                            ) : (
                              <Circle
                                size={18}
                                className="text-white/30 shrink-0"
                              />
                            )}
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-white truncate">
                                {student.name}{" "}
                                <span className="text-[11px] text-white/45 font-normal">
                                  ({student.turma})
                                </span>
                              </p>
                              <p className="text-[11px] text-white/40 truncate">
                                {student.email}
                              </p>
                            </div>
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              <button
                type="button"
                disabled={saving || selectedUserIds.length === 0}
                onClick={handleAssignBulk}
                className="w-full py-3 rounded-xl bg-luxury-gold hover:bg-luxury-goldLight disabled:opacity-40 text-white font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-all"
              >
                {saving ? (
                  <>
                    <Loader2 size={14} className="animate-spin" /> Gerando
                    alertas...
                  </>
                ) : (
                  <>
                    <BellRing size={14} /> Gerar alerta para{" "}
                    {selectedUserIds.length}{" "}
                    {selectedUserIds.length === 1
                      ? "aluno selecionado"
                      : "alunos selecionados"}
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  if (studentMomentos.length === 0) return null;

  const total = studentMomentos.length;
  const completedItems = studentMomentos.filter(
    (m) => m.status === "CONCLUIDO"
  );
  const pendingItems = studentMomentos.filter((m) => m.status !== "CONCLUIDO");
  const completed = completedItems.length;
  const percent = Math.round((completed / total) * 100);
  const allDone = pendingItems.length === 0;

  const ringRadius = 18;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (percent / 100) * ringCircumference;

  return (
    <div
      className={`relative mb-7 sm:mb-10 rounded-2xl overflow-hidden border backdrop-blur-xl transition-all ${
        allDone
          ? "border-emerald-500/35 bg-gradient-to-br from-[#0B1611] via-[#0C0D10] to-[#090B0E] shadow-[0_20px_55px_-25px_rgba(16,185,129,0.3)]"
          : "border-[#D4AF37]/35 bg-gradient-to-br from-[#19140C] via-[#0E0D11] to-[#160A0D] shadow-[0_24px_60px_-24px_rgba(212,175,55,0.28)]"
      }`}
    >
      <div
        className={`absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent ${
          allDone ? "via-emerald-400/65" : "via-[#F2D17B]/75"
        } to-transparent`}
      />
      <div
        className={`pointer-events-none absolute -top-16 -left-16 w-48 h-48 rounded-full blur-[70px] ${
          allDone ? "bg-emerald-500/10" : "bg-[#D4AF37]/12"
        }`}
      />

      <div className="relative z-10 p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between sm:justify-start gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 border ${
                    allDone
                      ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                      : "bg-gradient-to-br from-[#D4AF37]/25 to-[#E50914]/15 border-[#D4AF37]/45 text-[#F2D17B] shadow-[0_0_24px_-6px_rgba(212,175,55,0.6)]"
                  }`}
                >
                  {allDone ? (
                    <Sparkles size={17} className="sm:w-[19px] sm:h-[19px]" />
                  ) : (
                    <BellRing
                      size={17}
                      className="animate-pulse sm:w-[19px] sm:h-[19px]"
                    />
                  )}
                </div>

                <span
                  className={`text-[10px] uppercase tracking-[0.18em] sm:tracking-[0.22em] font-bold truncate ${
                    allDone ? "text-emerald-400" : "text-[#D4AF37]"
                  }`}
                >
                  Momento Individual
                </span>
              </div>

              {!allDone && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E50914]/15 border border-[#E50914]/35 text-[9px] font-bold uppercase tracking-wider text-red-300 whitespace-nowrap shrink-0">
                  <Clock size={9} /> Pendente
                </span>
              )}
            </div>

            <h3 className="text-base sm:text-xl font-bold font-serif-editorial text-white mt-2.5 sm:mt-2 leading-snug">
              {allDone
                ? "Todos os seus momentos individuais foram concluídos"
                : pendingItems.length === 1
                  ? "Você tem 1 momento individual pendente"
                  : `Você tem ${pendingItems.length} momentos individuais pendentes`}
            </h3>
          </div>

          <div className="w-full sm:w-auto flex items-center justify-between sm:justify-start gap-3 px-3.5 py-2.5 sm:py-2 rounded-xl sm:rounded-2xl bg-black/45 border border-white/[0.08] shrink-0">
            <div className="flex items-center gap-3">
              <div className="relative w-11 h-11 flex items-center justify-center shrink-0">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 44 44">
                  <circle
                    cx="22"
                    cy="22"
                    r={ringRadius}
                    fill="none"
                    stroke="rgba(255,255,255,0.09)"
                    strokeWidth="3.5"
                  />
                  <circle
                    cx="22"
                    cy="22"
                    r={ringRadius}
                    fill="none"
                    stroke={allDone ? "#34D399" : "#D4AF37"}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    className="transition-all duration-700"
                  />
                </svg>
                <span className="absolute text-[10px] font-bold text-white">
                  {percent}%
                </span>
              </div>
              <div className="pr-1">
                <p className="text-xs font-bold text-white leading-tight">
                  {completed} de {total}
                </p>
                <p className="text-[10px] uppercase tracking-wider text-white/45 font-semibold mt-0.5">
                  Concluídos
                </p>
              </div>
            </div>

            <span className="sm:hidden text-[10px] uppercase tracking-wider text-white/40 font-semibold">
              Progresso
            </span>
          </div>
        </div>

        <div className="mt-3.5 sm:mt-4 grid grid-cols-1 sm:flex sm:flex-wrap gap-2 sm:gap-2.5">
          {pendingItems.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-2.5 p-2 sm:pl-1.5 sm:pr-3.5 sm:py-1.5 rounded-xl bg-black/55 border border-[#D4AF37]/35 shadow-[0_8px_20px_-10px_rgba(212,175,55,0.35)]"
            >
              <span className="w-8 h-8 sm:w-7 sm:h-7 rounded-lg bg-gradient-to-br from-[#D4AF37]/30 to-[#D4AF37]/10 border border-[#D4AF37]/40 flex items-center justify-center text-[10px] font-bold text-[#FFF6D6] shrink-0">
                {getInitials(item.mentorName)}
              </span>
              <div className="leading-tight min-w-0 flex-1">
                <p className="text-xs font-semibold text-white truncate">
                  {item.mentorName}
                </p>
                <p className="text-[9px] uppercase tracking-wider text-[#F2D17B] font-bold flex items-center gap-1 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#E50914] animate-pulse shrink-0" />
                  Pendente
                </p>
              </div>
            </div>
          ))}

          {completedItems.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-2 px-3 py-2 sm:py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30"
            >
              <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
              <span className="text-xs font-medium text-emerald-200/85 line-through truncate">
                {item.mentorName}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-3.5 sm:mt-4 pt-3 border-t border-white/[0.06]">
          <div className="w-full h-2 rounded-full bg-white/[0.07] border border-white/[0.05] overflow-hidden p-[1px]">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                allDone
                  ? "bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.6)]"
                  : "bg-gradient-to-r from-[#E50914] via-[#D4AF37] to-[#F2D17B] shadow-[0_0_12px_rgba(212,175,55,0.5)]"
              }`}
              style={{ width: `${Math.max(percent, 3)}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}