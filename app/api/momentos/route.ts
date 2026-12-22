import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");
    const role = searchParams.get("role");

    if (role === "ADMIN") {
      const students = await prisma.user.findMany({
        where: { role: { not: "ADMIN" } },
        select: {
          id: true,
          name: true,
          email: true,
          turma: true,
          momentos: {
            orderBy: { createdAt: "asc" },
          },
        },
        orderBy: { name: "asc" },
      });

      return NextResponse.json(students);
    }

    if (!userId || userId === "admin-master") {
      return NextResponse.json([]);
    }

    const momentos = await prisma.momentoIndividual.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json(momentos);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Erro ao carregar momentos individuais." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const mentorName = String(body.mentorName || "").trim();
    const rawUserIds: string[] = Array.isArray(body.userIds)
      ? body.userIds
      : body.userId
        ? [String(body.userId)]
        : [];

    const userIds = rawUserIds
      .map((id) => String(id).trim())
      .filter(Boolean);

    if (!mentorName || userIds.length === 0) {
      return NextResponse.json(
        { error: "Informe o palestrante e selecione pelo menos um aluno." },
        { status: 400 }
      );
    }

    const existing = await prisma.momentoIndividual.findMany({
      where: {
        mentorName,
        userId: { in: userIds },
      },
      select: { userId: true },
    });

    const existingSet = new Set(existing.map((e) => e.userId));
    const toCreate = userIds.filter((id) => !existingSet.has(id));

    if (toCreate.length > 0) {
      await prisma.momentoIndividual.createMany({
        data: toCreate.map((userId) => ({
          userId,
          mentorName,
          status: "PENDENTE",
        })),
      });
    }

    return NextResponse.json({ createdCount: toCreate.length }, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Erro ao cadastrar momentos individuais." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const id = String(body.id || "").trim();
    const status = body.status === "CONCLUIDO" ? "CONCLUIDO" : "PENDENTE";

    if (!id) {
      return NextResponse.json({ error: "ID não informado." }, { status: 400 });
    }

    const updated = await prisma.momentoIndividual.update({
      where: { id },
      data: { status },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Erro ao atualizar status." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID não informado." }, { status: 400 });
    }

    await prisma.momentoIndividual.delete({
      where: { id },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Erro ao remover momento individual." },
      { status: 500 }
    );
  }
}