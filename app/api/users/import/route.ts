import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type NormalizedStudent = {
  name: string;
  email: string;
  turma: string;
};

type NewStudentRecord = {
  name: string;
  email: string;
  password: string;
  turma: string;
  role: string;
  status: string;
};

function generateAutoPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `Mca@${code}`;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { students, defaultTurma } = body;

    if (!Array.isArray(students) || students.length === 0) {
      return NextResponse.json(
        { error: "Nenhum aluno válido encontrado na planilha." },
        { status: 400 }
      );
    }

    const fallbackTurma = (defaultTurma || "T3").trim().toUpperCase();

    const seen = new Set<string>();
    const normalized: NormalizedStudent[] = students
      .map((s: any) => ({
        name: String(s.name || "").trim(),
        email: String(s.email || "").trim().toLowerCase(),
        turma:
          String(s.turma || fallbackTurma)
            .trim()
            .toUpperCase() || fallbackTurma,
      }))
      .filter((s: NormalizedStudent) => {
        if (!s.name || !s.email || !s.email.includes("@")) return false;
        if (seen.has(s.email)) return false;
        seen.add(s.email);
        return true;
      });

    if (normalized.length === 0) {
      return NextResponse.json(
        { error: "Nenhuma linha com nome e e-mail válidos foi encontrada." },
        { status: 400 }
      );
    }

    const existingUsers = await prisma.user.findMany({
      where: {
        email: { in: normalized.map((s: NormalizedStudent) => s.email) },
      },
      select: { email: true },
    });

    const existingSet = new Set(
      existingUsers.map((u: { email: string }) => u.email.toLowerCase())
    );

    const toCreate: NewStudentRecord[] = normalized
      .filter((s: NormalizedStudent) => !existingSet.has(s.email))
      .map((s: NormalizedStudent) => ({
        name: s.name,
        email: s.email,
        password: generateAutoPassword(),
        turma: s.turma,
        role: "STUDENT",
        status: "Ativo",
      }));

    const skipped = normalized.filter((s: NormalizedStudent) =>
      existingSet.has(s.email)
    );

    if (toCreate.length > 0) {
      await prisma.user.createMany({
        data: toCreate,
        skipDuplicates: true,
      });
    }

    return NextResponse.json(
      {
        createdCount: toCreate.length,
        skippedCount: skipped.length,
        created: toCreate.map((u: NewStudentRecord) => ({
          name: u.name,
          email: u.email,
          turma: u.turma,
          password: u.password,
        })),
        skippedEmails: skipped.map((s: NormalizedStudent) => s.email),
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Erro ao importar alunos:", error);
    return NextResponse.json(
      { error: `Erro ao importar planilha: ${error?.message || String(error)}` },
      { status: 500 }
    );
  }
}