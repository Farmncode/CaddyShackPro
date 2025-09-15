"use client"

import React, { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { useSession } from "next-auth/react"
import { Heart, MessageCircle, Share, MoreHorizontal } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useToast } from "@/hooks/use-toast"
import { CreatePostForm } from "@/components/create-post-form"
import { CommentsSection } from "@/components/comments-section"

interface Post {
  id: string
  content?: string
  location?: string
  golfScore?: number
  mediaUrl: string[]
  likeCount: number
  commentCount: number
  createdAt: string
  author: {
    id: string
    name?: string
    avatarUrl?: string
  }
}

export function SocialFeed() {
  const { data: session } = useSession()
  const { toast } = useToast()
  const queryClient = useQueryClient()
  const [expandedComments, setExpandedComments] = useState<Set<string>>(new Set())

  const { data: posts = [], isLoading } = useQuery<Post[]>({
    queryKey: ["/api/posts"],
    queryFn: async () => {
      const response = await fetch("/api/posts")
      if (!response.ok) throw new Error("Failed to fetch posts")
      return response.json()
    },
  })

  const likeMutation = useMutation({
    mutationFn: async (postId: string) => {
      const response = await fetch(`/api/posts/${postId}/like`, {
        method: "POST",
      })
      if (!response.ok) throw new Error("Failed to like post")
      return response.json()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/posts"] })
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to like post",
        variant: "destructive",
      })
    },
  })

  const toggleComments = (postId: string) => {
    setExpandedComments(prev => {
      const newSet = new Set(prev)
      if (newSet.has(postId)) {
        newSet.delete(postId)
      } else {
        newSet.add(postId)
      }
      return newSet
    })
  }

  if (isLoading) {
    return <div className="flex justify-center p-8">Loading posts...</div>
  }

  return (
    <div className="max-w-2xl mx-auto p-4 space-y-6">
      {session && <CreatePostForm />}
      
      {posts.map((post) => (
        <Card key={post.id} className="overflow-hidden">
          <CardContent className="p-0">
            {/* Post Header */}
            <div className="flex items-center justify-between p-4">
              <div className="flex items-center space-x-3">
                <Avatar>
                  <AvatarImage src={post.author.avatarUrl} />
                  <AvatarFallback>
                    {post.author.name?.charAt(0) || "U"}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-semibold">{post.author.name || "Golf Player"}</p>
                  <p className="text-sm text-muted-foreground">
                    {post.location} • {new Date(post.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <Button variant="ghost" size="sm">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </div>

            {/* Post Media */}
            {post.mediaUrl.length > 0 && (
              <div className="aspect-square relative">
                <img
                  src={post.mediaUrl[0]}
                  alt="Post content"
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            {/* Post Actions */}
            <div className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => likeMutation.mutate(post.id)}
                    disabled={likeMutation.isPending}
                  >
                    <Heart className="h-5 w-5 mr-1" />
                    {post.likeCount}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => toggleComments(post.id)}
                  >
                    <MessageCircle className="h-5 w-5 mr-1" />
                    {post.commentCount}
                  </Button>
                  <Button variant="ghost" size="sm">
                    <Share className="h-5 w-5" />
                  </Button>
                </div>
                {post.golfScore && (
                  <div className="bg-green-100 px-2 py-1 rounded text-sm font-semibold">
                    Score: {post.golfScore}
                  </div>
                )}
              </div>

              {/* Post Content */}
              {post.content && (
                <p className="text-sm">{post.content}</p>
              )}

              {/* Comments Section */}
              {expandedComments.has(post.id) && (
                <CommentsSection postId={post.id} />
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}