import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";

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

export default function SocialFeed() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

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
      {/* Stories Section */}
      <div className="p-4 border-b border-border">
        <div className="flex space-x-3 overflow-x-auto hide-scrollbar">
          <div className="flex-shrink-0 text-center">
            <div className="w-16 h-16 rounded-full bg-gradient-to-r from-accent to-primary p-0.5">
              <div className="w-full h-full rounded-full bg-muted flex items-center justify-center">
                <i className="fas fa-plus text-muted-foreground"></i>
              </div>
            </div>
            <span className="text-xs text-muted-foreground mt-1 block">Your Story</span>
          </div>
        </div>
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
                    <i className="fas fa-comment text-muted-foreground text-xl"></i>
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
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
