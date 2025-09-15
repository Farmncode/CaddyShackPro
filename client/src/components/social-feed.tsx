"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/client/src/lib/authUtils";
import { apiRequest } from "@/client/src/lib/queryClient";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";

interface Post {
  id: string;
  content: string;
  imageUrl?: string;
  location?: string;
  likes: number;
  createdAt: string;
  user: {
    id: string;
    firstName?: string;
    lastName?: string;
    profileImageUrl?: string;
  };
}

interface Comment {
  id: string;
  content: string;
  createdAt: string;
  user: {
    id: string;
    firstName?: string;
    lastName?: string;
    profileImageUrl?: string;
  };
}

export function CommentsSection({ postId }: { postId: string }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [newComment, setNewComment] = useState("");

  const { data: comments, isLoading } = useQuery<Comment[]>({
    queryKey: ["/api/posts", postId, "comments"],
    retry: false,
  });

  const createCommentMutation = useMutation({
    mutationFn: async (content: string) => {
      await apiRequest("POST", `/api/posts/${postId}/comments`, { content });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/posts", postId, "comments"] });
      setNewComment("");
      toast({
        title: "Success",
        description: "Comment added!",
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
        description: "Failed to add comment",
        variant: "destructive",
      });
    },
  });

  const handleSubmitComment = () => {
    if (!newComment.trim()) return;
    createCommentMutation.mutate(newComment);
  };

  return (
    <div className="mt-3 pt-3 border-t border-border" data-testid={`comments-${postId}`}>
      {/* Add Comment */}
      <div className="flex space-x-2 mb-3">
        <Input
          placeholder="Add a comment..."
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSubmitComment()}
          data-testid={`input-comment-${postId}`}
        />
        <Button
          size="sm"
          onClick={handleSubmitComment}
          disabled={createCommentMutation.isPending || !newComment.trim()}
          data-testid={`button-submit-comment-${postId}`}
        >
          {createCommentMutation.isPending ? "..." : "Post"}
        </Button>
      </div>

      {/* Comments List */}
      {isLoading ? (
        <div className="space-y-2">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="flex space-x-2">
              <div className="w-8 h-8 bg-muted rounded-full animate-pulse" />
              <div className="flex-1 space-y-1">
                <div className="w-20 h-3 bg-muted rounded animate-pulse" />
                <div className="w-full h-3 bg-muted rounded animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      ) : comments && comments.length > 0 ? (
        <div className="space-y-3">
          {comments.map((comment) => (
            <div key={comment.id} className="flex space-x-2" data-testid={`comment-${comment.id}`}>
              <img
                src={comment.user.profileImageUrl || "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-4.0.3&auto=format&fit=crop&w=32&h=32"}
                alt="Commenter avatar"
                className="w-8 h-8 rounded-full object-cover"
              />
              <div className="flex-1">
                <div className="bg-muted rounded-lg p-2">
                  <span className="font-semibold text-sm">
                    {comment.user.firstName && comment.user.lastName 
                      ? `${comment.user.firstName} ${comment.user.lastName}`
                      : `User ${comment.user.id.slice(-4)}`
                    }
                  </span>
                  <p className="text-sm text-foreground">{comment.content}</p>
                </div>
                <span className="text-xs text-muted-foreground ml-2">
                  {new Date(comment.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center text-muted-foreground py-2">
          <p className="text-sm">No comments yet. Be the first to comment!</p>
        </div>
      )}
    </div>
  );
}

export default function SocialFeed() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [newPostContent, setNewPostContent] = useState("");
  const [newPostLocation, setNewPostLocation] = useState("");
  const [newPostImageUrl, setNewPostImageUrl] = useState("");
  const [expandedComments, setExpandedComments] = useState<string[]>([]);

  const { data: posts, isLoading } = useQuery<Post[]>({
    queryKey: ["/api/posts"],
    retry: false,
  });

  const likeMutation = useMutation({
    mutationFn: async (postId: string) => {
      await apiRequest("POST", `/api/posts/${postId}/like`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/posts"] });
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
        description: "Failed to like post",
        variant: "destructive",
      });
    },
  });

  const createPostMutation = useMutation({
    mutationFn: async (postData: { content: string; imageUrl?: string; location?: string }) => {
      await apiRequest("POST", "/api/posts", postData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/posts"] });
      setNewPostContent("");
      setNewPostLocation("");
      setNewPostImageUrl("");
      setShowCreatePost(false);
      toast({
        title: "Success",
        description: "Post created successfully!",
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
        description: "Failed to create post",
        variant: "destructive",
      });
    },
  });

  const commentsQuery = (postId: string) => useQuery<Comment[]>({
    queryKey: ["/api/posts", postId, "comments"],
    enabled: expandedComments.includes(postId),
    retry: false,
  });

  const createCommentMutation = useMutation({
    mutationFn: async ({ postId, content }: { postId: string; content: string }) => {
      await apiRequest("POST", `/api/posts/${postId}/comments`, { content });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/posts", variables.postId, "comments"] });
      toast({
        title: "Success",
        description: "Comment added!",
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
        description: "Failed to add comment",
        variant: "destructive",
      });
    },
  });

  const handleCreatePost = () => {
    if (!newPostContent.trim()) {
      toast({
        title: "Error",
        description: "Post content is required",
        variant: "destructive",
      });
      return;
    }
    
    createPostMutation.mutate({
      content: newPostContent,
      imageUrl: newPostImageUrl || undefined,
      location: newPostLocation || undefined,
    });
  };

  const toggleComments = (postId: string) => {
    setExpandedComments(prev => 
      prev.includes(postId) 
        ? prev.filter(id => id !== postId)
        : [...prev, postId]
    );
  };

  if (isLoading) {
    return (
      <div className="h-full overflow-y-auto hide-scrollbar pb-20">
        <div className="p-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="border-b border-border pb-4 mb-4">
              <div className="flex items-center space-x-3 mb-3">
                <div className="w-10 h-10 bg-muted rounded-full animate-pulse" />
                <div className="space-y-1">
                  <div className="w-24 h-4 bg-muted rounded animate-pulse" />
                  <div className="w-32 h-3 bg-muted rounded animate-pulse" />
                </div>
              </div>
              <div className="w-full h-64 bg-muted rounded-lg animate-pulse mb-3" />
              <div className="space-y-2">
                <div className="w-16 h-4 bg-muted rounded animate-pulse" />
                <div className="w-full h-4 bg-muted rounded animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto hide-scrollbar pb-20" data-testid="social-feed">
      {/* Create Post Section */}
      <div className="p-4 border-b border-border">
        {!showCreatePost ? (
          <Card>
            <CardContent className="p-4">
              <Button 
                onClick={() => setShowCreatePost(true)}
                className="w-full justify-start"
                variant="outline"
                data-testid="button-create-post"
              >
                <i className="fas fa-plus mr-2"></i>
                Share your golf experience...
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">Create Post</h3>
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => setShowCreatePost(false)}
                  data-testid="button-cancel-post"
                >
                  <i className="fas fa-times"></i>
                </Button>
              </div>
              <Textarea
                placeholder="What's on your mind?"
                value={newPostContent}
                onChange={(e) => setNewPostContent(e.target.value)}
                rows={3}
                data-testid="input-post-content"
              />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Input
                  placeholder="Add location (optional)"
                  value={newPostLocation}
                  onChange={(e) => setNewPostLocation(e.target.value)}
                  data-testid="input-post-location"
                />
                <Input
                  placeholder="Add image URL (optional)"
                  value={newPostImageUrl}
                  onChange={(e) => setNewPostImageUrl(e.target.value)}
                  data-testid="input-post-image"
                />
              </div>
              <div className="flex justify-end space-x-2">
                <Button
                  variant="outline"
                  onClick={() => setShowCreatePost(false)}
                  data-testid="button-cancel-create"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleCreatePost}
                  disabled={createPostMutation.isPending || !newPostContent.trim()}
                  data-testid="button-submit-post"
                >
                  {createPostMutation.isPending ? "Posting..." : "Post"}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Feed Posts */}
      <div className="space-y-0">
        {!posts || posts.length === 0 ? (
          <div className="p-8 text-center" data-testid="empty-state-posts">
            <i className="fas fa-golf-ball text-4xl text-muted-foreground mb-4"></i>
            <h3 className="text-lg font-semibold text-foreground mb-2">No posts yet</h3>
            <p className="text-muted-foreground">Be the first to share your golf experience!</p>
          </div>
        ) : (
          posts.map((post) => (
            <div key={post.id} className="border-b border-border" data-testid={`post-${post.id}`}>
              {/* Post Header */}
              <div className="p-4 flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <img
                    src={post.user.profileImageUrl || "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-4.0.3&auto=format&fit=crop&w=40&h=40"}
                    alt="User avatar"
                    className="w-10 h-10 rounded-full object-cover"
                    data-testid={`avatar-${post.user.id}`}
                  />
                  <div>
                    <span className="font-semibold text-foreground" data-testid={`username-${post.user.id}`}>
                      {post.user.firstName && post.user.lastName 
                        ? `${post.user.firstName} ${post.user.lastName}`
                        : `User ${post.user.id.slice(-4)}`
                      }
                    </span>
                    {post.location && (
                      <div className="text-xs text-muted-foreground" data-testid={`location-${post.id}`}>
                        {post.location}
                      </div>
                    )}
                  </div>
                </div>
                <i className="fas fa-ellipsis-h text-muted-foreground"></i>
              </div>

              {/* Post Image */}
              {post.imageUrl && (
                <img
                  src={post.imageUrl}
                  alt="Golf post"
                  className="w-full h-80 object-cover"
                  data-testid={`image-${post.id}`}
                />
              )}

              {/* Post Actions */}
              <div className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-4">
                    <button
                      onClick={() => likeMutation.mutate(post.id)}
                      disabled={likeMutation.isPending}
                      data-testid={`button-like-${post.id}`}
                    >
                      <i className="fas fa-heart text-red-500 text-xl"></i>
                    </button>
                    <button
                      onClick={() => toggleComments(post.id)}
                      data-testid={`button-comments-${post.id}`}
                    >
                      <i className="fas fa-comment text-muted-foreground text-xl"></i>
                    </button>
                    <i className="fas fa-share text-muted-foreground text-xl"></i>
                  </div>
                  <i className="far fa-bookmark text-muted-foreground text-xl"></i>
                </div>

                <div className="text-sm text-foreground mb-2" data-testid={`likes-${post.id}`}>
                  {post.likes} likes
                </div>

                {post.content && (
                  <div className="text-sm text-foreground" data-testid={`content-${post.id}`}>
                    <span className="font-semibold">
                      {post.user.firstName && post.user.lastName 
                        ? `${post.user.firstName} ${post.user.lastName}`
                        : `User ${post.user.id.slice(-4)}`
                      }
                    </span>
                    <span> {post.content}</span>
                  </div>
                )}

                <div className="text-xs text-muted-foreground mt-2" data-testid={`timestamp-${post.id}`}>
                  {new Date(post.createdAt).toLocaleDateString()}
                </div>

                {/* Comments Section */}
                {expandedComments.includes(post.id) && <CommentsSection postId={post.id} />}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
