"use client"

import React, { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { useSession } from "next-auth/react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Send } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface Comment {
  id: string
  body: string
  createdAt: string
  author: {
    id: string
    name?: string
    avatarUrl?: string
  }
}

interface CommentsSectionProps {
  postId: string
}

export function CommentsSection({ postId }: CommentsSectionProps) {
  const { data: session } = useSession()
  const { toast } = useToast()
  const queryClient = useQueryClient()
  const [newComment, setNewComment] = useState("")

  const { data: comments = [], isLoading } = useQuery<Comment[]>({
    queryKey: ["/api/posts", postId, "comments"],
    queryFn: async () => {
      const response = await fetch(`/api/posts/${postId}/comments`)
      if (!response.ok) throw new Error("Failed to fetch comments")
      return response.json()
    },
  })

  const createCommentMutation = useMutation({
    mutationFn: async (body: string) => {
      const response = await fetch(`/api/posts/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      })
      if (!response.ok) throw new Error("Failed to create comment")
      return response.json()
    },
    onSuccess: () => {
      setNewComment("")
      queryClient.invalidateQueries({ queryKey: ["/api/posts", postId, "comments"] })
      queryClient.invalidateQueries({ queryKey: ["/api/posts"] })
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add comment",
        variant: "destructive",
      })
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newComment.trim()) return

    createCommentMutation.mutate(newComment)
  }

  if (isLoading) {
    return <div className="text-sm text-muted-foreground">Loading comments...</div>
  }

  return (
    <div className="space-y-3 pt-3 border-t">
      {/* Existing Comments */}
      {comments.map((comment) => (
        <div key={comment.id} className="flex items-start space-x-2">
          <Avatar className="w-6 h-6">
            <AvatarImage src={comment.author.avatarUrl} />
            <AvatarFallback className="text-xs">
              {comment.author.name?.charAt(0) || "U"}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <div className="bg-muted rounded-lg px-3 py-2">
              <p className="font-semibold text-sm">{comment.author.name || "Golf Player"}</p>
              <p className="text-sm">{comment.body}</p>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {new Date(comment.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>
      ))}

      {/* Add Comment Form */}
      {session && (
        <form onSubmit={handleSubmit} className="flex items-center space-x-2">
          <Avatar className="w-6 h-6">
            <AvatarImage src={session.user?.image || undefined} />
            <AvatarFallback className="text-xs">
              {session.user?.name?.charAt(0) || "U"}
            </AvatarFallback>
          </Avatar>
          <Input
            placeholder="Add a comment..."
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            className="flex-1 h-8"
          />
          <Button 
            type="submit" 
            size="sm" 
            disabled={!newComment.trim() || createCommentMutation.isPending}
          >
            <Send className="h-3 w-3" />
          </Button>
        </form>
      )}
    </div>
  )
}