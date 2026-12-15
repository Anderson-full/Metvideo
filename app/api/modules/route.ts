import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const turma = searchParams.get("turma");
    const role = searchParams.get("role");

    const allModules = await prisma.module.findMany({
      include: {
        videos: {
          orderBy: { number: "asc" },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    if (role === "ADMIN" || !turma) {
      return NextResponse.json(allModules);
    }

    const filtered = allModules.filter(
      (m: any) =>
        m.turmasPermitidas.includes(turma) ||
        m.turmasPermitidas.includes("ALL")
    );

    return NextResponse.json(filtered);
  } catch (error: any) {
    console.error("Erro ao buscar módulos:", error);
    return NextResponse.json(
      { error: `Erro ao buscar módulos: ${error?.message || String(error)}` },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { tag, title, subtitle, turmasPermitidas, turma, coverUrl } = body;

    if (!title) {
      return NextResponse.json(
        { error: "O título do módulo é obrigatório." },
        { status: 400 }
      );
    }

    const turmas = Array.isArray(turmasPermitidas)
      ? turmasPermitidas
      : [turma || "ALL"];

    const newModule = await prisma.module.create({
      data: {
        tag: tag || (turma ? `Turma ${turma}` : "Módulo"),
        title: title.trim(),
        subtitle: subtitle || "",
        turmasPermitidas: turmas,
        coverUrl: coverUrl || null,
      },
      include: { videos: true },
    });

    return NextResponse.json(newModule, { status: 201 });
  } catch (error: any) {
    console.error("Erro ao criar módulo:", error);
    return NextResponse.json(
      { error: `Erro ao criar módulo: ${error?.message || String(error)}` },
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
        { error: "ID do módulo é obrigatório." },
        { status: 400 }
      );
    }

    await prisma.module.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Erro ao apagar módulo:", error);
    return NextResponse.json(
      { error: `Erro ao apagar módulo: ${error?.message || String(error)}` },
      { status: 500 }
    );
  }
}