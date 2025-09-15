// Quick script to create test posts
const testPosts = [
  {
    content: "Perfect iron shot on the famous 18th! The AI caddy was spot on with club selection.",
    location: "Pebble Beach Golf Links",
    golfScore: 72,
    mediaUrls: [],
    mediaTypes: []
  },
  {
    content: "Great round today! Hit a birdie on the 12th hole with some excellent putting.",
    location: "Augusta National Golf Club", 
    golfScore: 68,
    mediaUrls: [],
    mediaTypes: []
  },
  {
    content: "Road Hole! The course intelligence AI suggested laying up short of the bunkers.",
    location: "St. Andrews Old Course",
    golfScore: 74,
    mediaUrls: [],
    mediaTypes: []
  }
];

async function createTestPosts() {
  const userId = "test-user-id"; // We'll need a real user ID from the database
  
  for (const post of testPosts) {
    try {
      const response = await fetch('http://localhost:5000/api/posts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({
          ...post,
          userId
        })
      });
      
      if (response.ok) {
        const result = await response.json();
        console.log('Created post:', result.id);
      } else {
        console.error('Failed to create post:', await response.text());
      }
    } catch (error) {
      console.error('Error creating post:', error);
    }
  }
}

// Export for use
if (typeof module !== 'undefined') {
  module.exports = { createTestPosts, testPosts };
}