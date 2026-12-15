import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const [users, modules] = await Promise.all([
      prisma.user.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          progress: {
            where: { completed: true },
            select: { videoId: true, updatedAt: true },
          },
        },
      }),
      prisma.module.findMany({
        include: {
          videos: { select: { id: true } },
        },
      }),
    ]);

    const result = users.map((u: any) => {
      const userTurma = (u.turma || "").trim().toUpperCase();

      const availableVideoIds: string[] = modules
        .filter((m: any) => {
          const turmas = (m.turmasPermitidas || []).map((t: string) =>
            t.trim().toUpperCase()
          );
          return turmas.includes(userTurma) || turmas.includes("ALL");
        })
        .flatMap((m: any) => (m.videos || []).map((v: any) => v.id));

      const completedSet = new Set(
        (u.progress || []).map((p: any) => p.videoId)
      );
      const completedCount = availableVideoIds.filter((id) =>
        completedSet.has(id)
      ).length;
      const totalCount = availableVideoIds.length;
      const percent =
        totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

      return {
        id: u.id,
        name: u.name,
        email: u.email,
        turma: u.turma,
        role: u.role,
        status: u.status,
        createdAt: u.createdAt,
        completedCount,
        totalCount,
        percent,
      };
    });

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Erro ao buscar usuários:", error);
    return NextResponse.json(
      { error: `Erro ao buscar alunos: ${error?.message || String(error)}` },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const { name, email, password, turma, role, status } = await request.json();

    if (!name || !email || !password) {
      return NextResponse.json(
        { error: "Nome, e-mail e senha são obrigatórios." },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();

    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: cleanEmail,
        password: String(password).trim(),
        turma: turma || "T3",
        role: role || "STUDENT",
        status: status || "Ativo",
      },
    });

    return NextResponse.json(user, { status: 201 });
  } catch (error: any) {
    console.error("Erro ao cadastrar aluno:", error);

    if (error?.code === "P2002") {
      return NextResponse.json(
        { error: "Este e-mail já está cadastrado no sistema." },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: `Erro ao cadastrar aluno: ${error?.message || String(error)}` },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "ID do aluno não informado." },
        { status: 400 }
      );
    }

    await prisma.user.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Erro ao excluir aluno:", error);
    return NextResponse.json(
      { error: `Erro ao excluir aluno: ${error?.message || String(error)}` },
      { status: 500 }
    );
  }
}