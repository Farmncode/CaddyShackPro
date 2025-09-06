import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import { formatDistanceToNow } from "date-fns";

interface Conversation {
  id: string;
  otherUserId: string;
  otherUserName: string;
  otherUserProfileImage?: string;
  lastMessage?: string;
  lastMessageTime?: string;
  unreadCount: number;
}

interface DirectMessage {
  id: string;
  conversationId: string;
  senderId: string;
  receiverId: string;
  content: string;
  isRead: boolean;
  createdAt: string;
  sender?: {
    id: string;
    firstName: string;
    lastName: string;
    profileImageUrl?: string;
  };
}

export default function Messages() {
  const { conversationId } = useParams();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [newMessage, setNewMessage] = useState("");

  // Fetch conversations list
  const { data: conversations, isLoading: conversationsLoading } = useQuery<Conversation[]>({
    queryKey: ["/api/conversations"],
    retry: false,
  });

  // Fetch messages for specific conversation
  const { data: messages, isLoading: messagesLoading } = useQuery<DirectMessage[]>({
    queryKey: ["/api/conversations", conversationId, "messages"],
    enabled: !!conversationId,
    retry: false,
  });

  // Send message mutation
  const sendMessage = useMutation({
    mutationFn: async ({ conversationId, content }: { conversationId: string; content: string }) => {
      await apiRequest("POST", `/api/conversations/${conversationId}/messages`, {
        content,
      });
      return { success: true };
    },
    onSuccess: () => {
      setNewMessage("");
      queryClient.invalidateQueries({ queryKey: ["/api/conversations", conversationId, "messages"] });
      queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
      toast({
        title: "Message Sent",
        description: "Your message has been sent successfully.",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to send message. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !conversationId) return;
    sendMessage.mutate({ conversationId, content: newMessage.trim() });
  };

  if (!conversationId) {
    // Show conversations list
    return (
      <div className="h-full overflow-y-auto hide-scrollbar pb-20" data-testid="messages-list">
        <div className="p-4">
          <h2 className="text-xl font-bold text-foreground mb-4 flex items-center">
            <i className="fas fa-comments text-primary mr-2"></i>
            Messages
          </h2>

          {conversationsLoading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <Card key={i} className="p-4">
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-gray-200 rounded-full animate-pulse"></div>
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                      <div className="h-3 bg-gray-200 rounded animate-pulse w-3/4"></div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          ) : conversations && conversations.length > 0 ? (
            <div className="space-y-3">
              {conversations.map((conversation) => (
                <Card 
                  key={conversation.id} 
                  className="p-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800"
                  onClick={() => navigate(`/messages/${conversation.id}`)}
                  data-testid={`conversation-${conversation.id}`}
                >
                  <div className="flex items-center space-x-4">
                    <div className="relative">
                      <img
                        src={conversation.otherUserProfileImage || "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?ixlib=rb-4.0.3&auto=format&fit=crop&w=48&h=48"}
                        alt={`${conversation.otherUserName} avatar`}
                        className="w-12 h-12 rounded-full object-cover"
                        data-testid={`avatar-${conversation.id}`}
                      />
                      {conversation.unreadCount > 0 && (
                        <Badge className="absolute -top-2 -right-2 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs bg-red-500 text-white">
                          {conversation.unreadCount}
                        </Badge>
                      )}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start mb-1">
                        <h3 className="font-semibold text-foreground truncate" data-testid={`name-${conversation.id}`}>
                          {conversation.otherUserName}
                        </h3>
                        {conversation.lastMessageTime && (
                          <span className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(conversation.lastMessageTime), { addSuffix: true })}
                          </span>
                        )}
                      </div>
                      
                      {conversation.lastMessage && (
                        <p className="text-sm text-muted-foreground truncate" data-testid={`last-message-${conversation.id}`}>
                          {conversation.lastMessage}
                        </p>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center p-8" data-testid="empty-state-messages">
              <i className="fas fa-comments text-4xl text-muted-foreground mb-4"></i>
              <h3 className="text-lg font-semibold text-foreground mb-2">No conversations yet</h3>
              <p className="text-muted-foreground mb-4">Start a conversation with other golfers from the player discovery page.</p>
              <Button onClick={() => navigate("/player-discovery")} data-testid="button-find-players">
                <i className="fas fa-users mr-2"></i>
                Find Golf Partners
              </Button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Show individual conversation
  const currentConversation = conversations?.find(c => c.id === conversationId);
  
  return (
    <div className="h-full flex flex-col" data-testid="conversation-view">
      {/* Header */}
      <div className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 p-4">
        <div className="flex items-center space-x-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/messages")}
            data-testid="button-back"
          >
            <i className="fas fa-arrow-left"></i>
          </Button>
          
          {currentConversation && (
            <>
              <img
                src={currentConversation.otherUserProfileImage || "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?ixlib=rb-4.0.3&auto=format&fit=crop&w=40&h=40"}
                alt={`${currentConversation.otherUserName} avatar`}
                className="w-10 h-10 rounded-full object-cover"
                data-testid="conversation-avatar"
              />
              <div>
                <h3 className="font-semibold text-foreground" data-testid="conversation-name">
                  {currentConversation.otherUserName}
                </h3>
                <p className="text-xs text-muted-foreground">Active now</p>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4" data-testid="messages-container">
        {messagesLoading ? (
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className={`flex ${i % 2 === 0 ? "justify-start" : "justify-end"}`}>
                <div className={`max-w-xs p-3 rounded-lg ${i % 2 === 0 ? "bg-gray-100" : "bg-blue-100"} animate-pulse`}>
                  <div className="h-4 bg-gray-200 rounded"></div>
                </div>
              </div>
            ))}
          </div>
        ) : messages && messages.length > 0 ? (
          messages.map((message) => {
            const isOwnMessage = message.senderId === currentConversation?.otherUserId;
            return (
              <div
                key={message.id}
                className={`flex ${isOwnMessage ? "justify-end" : "justify-start"}`}
                data-testid={`message-${message.id}`}
              >
                <div
                  className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                    isOwnMessage
                      ? "bg-blue-500 text-white"
                      : "bg-gray-100 dark:bg-gray-800 text-foreground"
                  }`}
                >
                  <p className="text-sm">{message.content}</p>
                  <p className={`text-xs mt-1 ${isOwnMessage ? "text-blue-100" : "text-muted-foreground"}`}>
                    {formatDistanceToNow(new Date(message.createdAt), { addSuffix: true })}
                  </p>
                </div>
              </div>
            );
          })
        ) : (
          <div className="text-center p-8" data-testid="empty-state-conversation">
            <i className="fas fa-comment text-4xl text-muted-foreground mb-4"></i>
            <h3 className="text-lg font-semibold text-foreground mb-2">Start the conversation</h3>
            <p className="text-muted-foreground">Send your first message below!</p>
          </div>
        )}
      </div>

      {/* Message Input */}
      <div className="bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 p-4">
        <form onSubmit={handleSendMessage} className="flex space-x-2">
          <Input
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type your message..."
            className="flex-1"
            disabled={sendMessage.isPending}
            data-testid="input-message"
          />
          <Button
            type="submit"
            disabled={!newMessage.trim() || sendMessage.isPending}
            data-testid="button-send-message"
          >
            {sendMessage.isPending ? (
              <i className="fas fa-spinner fa-spin"></i>
            ) : (
              <i className="fas fa-paper-plane"></i>
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}