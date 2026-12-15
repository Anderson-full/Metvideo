import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");
    const videoId = searchParams.get("videoId");

    if (!userId || !videoId) {
      return NextResponse.json({ content: "" });
    }

    const note = await prisma.videoNote.findUnique({
      where: {
        userId_videoId: { userId, videoId },
      },
    });

    return NextResponse.json({ content: note?.content || "" });
  } catch (error: any) {
    console.error("Erro ao carregar anotação:", error);
    return NextResponse.json(
      { error: `Erro ao carregar anotação: ${error?.message || String(error)}` },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const { userId, videoId, content } = await request.json();

    if (!userId || !videoId) {
      return NextResponse.json(
        { error: "userId e videoId são obrigatórios." },
        { status: 400 }
      );
    }

    const note = await prisma.videoNote.upsert({
      where: {
        userId_videoId: { userId, videoId },
      },
      update: {
        content: String(content ?? ""),
      },
      create: {
        userId,
        videoId,
        content: String(content ?? ""),
      },
    });

    return NextResponse.json(note);
  } catch (error: any) {
    console.error("Erro ao salvar anotação:", error);
    return NextResponse.json(
      { error: `Erro ao salvar anotação: ${error?.message || String(error)}` },
      { status: 500 }
    );
  }
}