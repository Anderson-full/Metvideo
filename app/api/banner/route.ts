import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const banner = await prisma.banner.findUnique({
      where: { id: "principal" },
    });

    return NextResponse.json(banner || null);
  } catch (error: unknown) {
    console.error("Erro ao buscar banner:", error);
    return NextResponse.json(
      { error: "Não foi possível carregar o banner." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const titulo = String(body.titulo || "").trim();
    const descricao = String(body.descricao || "").trim();
    const imagemUrl = String(body.imagemUrl || "").trim();
    const videoUrl = String(body.videoUrl || "").trim();

    if (!titulo) {
      return NextResponse.json(
        { error: "Informe pelo menos o título do banner." },
        { status: 400 }
      );
    }

    const banner = await prisma.banner.upsert({
      where: { id: "principal" },
      update: {
        titulo,
        descricao,
        imagemUrl,
        videoUrl,
      },
      create: {
        id: "principal",
        titulo,
        descricao,
        imagemUrl,
        videoUrl,
      },
    });

    return NextResponse.json(banner);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("Erro ao salvar banner:", error);
    return NextResponse.json(
      { error: `Erro ao salvar banner: ${message}` },
      { status: 500 }
    );
  }
}