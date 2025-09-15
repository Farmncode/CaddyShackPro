"use client"

import React from "react"
import { useQuery } from "@tanstack/react-query"
import { useSession } from "next-auth/react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Card, CardContent } from "@/components/ui/card"
import Link from "next/link"

interface MessageThread {
  id: string
  name?: string
  isGroup: boolean
  members: {
    user: {
      id: string
      name?: string
      avatarUrl?: string
    }
  }[]
  messages: {
    body: string
    createdAt: string
  }[]
}

export function MessagesList() {
  const { data: session } = useSession()

  const { data: threads = [], isLoading } = useQuery<MessageThread[]>({
    queryKey: ["/api/messages/threads"],
    queryFn: async () => {
      const response = await fetch("/api/messages/threads")
      if (!response.ok) throw new Error("Failed to fetch threads")
      return response.json()
    },
  })

  if (isLoading) {
    return <div className="p-4">Loading messages...</div>
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="p-4 border-b">
        <h2 className="text-lg font-semibold">Messages</h2>
      </div>
      
      <div className="p-2 space-y-2">
        {threads.map((thread) => {
          const otherMember = thread.members.find(
            (member) => member.user.id !== session?.user?.id
          )
          const lastMessage = thread.messages[thread.messages.length - 1]

          return (
            <Link key={thread.id} href={`/messages?thread=${thread.id}`}>
              <Card className="hover:bg-gray-50 cursor-pointer">
                <CardContent className="p-3">
                  <div className="flex items-center space-x-3">
                    <Avatar>
                      <AvatarImage src={otherMember?.user.avatarUrl} />
                      <AvatarFallback>
                        {otherMember?.user.name?.charAt(0) || "U"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold truncate">
                        {thread.name || otherMember?.user.name || "Unknown User"}
                      </p>
                      {lastMessage && (
                        <p className="text-sm text-muted-foreground truncate">
                          {lastMessage.body}
                        </p>
                      )}
                    </div>
                    {lastMessage && (
                      <p className="text-xs text-muted-foreground">
                        {new Date(lastMessage.createdAt).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </Link>
          )
        })}
      </div>
    </div>
  )
}