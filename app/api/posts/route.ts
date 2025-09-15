import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { z } from "zod"

const createPostSchema = z.object({
  content: z.string().min(1).max(1000),
  location: z.string().optional(),
  golfScore: z.number().optional(),
  mediaUrl: z.array(z.string()).optional(),
})

export async function GET() {
  try {
    const posts = await prisma.post.findMany({
      include: {
        author: {
          select: {
            id: true,
            name: true,
            firstName: true,
            lastName: true,
            avatarUrl: true,
          },
        },
        _count: {
          select: {
            likes: true,
            comments: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 50,
    })

    const formattedPosts = posts.map(post => ({
      id: post.id,
      content: post.content,
      location: post.location,
      golfScore: post.golfScore,
      mediaUrl: post.mediaUrl,
      likeCount: post._count.likes,
      commentCount: post._count.comments,
      createdAt: post.createdAt.toISOString(),
      author: {
        id: post.author.id,
        name: post.author.name || `${post.author.firstName || ""} ${post.author.lastName || ""}`.trim() || "Golf Player",
        avatarUrl: post.author.avatarUrl,
      },
    }))

    return NextResponse.json(formattedPosts)
  } catch (error) {
    console.error("Error fetching posts:", error)
    return NextResponse.json(
      { error: "Failed to fetch posts" },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    const body = await request.json()
    const validatedData = createPostSchema.parse(body)

    const post = await prisma.post.create({
      data: {
        content: validatedData.content,
        location: validatedData.location,
        golfScore: validatedData.golfScore,
        mediaUrl: validatedData.mediaUrl || [],
        authorId: session.user.id,
      },
      include: {
        author: {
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

    return NextResponse.json({
      id: post.id,
      content: post.content,
      location: post.location,
      golfScore: post.golfScore,
      mediaUrl: post.mediaUrl,
      likeCount: 0,
      commentCount: 0,
      createdAt: post.createdAt.toISOString(),
      author: {
        id: post.author.id,
        name: post.author.name || `${post.author.firstName || ""} ${post.author.lastName || ""}`.trim() || "Golf Player",
        avatarUrl: post.author.avatarUrl,
      },
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid request data", details: error.errors },
        { status: 400 }
      )
    }

    console.error("Error creating post:", error)
    return NextResponse.json(
      { error: "Failed to create post" },
      { status: 500 }
    )
  }
}