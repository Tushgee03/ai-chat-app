import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export const DELETE = async (req: NextRequest, { params }: { params: Promise<{ characterId: string; messageId: string }> }) => {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { messageId } = await params;

  // First check if the message belongs to the user
  const message = await prisma.message.findUnique({
    where: { id: messageId }
  });

  if (!message || message.userId !== session.user.id) {
    return NextResponse.json({ error: "Message not found or unauthorized" }, { status: 404 });
  }

  await prisma.message.delete({
    where: {
      id: messageId,
    },
  });

  return NextResponse.json({ message: "Message deleted" });
};