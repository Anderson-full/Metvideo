import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const turma = searchParams.get("turma") || "T3";
    const role = searchParams.get("role") || "STUDENT";

    const events = await prisma.calendarEvent.findMany({
      where:
        role === "ADMIN"
          ? undefined
          : {
              OR: [{ turma: "TODAS" }, { turma }],
            },
      include: {
        rsvps: {
          orderBy: { createdAt: "desc" },
        },
      },
      orderBy: [{ date: "asc" }, { time: "asc" }],
    });

    return NextResponse.json(events);
  } catch (error: unknown) {
    console.error("Erro ao listar eventos:", error);
    return NextResponse.json(
      { error: "Não foi possível carregar a agenda." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const title = String(body.title || "").trim();
    const mentor = String(body.mentor || "Mentoria Comunique").trim();
    const date = String(body.date || "").trim();
    const time = String(body.time || "19:30").trim();
    const turma = String(body.turma || "TODAS").trim();
    const description = String(body.description || "").trim();

    if (!title || !date) {
      return NextResponse.json(
        { error: "Informe o tema e a data do encontro." },
        { status: 400 }
      );
    }

    const [y, m, d] = date.split("-").map(Number);
    const weekdays = [
      "Domingo",
      "Segunda",
      "Terça",
      "Quarta",
      "Quinta",
      "Sexta",
      "Sábado",
    ];
    const dayOfWeek =
      y && m && d ? weekdays[new Date(y, m - 1, d).getDay()] || "" : "";

    const created = await prisma.calendarEvent.create({
      data: {
        title,
        mentor,
        date,
        dayOfWeek,
        time,
        turma,
        category: "Ao Vivo",
        description,
        status: "Confirmado",
        meetingUrl: "",
      },
      include: {
        rsvps: true,
      },
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Erro ao criar evento:", error);
    return NextResponse.json(
      { error: `Erro ao criar encontro: ${message}` },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const eventId = String(body.eventId || "").trim();
    const userId = String(body.userId || "").trim();
    const name = String(body.name || "Aluno").trim();
    const email = String(body.email || "").trim();
    const turma = String(body.turma || "T3").trim();

    if (!eventId || !userId) {
      return NextResponse.json(
        { error: "Dados insuficientes para confirmar presença." },
        { status: 400 }
      );
    }

    const existing = await prisma.eventRsvp.findUnique({
      where: {
        eventId_userId: { eventId, userId },
      },
    });

    if (existing) {
      await prisma.eventRsvp.delete({
        where: { id: existing.id },
      });
    } else {
      await prisma.eventRsvp.create({
        data: {
          eventId,
          userId,
          name,
          email,
          turma,
        },
      });
    }

    const updatedEvent = await prisma.calendarEvent.findUnique({
      where: { id: eventId },
      include: {
        rsvps: {
          orderBy: { createdAt: "desc" },
        },
      },
    });

    return NextResponse.json(updatedEvent);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Erro ao atualizar confirmação:", error);
    return NextResponse.json(
      { error: `Erro ao confirmar presença: ${message}` },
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
        { error: "ID do encontro não informado." },
        { status: 400 }
      );
    }

    await prisma.calendarEvent.delete({
      where: { id },
    });

    return NextResponse.json({ ok: true });
  } catch (error: unknown) {
    console.error("Erro ao excluir evento:", error);
    return NextResponse.json(
      { error: "Não foi possível excluir o encontro." },
      { status: 500 }
    );
  }
}