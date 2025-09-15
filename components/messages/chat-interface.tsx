"use client"

import React, { useState, useEffect, useRef } from "react"
import { useSession } from "next-auth/react"
import { useSocket } from "@/lib/socket-provider"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Send } from "lucide-react"

interface Message {
  id: string
  body: string
  senderId: string
  createdAt: string
  sender: {
    id: string
    name?: string
    avatarUrl?: string
  }
}

interface ChatInterfaceProps {
  threadId: string
}

export function ChatInterface({ threadId }: ChatInterfaceProps) {
  const { data: session } = useSession()
  const { socket } = useSocket()
  const queryClient = useQueryClient()
  const [newMessage, setNewMessage] = useState("")
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const { data: messages = [] } = useQuery<Message[]>({
    queryKey: ["/api/messages", threadId],
    queryFn: async () => {
      const response = await fetch(`/api/messages/${threadId}`)
      if (!response.ok) throw new Error("Failed to fetch messages")
      return response.json()
    },
  })

  const sendMessageMutation = useMutation({
    mutationFn: async (body: string) => {
      const response = await fetch(`/api/messages/${threadId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      })
      if (!response.ok) throw new Error("Failed to send message")
      return response.json()
    },
    onSuccess: () => {
      setNewMessage("")
      queryClient.invalidateQueries({ queryKey: ["/api/messages", threadId] })
    },
  })

  // Real-time message handling
  useEffect(() => {
    if (!socket) return

    socket.emit("join-thread", threadId)

    socket.on("new-message", (message: Message) => {
      queryClient.setQueryData(["/api/messages", threadId], (oldMessages: Message[] = []) => [
        ...oldMessages,
        message,
      ])
    })

    return () => {
      socket.off("new-message")
    }
  }, [socket, threadId, queryClient])

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newMessage.trim()) return

    sendMessageMutation.mutate(newMessage)
  }

  return (
    <div className="h-full flex flex-col">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${
              message.senderId === session?.user?.id ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`flex items-start space-x-2 max-w-xs lg:max-w-md ${
                message.senderId === session?.user?.id ? "flex-row-reverse space-x-reverse" : ""
              }`}
            >
              <Avatar className="w-8 h-8">
                <AvatarImage src={message.sender.avatarUrl} />
                <AvatarFallback>
                  {message.sender.name?.charAt(0) || "U"}
                </AvatarFallback>
              </Avatar>
              <div
                className={`px-3 py-2 rounded-lg ${
                  message.senderId === session?.user?.id
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted"
                }`}
              >
                <p className="text-sm">{message.body}</p>
                <p className="text-xs opacity-70 mt-1">
                  {new Date(message.createdAt).toLocaleTimeString()}
                </p>
              </div>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <form onSubmit={handleSendMessage} className="p-4 border-t">
        <div className="flex space-x-2">
          <Input
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type a message..."
            className="flex-1"
          />
          <Button 
            type="submit" 
            disabled={!newMessage.trim() || sendMessageMutation.isPending}
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </form>
    </div>
  )
}