import React, { useState, useEffect } from 'react';
import { ArrowLeft, Play, Pause, SkipBack, SkipForward, Volume2, Search, Music, Shuffle, Repeat } from 'lucide-react';
import { useLocation } from 'wouter';

interface Song {
  id: string;
  title: string;
  artist: string;
  album?: string;
  duration: number;
  thumbnail?: string;
}

interface Playlist {
  id: string;
  name: string;
  description: string;
  songs: Song[];
  thumbnail?: string;
}

export default function MusicSettings() {
  const [, navigate] = useLocation();
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [searchResults, setSearchResults] = useState<Song[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [volume, setVolume] = useState(70);
  const [activeTab, setActiveTab] = useState<'playlists' | 'search' | 'settings'>('playlists');

  useEffect(() => {
    // Fetch YouTube Music playlists
    const fetchPlaylists = async () => {
      try {
        const response = await fetch('/api/music/playlists');
        if (response.ok) {
          const data = await response.json();
          setPlaylists(data);
        }
      } catch (error) {
        console.error('Error fetching playlists:', error);
      }
    };

    // Get currently playing song
    const fetchCurrentSong = async () => {
      try {
        const response = await fetch('/api/music/current');
        if (response.ok) {
          const song = await response.json();
          setCurrentSong(song);
        }
      } catch (error) {
        console.error('Error fetching current song:', error);
      }
    };

    fetchPlaylists();
    fetchCurrentSong();
  }, []);

  const searchMusic = async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    try {
      const response = await fetch(`/api/music/search?q=${encodeURIComponent(query)}&limit=20`);
      if (response.ok) {
        const results = await response.json();
        setSearchResults(results);
      }
    } catch (error) {
      console.error('Error searching music:', error);
    }
  };

  const togglePlayback = () => {
    setIsPlaying(!isPlaying);
  };

  const playSong = (song: Song) => {
    setCurrentSong(song);
    setIsPlaying(true);
  };

  const formatDuration = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="max-w-md mx-auto bg-white min-h-screen">
      {/* Header */}
      <div className="sticky top-0 bg-white border-b border-gray-200 z-50 px-4 py-3">
        <div className="flex items-center space-x-3">
          <button
            onClick={() => navigate('/settings')}
            className="p-2 hover:bg-gray-100 rounded-full"
          >
            <ArrowLeft className="h-6 w-6 text-gray-700" />
          </button>
          <h1 className="text-xl font-bold text-gradient">Music & Audio</h1>
        </div>
      </div>

      {/* Now Playing */}
      {currentSong && (
        <div className="px-4 py-4 border-b border-gray-100">
          <div className="feed-card p-4">
            <h3 className="font-bold text-lg mb-3 flex items-center space-x-2">
              <Music className="h-5 w-5 text-purple-600" />
              <span>Now Playing</span>
            </h3>
            
            <div className="flex items-center space-x-3 mb-3">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center text-xl">
                {currentSong.thumbnail || '🎵'}
              </div>
              <div className="flex-1">
                <h4 className="font-semibold text-gray-900">{currentSong.title}</h4>
                <p className="text-sm text-gray-600">{currentSong.artist}</p>
              </div>
              <span className="text-sm text-gray-500">{formatDuration(currentSong.duration)}</span>
            </div>

            {/* Progress Bar */}
            <div className="mb-3">
              <div className="flex items-center space-x-2 mb-1">
                <span className="text-xs text-gray-500">1:23</span>
                <div className="flex-1 bg-gray-200 h-1 rounded">
                  <div className={`h-1 rounded bg-purple-500 transition-all duration-300 ${isPlaying ? 'w-1/3' : 'w-1/4'}`}></div>
                </div>
                <span className="text-xs text-gray-500">{formatDuration(currentSong.duration)}</span>
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center justify-center space-x-6">
              <button className="p-2 text-gray-600 hover:text-gray-800">
                <Shuffle className="h-5 w-5" />
              </button>
              <button className="p-2 text-gray-600 hover:text-gray-800">
                <SkipBack className="h-6 w-6" />
              </button>
              <button
                onClick={togglePlayback}
                className="p-3 bg-purple-500 text-white rounded-full hover:bg-purple-600"
                data-testid="button-toggle-playback"
              >
                {isPlaying ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6" />}
              </button>
              <button className="p-2 text-gray-600 hover:text-gray-800">
                <SkipForward className="h-6 w-6" />
              </button>
              <button className="p-2 text-gray-600 hover:text-gray-800">
                <Repeat className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="px-4 py-3 border-b border-gray-100">
        <div className="flex space-x-1">
          {[
            { key: 'playlists', label: 'Golf Playlists' },
            { key: 'search', label: 'Search Music' },
            { key: 'settings', label: 'Audio Settings' }
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`px-4 py-2 rounded-lg text-sm font-medium ${
                activeTab === tab.key
                  ? 'bg-purple-500 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
              data-testid={`tab-${tab.key}`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="px-4 py-4 pb-24">
        {activeTab === 'playlists' && (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-gray-900">🎵 Golf Playlists</h3>
            {playlists.map((playlist) => (
              <div key={playlist.id} className="feed-card p-4">
                <div className="flex items-center space-x-3 mb-3">
                  <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center text-xl">
                    {playlist.thumbnail || '🎵'}
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold text-gray-900">{playlist.name}</h4>
                    <p className="text-sm text-gray-600">{playlist.description}</p>
                    <p className="text-xs text-gray-500">{playlist.songs.length} songs</p>
                  </div>
                  <button
                    onClick={() => playSong(playlist.songs[0])}
                    className="p-2 bg-purple-500 text-white rounded-full hover:bg-purple-600"
                    data-testid={`play-playlist-${playlist.id}`}
                  >
                    <Play className="h-4 w-4" />
                  </button>
                </div>

                <div className="space-y-2">
                  {playlist.songs.slice(0, 3).map((song) => (
                    <div key={song.id} className="flex items-center justify-between text-sm">
                      <div className="flex-1">
                        <p className="font-medium text-gray-900">{song.title}</p>
                        <p className="text-gray-600">{song.artist}</p>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-gray-500">{formatDuration(song.duration)}</span>
                        <button
                          onClick={() => playSong(song)}
                          className="p-1 text-purple-600 hover:text-purple-800"
                          data-testid={`play-song-${song.id}`}
                        >
                          <Play className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {playlist.songs.length > 3 && (
                    <p className="text-xs text-gray-500 text-center pt-2">
                      +{playlist.songs.length - 3} more songs
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'search' && (
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search for songs, artists, or albums..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  searchMusic(e.target.value);
                }}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                data-testid="input-music-search"
              />
            </div>

            {searchResults.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-semibold text-gray-900">Search Results</h4>
                {searchResults.map((song) => (
                  <div key={song.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center text-lg">
                        {song.thumbnail || '🎵'}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{song.title}</p>
                        <p className="text-sm text-gray-600">{song.artist}</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-sm text-gray-500">{formatDuration(song.duration)}</span>
                      <button
                        onClick={() => playSong(song)}
                        className="p-2 bg-purple-500 text-white rounded-full hover:bg-purple-600"
                        data-testid={`play-search-${song.id}`}
                      >
                        <Play className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {searchQuery && searchResults.length === 0 && (
              <div className="text-center py-8">
                <Music className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-600">No results found</p>
                <p className="text-sm text-gray-500">Try searching for different keywords</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-4">🔊 Audio Settings</h3>
              
              <div className="space-y-4">
                <div className="feed-card p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-2">
                      <Volume2 className="h-5 w-5 text-purple-600" />
                      <span className="font-medium text-gray-900">Volume</span>
                    </div>
                    <span className="text-sm text-gray-600">{volume}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={volume}
                    onChange={(e) => setVolume(Number(e.target.value))}
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider-purple"
                    data-testid="volume-slider"
                  />
                </div>

                <div className="feed-card p-4">
                  <h4 className="font-semibold text-gray-900 mb-3">Playback Settings</h4>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-700">Auto-play next song</span>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" className="sr-only peer" defaultChecked />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                      </label>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-700">Shuffle by default</span>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" className="sr-only peer" />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                      </label>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-700">Download for offline</span>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" className="sr-only peer" />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                      </label>
                    </div>
                  </div>
                </div>

                <div className="feed-card p-4">
                  <h4 className="font-semibold text-gray-900 mb-3">Subscription Status</h4>
                  <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-purple-900">YouTube Music Premium</p>
                        <p className="text-sm text-purple-700">Ad-free listening & offline downloads</p>
                      </div>
                      <button className="px-3 py-1 bg-purple-500 text-white text-sm rounded-lg hover:bg-purple-600">
                        Upgrade
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}