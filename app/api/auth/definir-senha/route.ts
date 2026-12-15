import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const { userId, currentPassword, newPassword } = await request.json();

    if (!userId || !currentPassword || !newPassword) {
      return NextResponse.json(
        { error: "Preencha a senha atual e a nova senha." },
        { status: 400 }
      );
    }

    if (String(newPassword).trim().length < 4) {
      return NextResponse.json(
        { error: "A nova senha deve ter pelo menos 4 caracteres." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Usuário não encontrado." },
        { status: 404 }
      );
    }

    if (user.password !== String(currentPassword).trim()) {
      return NextResponse.json(
        { error: "A senha atual está incorreta." },
        { status: 401 }
      );
    }

    await prisma.user.update({
      where: { id: userId },
      data: { password: String(newPassword).trim() },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Erro ao alterar senha:", error);
    return NextResponse.json(
      { error: `Erro ao alterar senha: ${error?.message || String(error)}` },
      { status: 500 }
    );
  }
}