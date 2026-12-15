"use client";

import { useState, useEffect, type FormEvent, type ChangeEvent } from "react";
import * as XLSX from "xlsx";
import {
  Search,
  Plus,
  Mail,
  X,
  Copy,
  CheckCircle2,
  Tag,
  Loader2,
  Users,
  TrendingUp,
  Award,
  Lock,
  Eye,
  EyeOff,
  Trash2,
  Upload,
  FileSpreadsheet,
  Download,
  ArrowUpDown,
} from "lucide-react";

type StudentRow = {
  id: string;
  name: string;
  email: string;
  turma: string;
  role?: string;
  status: string;
  completedCount?: number;
  totalCount?: number;
  percent?: number;
};

type ImportedCredential = {
  name: string;
  email: string;
  turma: string;
  password: string;
};

type ParsedImportRow = {
  name: string;
  email: string;
  turma?: string;
};

export default function AdminDashboard() {
  const [users, setUsers] = useState<StudentRow[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [turmas, setTurmas] = useState<string[]>(["T1", "T2", "T3", "T4"]);
  const [novaTurmaInput, setNovaTurmaInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [turmaFilter, setTurmaFilter] = useState("TODAS");
  const [sortByProgress, setSortByProgress] = useState<"none" | "desc" | "asc">("none");

  // Modal de cadastro individual
  const [showModal, setShowModal] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [newUser, setNewUser] = useState({
    name: "",
    email: "",
    password: "mentoria2026",
    turma: "T3",
  });
  const [createdInfo, setCreatedInfo] = useState<{
    name: string;
    email: string;
    password: string;
    turma: string;
    loginUrl: string;
  } | null>(null);

  // Modal de importação de planilha
  const [showImportModal, setShowImportModal] = useState(false);
  const [importDefaultTurma, setImportDefaultTurma] = useState("T3");
  const [importDefaultPassword, setImportDefaultPassword] = useState("mentoria2026");
  const [parsedRows, setParsedRows] = useState<ParsedImportRow[]>([]);
  const [importFileName, setImportFileName] = useState("");
  const [isImporting, setIsImporting] = useState(false);
  const [importResult, setImportResult] = useState<{
    createdCount: number;
    skippedCount: number;
    defaultPassword: string;
    created: ImportedCredential[];
  } | null>(null);

  const fetchUsers = async () => {
    setLoadError("");
    try {
      const res = await fetch("/api/users", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        const students: StudentRow[] = (Array.isArray(data) ? data : []).filter(
          (u: StudentRow) => u.role !== "ADMIN"
        );
        setUsers(students);
      } else {
        const errData = await res.json().catch(() => ({}));
        setLoadError(errData.error || "Não foi possível carregar os alunos.");
      }
    } catch (err) {
      console.error("Erro ao carregar alunos:", err);
      setLoadError("Erro de conexão ao carregar alunos.");
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    fetchUsers();
    const savedTurmas = localStorage.getItem("argo_turmas");
    if (savedTurmas) setTurmas(JSON.parse(savedTurmas));
  }, []);

  const handleAddTurma = (e: FormEvent) => {
    e.preventDefault();
    const code = novaTurmaInput.trim().toUpperCase();
    if (!code || turmas.includes(code)) return;
    const updated = [...turmas, code];
    setTurmas(updated);
    localStorage.setItem("argo_turmas", JSON.stringify(updated));
    setNovaTurmaInput("");
  };

  const handleAddUser = async (e: FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const userRes = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newUser.name,
          email: newUser.email,
          password: newUser.password,
          turma: newUser.turma,
          status: "Ativo",
        }),
      });

      if (!userRes.ok) {
        const errData = await userRes.json().catch(() => ({}));
        alert(`Erro ao cadastrar aluno: ${errData.error || "Erro desconhecido"}`);
        setIsSaving(false);
        return;
      }

      await fetchUsers();

      setShowModal(false);
      setCreatedInfo({
        name: newUser.name,
        email: newUser.email.trim().toLowerCase(),
        password: newUser.password,
        turma: newUser.turma,
        loginUrl: `${window.location.origin}/login`,
      });
      setNewUser({ name: "", email: "", password: "mentoria2026", turma: "T3" });
      setShowPassword(false);
    } catch {
      alert("Falha de conexão com o servidor.");
    } finally {
      setIsSaving(false);
    }
  };

  const normalizeKey = (key: string) =>
    key
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();

  const handleFileSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportFileName(file.name);
    setParsedRows([]);

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const rawJson = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, {
        defval: "",
      });

      const mapped: ParsedImportRow[] = rawJson
        .map((row) => {
          const normalizedRow: Record<string, string> = {};
          for (const [k, v] of Object.entries(row)) {
            normalizedRow[normalizeKey(k)] = String(v ?? "").trim();
          }

          const name =
            normalizedRow["nome"] ||
            normalizedRow["nome completo"] ||
            normalizedRow["aluno"] ||
            normalizedRow["cliente"] ||
            normalizedRow["name"] ||
            "";

          const email =
            normalizedRow["email"] ||
            normalizedRow["e-mail"] ||
            normalizedRow["mail"] ||
            "";

          const turma =
            normalizedRow["turma"] ||
            normalizedRow["classe"] ||
            normalizedRow["grupo"] ||
            "";

          return { name, email, turma };
        })
        .filter((r) => Boolean(r.name && r.email && r.email.includes("@")));

      if (mapped.length === 0) {
        alert(
          'Não encontramos linhas válidas. Garanta que a planilha tenha colunas chamadas "Nome" e "Email" (opcional: "Turma").'
        );
        return;
      }

      setParsedRows(mapped);
    } catch (err) {
      console.error("Erro ao ler planilha:", err);
      alert("Não foi possível ler o arquivo. Envie um arquivo .xlsx, .xls ou .csv.");
    }
  };

  const handleConfirmImport = async () => {
    if (parsedRows.length === 0) return;
    setIsImporting(true);

    try {
      const res = await fetch("/api/users/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          students: parsedRows,
          defaultTurma: importDefaultTurma,
          defaultPassword: importDefaultPassword.trim() || "mentoria2026",
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Erro ao importar alunos.");
        return;
      }

      await fetchUsers();
      setImportResult({
        createdCount: data.createdCount,
        skippedCount: data.skippedCount,
        defaultPassword: data.defaultPassword || "mentoria2026",
        created: data.created || [],
      });
      setShowImportModal(false);
      setParsedRows([]);
      setImportFileName("");
    } catch {
      alert("Erro de conexão ao importar planilha.");
    } finally {
      setIsImporting(false);
    }
  };

  const downloadCsvFile = (
    filename: string,
    headers: string[],
    rows: string[][]
  ) => {
    const escapeCell = (value: string) =>
      `"${String(value ?? "").replace(/"/g, '""')}"`;

    const csvContent =
      "\uFEFF" +
      [headers, ...rows]
        .map((row) => row.map(escapeCell).join(";"))
        .join("\r\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const downloadCredentialsCsv = () => {
    if (!importResult || importResult.created.length === 0) return;
    const loginUrl = `${window.location.origin}/login`;
    downloadCsvFile(
      "acessos-alunos-mentoria.csv",
      ["Nome", "Email", "Turma", "Senha Padrao", "Link de Acesso"],
      importResult.created.map((u) => [
        u.name,
        u.email,
        u.turma,
        u.password,
        loginUrl,
      ])
    );
  };

  const downloadTemplateCsv = () => {
    downloadCsvFile(
      "modelo-importacao-alunos.csv",
      ["Nome", "Email", "Turma"],
      [
        ["Maria Silva", "maria@email.com", "T3"],
        ["Joao Santos", "joao@email.com", "T3"],
      ]
    );
  };

  const downloadProgressReportCsv = () => {
    if (displayedUsers.length === 0) return;
    const suffix = turmaFilter === "TODAS" ? "todas-turmas" : turmaFilter.toLowerCase();
    downloadCsvFile(
      `relatorio-progresso-${suffix}.csv`,
      ["Nome", "Email", "Turma", "Status", "Aulas Concluidas", "Total de Aulas", "Progresso (%)"],
      displayedUsers.map((u) => [
        u.name,
        u.email,
        u.turma,
        u.status,
        String(u.completedCount || 0),
        String(u.totalCount || 0),
        `${u.percent || 0}%`,
      ])
    );
  };

  const copyBulkAccessMessage = () => {
    if (!importResult) return;
    const loginUrl = `${window.location.origin}/login`;
    const msg = `Seu acesso à plataforma da Mentoria Comunique com Autoridade está liberado!\n\nLink: ${loginUrl}\nE-mail: o seu e-mail cadastrado na mentoria\nSenha padrão: ${importResult.defaultPassword}\n\nAssim que entrar, você pode alterar sua senha dentro da plataforma.`;
    navigator.clipboard.writeText(msg);
    alert("Mensagem de acesso copiada!");
  };

  const handleDeleteUser = async (id: string, name: string) => {
    if (!confirm(`Tem certeza que deseja excluir o acesso de "${name}"?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/users?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setUsers((prev) => prev.filter((u) => u.id !== id));
      } else {
        alert("Erro ao excluir aluno.");
      }
    } catch {
      alert("Erro de conexão ao excluir aluno.");
    }
  };

  const copyCredentials = () => {
    if (!createdInfo) return;
    const text = `Acesso à Mentoria Comunique com Autoridade:\nLink: ${createdInfo.loginUrl}\nE-mail: ${createdInfo.email}\nSenha: ${createdInfo.password}`;
    navigator.clipboard.writeText(text);
    alert("Dados de acesso copiados!");
  };

  const toggleProgressSort = () => {
    setSortByProgress((prev) =>
      prev === "none" ? "desc" : prev === "desc" ? "asc" : "none"
    );
  };

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.turma?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesTurma = turmaFilter === "TODAS" || u.turma === turmaFilter;
    return matchesSearch && matchesTurma;
  });

  const displayedUsers =
    sortByProgress === "none"
      ? filteredUsers
      : [...filteredUsers].sort((a, b) => {
          const diff = (a.percent || 0) - (b.percent || 0);
          return sortByProgress === "desc" ? -diff : diff;
        });

  const avgPercent =
    filteredUsers.length > 0
      ? Math.round(
          filteredUsers.reduce((acc, u) => acc + (u.percent || 0), 0) /
            filteredUsers.length
        )
      : 0;

  const completed100 = filteredUsers.filter(
    (u) => u.percent === 100 && (u.totalCount || 0) > 0
  ).length;

  return (
    <div className="p-6 sm:p-12 pt-10 sm:pt-14 max-w-6xl mx-auto pb-28">
      {/* Cabeçalho */}
      <div className="flex flex-wrap justify-between items-end gap-5 mb-9">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.04] border border-[#D4AF37]/30 mb-3">
            <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37]" />
            <span className="text-[10px] uppercase tracking-[0.22em] text-[#F2D17B] font-bold">
              Administração • Comunique com Autoridade
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-white font-serif-editorial">
            Gestão de Alunos & Progresso
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={downloadProgressReportCsv}
            disabled={displayedUsers.length === 0}
            className="flex items-center gap-2 px-4 py-3 bg-white/[0.04] hover:bg-white/[0.09] disabled:opacity-40 border border-white/10 text-white/85 hover:text-white font-semibold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer"
          >
            <Download size={15} className="text-white/70" /> Exportar CSV
          </button>

          <button
            onClick={() => setShowImportModal(true)}
            className="flex items-center gap-2 px-4 py-3 bg-white/[0.05] hover:bg-white/[0.11] border border-[#D4AF37]/30 text-white font-semibold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer"
          >
            <Upload size={15} className="text-[#D4AF37]" /> Importar Planilha
          </button>

          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 px-5 py-3 bg-luxury-gold hover:bg-luxury-goldLight text-white font-semibold text-xs uppercase tracking-wider rounded-xl transition-all shadow-[0_12px_30px_-10px_rgba(229,9,20,0.75)] cursor-pointer"
          >
            <Plus size={16} /> Novo Acesso
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="surface-card rounded-2xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-white/[0.05] border border-white/10 flex items-center justify-center text-white/90 shrink-0">
            <Users size={20} />
          </div>
          <div>
            <p className="text-2xl font-bold text-white tracking-tight">
              {filteredUsers.length}
            </p>
            <p className="text-xs text-luxury-muted">Alunos listados</p>
          </div>
        </div>

        <div className="surface-card rounded-2xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#D4AF37]/12 border border-[#D4AF37]/30 flex items-center justify-center text-[#F2D17B] shrink-0">
            <TrendingUp size={20} />
          </div>
          <div>
            <p className="text-2xl font-bold text-white tracking-tight">
              {avgPercent}%
            </p>
            <p className="text-xs text-luxury-muted">Média de conclusão</p>
          </div>
        </div>

        <div className="surface-card rounded-2xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/12 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
            <Award size={20} />
          </div>
          <div>
            <p className="text-2xl font-bold text-white tracking-tight">
              {completed100}
            </p>
            <p className="text-xs text-luxury-muted">Concluíram 100%</p>
          </div>
        </div>
      </div>

      {/* Filtros de Turmas */}
      <div className="surface-card rounded-2xl p-5 mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-semibold uppercase tracking-wider text-luxury-muted flex items-center gap-1.5 mr-1">
            <Tag size={14} className="text-[#D4AF37]" /> Turmas:
          </span>
          <button
            onClick={() => setTurmaFilter("TODAS")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              turmaFilter === "TODAS" ? "filter-pill-active" : "filter-pill"
            }`}
          >
            TODAS
          </button>
          {turmas.map((t) => (
            <button
              key={t}
              onClick={() => setTurmaFilter(t)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                turmaFilter === t ? "filter-pill-active" : "filter-pill"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <form onSubmit={handleAddTurma} className="flex items-center gap-2 w-full sm:w-auto">
          <input
            type="text"
            value={novaTurmaInput}
            onChange={(e) => setNovaTurmaInput(e.target.value)}
            placeholder="Nova turma (ex: T5)"
            className="bg-black/70 border border-white/10 rounded-lg px-3.5 py-2 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-[#D4AF37]/60"
          />
          <button
            type="submit"
            className="px-3.5 py-2 rounded-lg bg-white/[0.08] hover:bg-[#D4AF37]/20 hover:border-[#D4AF37]/40 border border-white/10 text-white text-xs font-semibold transition-all cursor-pointer shrink-0"
          >
            + Criar Turma
          </button>
        </form>
      </div>

      {/* Banner de resultado da importação em massa */}
      {importResult && (
        <div className="mb-8 p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/35 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-emerald-400 font-semibold text-sm mb-1">
              <CheckCircle2 size={18} /> Importação concluída: {importResult.createdCount}{" "}
              {importResult.createdCount === 1 ? "aluno criado" : "alunos criados"}
              {importResult.skippedCount > 0 &&
                ` (${importResult.skippedCount} já existiam)`}
            </div>
            <p className="text-xs text-white/70">
              Senha padrão definida:{" "}
              <strong className="text-white">{importResult.defaultPassword}</strong>. Os alunos podem trocar a senha após entrar na plataforma.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={copyBulkAccessMessage}
              className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Copy size={13} /> Copiar Mensagem
            </button>
            {importResult.created.length > 0 && (
              <button
                onClick={downloadCredentialsCsv}
                className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Download size={14} /> Baixar Lista (.csv)
              </button>
            )}
            <button
              onClick={() => setImportResult(null)}
              className="p-2 rounded-lg bg-black/70 border border-white/15 text-white/60 hover:text-white cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Banner de cadastro individual */}
      {createdInfo && (
        <div className="mb-8 p-6 rounded-2xl bg-[#D4AF37]/10 border border-[#D4AF37]/35 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-[#F2D17B] font-semibold text-sm mb-1">
              <CheckCircle2 size={18} /> Acesso criado para {createdInfo.name} ({createdInfo.turma})
            </div>
            <p className="text-xs text-white/70">
              E-mail: <strong className="text-white">{createdInfo.email}</strong> • Senha:{" "}
              <strong className="text-white">{createdInfo.password}</strong>
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={copyCredentials}
              className="px-4 py-2 rounded-lg bg-[#D4AF37] hover:bg-[#e5c158] text-black text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Copy size={13} /> Copiar Dados de Acesso
            </button>
            <button
              onClick={() => setCreatedInfo(null)}
              className="p-2 rounded-lg bg-black/70 border border-white/15 text-white/60 hover:text-white cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {loadError && (
        <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300">
          {loadError}
        </div>
      )}

      {/* Tabela de Alunos */}
      <div className="surface-card rounded-2xl p-6 sm:p-8">
        <div className="relative mb-6">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40 w-4 h-4" />
          <input
            type="text"
            placeholder="Buscar aluno por nome, e-mail ou turma..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-black/60 border border-white/10 rounded-xl py-3 pl-11 pr-4 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#D4AF37]/60 transition-colors"
          />
        </div>

        <div className="overflow-x-auto">
          {loadingUsers ? (
            <div className="space-y-3 py-2">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-16 rounded-xl bg-white/[0.03] border border-white/[0.05] animate-pulse"
                />
              ))}
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-white/45 text-[11px] uppercase tracking-[0.14em]">
                  <th className="pb-4 pr-4 font-semibold">Aluno</th>
                  <th className="pb-4 pr-4 font-semibold">Turma</th>
                  <th className="pb-4 pr-4 font-semibold">Status do Acesso</th>
                  <th className="pb-4 pr-4 w-60 font-semibold">
                    <button
                      type="button"
                      onClick={toggleProgressSort}
                      className="inline-flex items-center gap-1.5 hover:text-[#F2D17B] transition-colors cursor-pointer uppercase tracking-[0.14em]"
                    >
                      Progresso nas Aulas
                      <ArrowUpDown size={12} className="text-[#D4AF37]" />
                    </button>
                  </th>
                  <th className="pb-4 text-right font-semibold">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-sm">
                {displayedUsers.map((u) => {
                  const percent = u.percent || 0;
                  const completedCount = u.completedCount || 0;
                  const totalCount = u.totalCount || 0;
                  const isActive = u.status === "Ativo";

                  return (
                    <tr
                      key={u.id}
                      className="group hover:bg-white/[0.025] transition-colors"
                    >
                      <td className="py-4 pr-4">
                        <div className="flex items-center gap-3.5">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#D4AF37]/20 to-white/[0.04] border border-[#D4AF37]/30 flex items-center justify-center text-[#F2D17B] font-bold text-xs shrink-0">
                            {u.name?.substring(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-white truncate">
                              {u.name}
                            </p>
                            <p className="text-xs text-white/50 flex items-center gap-1.5 mt-0.5 truncate">
                              <Mail size={12} className="text-white/35 shrink-0" />{" "}
                              {u.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 pr-4">
                        <span className="inline-flex items-center text-[11px] font-bold text-[#F2D17B] px-2.5 py-1 bg-[#D4AF37]/10 border border-[#D4AF37]/25 rounded-md">
                          {u.turma}
                        </span>
                      </td>
                      <td className="py-4 pr-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
                            isActive
                              ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-400"
                              : "bg-amber-500/10 border-amber-500/25 text-amber-400"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isActive
                                ? "bg-emerald-400 animate-pulse"
                                : "bg-amber-400"
                            }`}
                          />
                          {u.status}
                        </span>
                      </td>
                      <td className="py-4 pr-4">
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="text-white/55">
                            {completedCount}/{totalCount}{" "}
                            {totalCount === 1 ? "aula" : "aulas"}
                          </span>
                          <span className="font-bold text-white">{percent}%</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-white/[0.08] overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              percent === 100 && totalCount > 0
                                ? "bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.6)]"
                                : "bg-gradient-to-r from-[#E50914] to-[#D4AF37] shadow-[0_0_10px_rgba(212,175,55,0.45)]"
                            }`}
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-4 text-right">
                        <button
                          onClick={() => handleDeleteUser(u.id, u.name)}
                          title="Excluir aluno"
                          className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white/[0.04] hover:bg-red-600/85 border border-white/10 hover:border-red-500/50 text-white/55 hover:text-white transition-all cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {displayedUsers.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-white/45 text-xs">
                      Nenhum aluno encontrado para os filtros aplicados.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Modal de Importação de Planilha */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-lg surface-card rounded-2xl p-8 border border-white/15">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-semibold text-white font-serif-editorial flex items-center gap-2">
                <FileSpreadsheet size={20} className="text-[#D4AF37]" /> Importar Planilha de Alunos
              </h3>
              <button
                onClick={() => {
                  setShowImportModal(false);
                  setParsedRows([]);
                  setImportFileName("");
                }}
                disabled={isImporting}
                className="text-white/50 hover:text-white cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <p className="text-xs text-white/60 mb-5 leading-relaxed">
              Envie um arquivo <strong>.xlsx, .xls ou .csv</strong> com as colunas{" "}
              <strong className="text-white">Nome</strong> e{" "}
              <strong className="text-white">Email</strong> (a coluna{" "}
              <strong className="text-white">Turma</strong> é opcional). Todos receberão a senha padrão abaixo e poderão trocá-la depois.
            </p>

            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-white/60 mb-1">
                    Turma padrão
                  </label>
                  <select
                    value={importDefaultTurma}
                    onChange={(e) => setImportDefaultTurma(e.target.value)}
                    className="w-full bg-black/80 border border-white/10 rounded-lg p-2.5 text-sm text-white focus:border-[#D4AF37]/70 focus:outline-none"
                  >
                    {turmas.map((t) => (
                      <option key={t} value={t}>
                        Turma {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-white/60 mb-1">
                    Senha padrão dos alunos
                  </label>
                  <input
                    type="text"
                    value={importDefaultPassword}
                    onChange={(e) => setImportDefaultPassword(e.target.value)}
                    placeholder="mentoria2026"
                    className="w-full bg-black/80 border border-white/10 rounded-lg p-2.5 text-sm text-white focus:border-[#D4AF37]/70 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={downloadTemplateCsv}
                  className="px-3.5 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
                >
                  <Download size={14} /> Baixar Modelo (.csv)
                </button>
              </div>

              <label className="block border-2 border-dashed border-white/15 hover:border-[#D4AF37]/60 rounded-xl p-6 text-center cursor-pointer transition-colors bg-black/40">
                <Upload size={24} className="mx-auto text-[#D4AF37] mb-2" />
                <p className="text-sm font-medium text-white">
                  {importFileName || "Clique para selecionar a planilha"}
                </p>
                <p className="text-xs text-white/45 mt-1">
                  Formatos aceitos: .xlsx, .xls, .csv
                </p>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </label>

              {parsedRows.length > 0 && (
                <div className="rounded-xl bg-white/[0.03] border border-white/10 p-4">
                  <p className="text-xs font-semibold text-emerald-400 mb-2">
                    {parsedRows.length}{" "}
                    {parsedRows.length === 1
                      ? "aluno pronto para importar"
                      : "alunos prontos para importar"}
                  </p>
                  <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                    {parsedRows.slice(0, 8).map((row, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between text-xs text-white/75 border-b border-white/5 pb-1"
                      >
                        <span className="truncate mr-2 font-medium text-white">
                          {row.name}
                        </span>
                        <span className="text-white/50 truncate">{row.email}</span>
                      </div>
                    ))}
                    {parsedRows.length > 8 && (
                      <p className="text-[11px] text-white/45 pt-1">
                        + {parsedRows.length - 8} alunos adicionais...
                      </p>
                    )}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleConfirmImport}
                disabled={isImporting || parsedRows.length === 0}
                className="w-full mt-2 py-3.5 rounded-xl bg-luxury-gold hover:bg-luxury-goldLight disabled:opacity-40 text-white font-semibold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[0_12px_28px_-10px_rgba(229,9,20,0.7)]"
              >
                {isImporting ? (
                  <>
                    <Loader2 size={15} className="animate-spin" /> Criando Acessos...
                  </>
                ) : (
                  <>
                    <Upload size={15} /> Importar com Senha Padrão
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Cadastro Individual */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md surface-card rounded-2xl p-8 border border-white/15">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-semibold text-white font-serif-editorial">
                Criar Acesso de Aluno
              </h3>
              <button
                onClick={() => setShowModal(false)}
                disabled={isSaving}
                className="text-white/50 hover:text-white cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <p className="text-xs text-white/60 mb-6 leading-relaxed">
              Defina o e-mail e a senha do aluno. O acesso já ficará ativo imediatamente para login.
            </p>

            <form onSubmit={handleAddUser} className="space-y-4">
              <div>
                <label className="block text-xs text-white/60 mb-1">Nome do Aluno</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Rodrigo Santos"
                  value={newUser.name}
                  onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                  className="w-full bg-black/80 border border-white/10 rounded-lg p-3 text-sm text-white focus:border-[#D4AF37]/70 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs text-white/60 mb-1">E-mail de Acesso</label>
                <input
                  type="email"
                  required
                  placeholder="aluno@email.com"
                  value={newUser.email}
                  onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                  className="w-full bg-black/80 border border-white/10 rounded-lg p-3 text-sm text-white focus:border-[#D4AF37]/70 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs text-white/60 mb-1">Senha de Acesso</label>
                <div className="relative">
                  <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/35" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={4}
                    placeholder="mentoria2026"
                    value={newUser.password}
                    onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                    className="w-full bg-black/80 border border-white/10 rounded-lg py-3 pl-10 pr-10 text-sm text-white focus:border-[#D4AF37]/70 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs text-white/60 mb-1">Turma Liberada</label>
                <select
                  value={newUser.turma}
                  onChange={(e) => setNewUser({ ...newUser, turma: e.target.value })}
                  className="w-full bg-black/80 border border-white/10 rounded-lg p-3 text-sm text-white focus:border-[#D4AF37]/70 focus:outline-none"
                >
                  {turmas.map((t) => (
                    <option key={t} value={t}>
                      Turma {t} (Verá apenas aulas da {t})
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                disabled={isSaving}
                className="w-full mt-2 py-3.5 rounded-xl bg-luxury-gold hover:bg-luxury-goldLight disabled:opacity-50 text-white font-semibold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[0_12px_28px_-10px_rgba(229,9,20,0.7)]"
              >
                {isSaving ? (
                  <>
                    <Loader2 size={15} className="animate-spin" /> Criando Acesso...
                  </>
                ) : (
                  <>
                    <Plus size={15} /> Criar Acesso
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}