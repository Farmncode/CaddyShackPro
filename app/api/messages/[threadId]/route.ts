import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { z } from "zod"

const sendMessageSchema = z.object({
  body: z.string().min(1).max(1000),
})

export async function GET(
  request: NextRequest,
  { params }: { params: { threadId: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    const threadId = params.threadId

    // Verify user is member of thread
    const threadMember = await prisma.threadMember.findUnique({
      where: {
        threadId_userId: {
          threadId,
          userId: session.user.id,
        },
      },
    })

    if (!threadMember) {
      return NextResponse.json(
        { error: "Not a member of this thread" },
        { status: 403 }
      )
    }

    const messages = await prisma.message.findMany({
      where: { threadId },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            firstName: true,
            lastName: true,
            avatarUrl: true,
          },
        },
      },
      orderBy: { createdAt: "asc" },
    })

    const formattedMessages = messages.map(message => ({
      id: message.id,
      body: message.body,
      senderId: message.senderId,
      createdAt: message.createdAt.toISOString(),
      sender: {
        id: message.sender.id,
        name: message.sender.name || `${message.sender.firstName || ""} ${message.sender.lastName || ""}`.trim() || "User",
        avatarUrl: message.sender.avatarUrl,
      },
    }))

    return NextResponse.json(formattedMessages)
  } catch (error) {
    console.error("Error fetching messages:", error)
    return NextResponse.json(
      { error: "Failed to fetch messages" },
      { status: 500 }
    )
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { threadId: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    const threadId = params.threadId
    const body = await request.json()
    const validatedData = sendMessageSchema.parse(body)

    // Verify user is member of thread
    const threadMember = await prisma.threadMember.findUnique({
      where: {
        threadId_userId: {
          threadId,
          userId: session.user.id,
        },
      },
    })

    if (!threadMember) {
      return NextResponse.json(
        { error: "Not a member of this thread" },
        { status: 403 }
      )
    }

    const message = await prisma.message.create({
      data: {
        body: validatedData.body,
        threadId,
        senderId: session.user.id,
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            firstName: true,
            lastName: true,
            avatarUrl: true,
          },
        },
      },
    })

    const formattedMessage = {
      id: message.id,
      body: message.body,
      senderId: message.senderId,
      createdAt: message.createdAt.toISOString(),
      sender: {
        id: message.sender.id,
        name: message.sender.name || `${message.sender.firstName || ""} ${message.sender.lastName || ""}`.trim() || "User",
        avatarUrl: message.sender.avatarUrl,
      },
    }

    return NextResponse.json(formattedMessage)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid request data", details: error.errors },
        { status: 400 }
      )
    }

    console.error("Error sending message:", error)
    return NextResponse.json(
      { error: "Failed to send message" },
      { status: 500 }
    )
  }
}