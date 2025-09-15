"use client"

import React, { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useSession } from "next-auth/react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Camera, MapPin, Award } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export function CreatePostForm() {
  const { data: session } = useSession()
  const { toast } = useToast()
  const queryClient = useQueryClient()
  const [content, setContent] = useState("")
  const [location, setLocation] = useState("")
  const [golfScore, setGolfScore] = useState("")

  const createPostMutation = useMutation({
    mutationFn: async (postData: any) => {
      const response = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(postData),
      })
      if (!response.ok) throw new Error("Failed to create post")
      return response.json()
    },
    onSuccess: () => {
      setContent("")
      setLocation("")
      setGolfScore("")
      queryClient.invalidateQueries({ queryKey: ["/api/posts"] })
      toast({
        title: "Success",
        description: "Your post has been shared!",
      })
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create post",
        variant: "destructive",
      })
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!content.trim()) return

    createPostMutation.mutate({
      content,
      location: location || undefined,
      golfScore: golfScore ? parseInt(golfScore) : undefined,
    })
  }

  if (!session) return null

  return (
    <Card>
      <CardContent className="p-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Textarea
            placeholder="Share your golf experience..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="resize-none"
            rows={3}
          />
          
          <div className="flex space-x-2">
            <div className="flex-1">
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="w-24">
              <div className="relative">
                <Award className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Score"
                  type="number"
                  value={golfScore}
                  onChange={(e) => setGolfScore(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-between items-center">
            <div className="flex space-x-2">
              <Button type="button" variant="ghost" size="sm">
                <Camera className="h-4 w-4 mr-2" />
                Photo
              </Button>
            </div>
            <Button 
              type="submit" 
              disabled={!content.trim() || createPostMutation.isPending}
            >
              {createPostMutation.isPending ? "Posting..." : "Share"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}