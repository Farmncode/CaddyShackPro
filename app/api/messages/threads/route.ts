import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    const threads = await prisma.messageThread.findMany({
      where: {
        members: {
          some: {
            userId: session.user.id,
          },
        },
      },
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                firstName: true,
                lastName: true,
                avatarUrl: true,
              },
            },
          },
        },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: {
            body: true,
            createdAt: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    })

    const formattedThreads = threads.map(thread => ({
      id: thread.id,
      name: thread.name,
      isGroup: thread.isGroup,
      members: thread.members.map(member => ({
        user: {
          id: member.user.id,
          name: member.user.name || `${member.user.firstName || ""} ${member.user.lastName || ""}`.trim() || "User",
          avatarUrl: member.user.avatarUrl,
        },
      })),
      messages: thread.messages.map(message => ({
        body: message.body,
        createdAt: message.createdAt.toISOString(),
      })),
    }))

    return NextResponse.json(formattedThreads)
  } catch (error) {
    console.error("Error fetching message threads:", error)
    return NextResponse.json(
      { error: "Failed to fetch message threads" },
      { status: 500 }
    )
  }
}