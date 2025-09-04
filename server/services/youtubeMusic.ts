interface Song {
  id: string;
  title: string;
  artist: string;
  album?: string;
  duration: number;
  thumbnail?: string;
  url?: string;
}

interface Playlist {
  id: string;
  name: string;
  description: string;
  songs: Song[];
  thumbnail?: string;
}

export class YouTubeMusicService {
  private apiKey: string;
  
  constructor() {
    this.apiKey = process.env.YOUTUBE_MUSIC_API_KEY || '';
  }

  async searchMusic(query: string, limit: number = 10): Promise<Song[]> {
    // For now, return curated golf-appropriate music
    // In production, this would use YouTube Music API
    const golfPlaylistSongs: Song[] = [
      {
        id: '1',
        title: 'Eye of the Tiger',
        artist: 'Survivor',
        album: 'Eye of the Tiger',
        duration: 246,
        thumbnail: '🎵'
      },
      {
        id: '2',
        title: 'Thunderstruck',
        artist: 'AC/DC',
        album: 'The Razors Edge',
        duration: 292,
        thumbnail: '⚡'
      },
      {
        id: '3',
        title: 'We Will Rock You',
        artist: 'Queen',
        album: 'News of the World',
        duration: 122,
        thumbnail: '👑'
      },
      {
        id: '4',
        title: 'Don\'t Stop Me Now',
        artist: 'Queen',
        album: 'Jazz',
        duration: 208,
        thumbnail: '🚀'
      },
      {
        id: '5',
        title: 'Walking on Sunshine',
        artist: 'Katrina and the Waves',
        album: 'Walking on Sunshine',
        duration: 236,
        thumbnail: '☀️'
      },
      {
        id: '6',
        title: 'Good Vibrations',
        artist: 'The Beach Boys',
        album: 'Pet Sounds',
        duration: 218,
        thumbnail: '🌊'
      },
      {
        id: '7',
        title: 'Sweet Caroline',
        artist: 'Neil Diamond',
        album: 'Brother Love\'s Travelling Salvation Show',
        duration: 203,
        thumbnail: '💎'
      },
      {
        id: '8',
        title: 'Mr. Blue Sky',
        artist: 'Electric Light Orchestra',
        album: 'Out of the Blue',
        duration: 303,
        thumbnail: '🌤️'
      },
      {
        id: '9',
        title: 'September',
        artist: 'Earth, Wind & Fire',
        album: 'The Best of Earth, Wind & Fire Vol. 1',
        duration: 215,
        thumbnail: '🍂'
      },
      {
        id: '10',
        title: 'Happy',
        artist: 'Pharrell Williams',
        album: 'G I R L',
        duration: 233,
        thumbnail: '😊'
      }
    ];

    return golfPlaylistSongs.filter(song => 
      song.title.toLowerCase().includes(query.toLowerCase()) ||
      song.artist.toLowerCase().includes(query.toLowerCase())
    ).slice(0, limit);
  }

  async getGolfPlaylists(): Promise<Playlist[]> {
    return [
      {
        id: 'golf-energy',
        name: '⛳ Golf Energy',
        description: 'High-energy tracks to pump you up on the course',
        thumbnail: '⚡',
        songs: [
          {
            id: '1',
            title: 'Eye of the Tiger',
            artist: 'Survivor',
            duration: 246,
            thumbnail: '🎵'
          },
          {
            id: '2', 
            title: 'Thunderstruck',
            artist: 'AC/DC',
            duration: 292,
            thumbnail: '⚡'
          },
          {
            id: '3',
            title: 'We Will Rock You',
            artist: 'Queen',
            duration: 122,
            thumbnail: '👑'
          }
        ]
      },
      {
        id: 'golf-chill',
        name: '🌅 Golf Chill',
        description: 'Relaxed vibes for a peaceful round',
        thumbnail: '🌅',
        songs: [
          {
            id: '4',
            title: 'Good Vibrations',
            artist: 'The Beach Boys',
            duration: 218,
            thumbnail: '🌊'
          },
          {
            id: '5',
            title: 'Mr. Blue Sky',
            artist: 'Electric Light Orchestra',
            duration: 303,
            thumbnail: '🌤️'
          },
          {
            id: '6',
            title: 'Walking on Sunshine',
            artist: 'Katrina and the Waves',
            duration: 236,
            thumbnail: '☀️'
          }
        ]
      },
      {
        id: 'golf-classics',
        name: '🎭 Golf Classics',
        description: 'Timeless hits for the classic golfer',
        thumbnail: '🎭',
        songs: [
          {
            id: '7',
            title: 'Sweet Caroline',
            artist: 'Neil Diamond',
            duration: 203,
            thumbnail: '💎'
          },
          {
            id: '8',
            title: 'September',
            artist: 'Earth, Wind & Fire',
            duration: 215,
            thumbnail: '🍂'
          },
          {
            id: '9',
            title: 'Don\'t Stop Me Now',
            artist: 'Queen',
            duration: 208,
            thumbnail: '🚀'
          }
        ]
      }
    ];
  }

  async getCurrentlyPlaying(): Promise<Song | null> {
    // Simulate currently playing song
    const songs = await this.searchMusic('', 10);
    return songs[Math.floor(Math.random() * songs.length)] || null;
  }

  formatDuration(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  }
}