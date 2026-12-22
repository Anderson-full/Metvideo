import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const userId = String(body.userId || "").trim();
    const currentPassword = String(body.currentPassword || "").trim();
    const newPassword = String(body.newPassword || "").trim();

    if (!userId || userId === "admin-master") {
      return NextResponse.json(
        { error: "Utilizador inválido para alteração de palavra-passe." },
        { status: 400 }
      );
    }

    if (!currentPassword || newPassword.length < 4) {
      return NextResponse.json(
        { error: "A nova palavra-passe deve ter pelo menos 4 caracteres." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Utilizador não encontrado." },
        { status: 404 }
      );
    }

    const savedPassword = user.password || "mentoria2026";
    if (savedPassword !== currentPassword) {
      return NextResponse.json(
        { error: "A palavra-passe atual está incorreta." },
        { status: 401 }
      );
    }

    await prisma.user.update({
      where: { id: userId },
      data: { password: newPassword },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Erro interno ao alterar a palavra-passe." },
      { status: 500 }
    );
  }
}