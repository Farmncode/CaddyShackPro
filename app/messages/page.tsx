import React from "react"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"
import { MessagesList } from "@/components/messages/messages-list"
import { ChatInterface } from "@/components/messages/chat-interface"

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: { thread?: string }
}) {
  const session = await getServerSession(authOptions)
  
  if (!session) {
    redirect("/auth/signin")
  }

  return (
    <div className="h-screen flex">
      {/* Messages Sidebar */}
      <div className="w-1/3 border-r bg-white">
        <MessagesList />
      </div>
      
      {/* Chat Interface */}
      <div className="flex-1">
        {searchParams.thread ? (
          <ChatInterface threadId={searchParams.thread} />
        ) : (
          <div className="h-full flex items-center justify-center text-muted-foreground">
            Select a conversation to start messaging
          </div>
        )}
      </div>
    </div>
  )
}