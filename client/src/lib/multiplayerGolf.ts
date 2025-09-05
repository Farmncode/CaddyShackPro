// Multiplayer Virtual Golf System with Global Leaderboards

export interface Player {
  id: string;
  username: string;
  handicap: number;
  avatar?: string;
  country?: string;
  totalWins: number;
  currentStreak: number;
  skillRating: number;
}

export interface Challenge {
  id: string;
  name: string;
  description: string;
  type: 'distance' | 'accuracy' | 'skills' | 'course_play' | 'tournament';
  difficulty: 'beginner' | 'intermediate' | 'advanced' | 'pro';
  maxPlayers: number;
  currentPlayers: Player[];
  entryFee: number; // Virtual currency
  prizePool: number;
  duration: number; // minutes
  requirements: {
    minHandicap?: number;
    maxHandicap?: number;
    skillRating?: number;
  };
  status: 'waiting' | 'active' | 'completed';
  startTime?: Date;
  endTime?: Date;
}

export interface ChallengeResult {
  playerId: string;
  username: string;
  score: number;
  details: {
    totalShots?: number;
    accuracy?: number;
    distance?: number;
    consistency?: number;
    timeCompleted?: Date;
  };
  ranking: number;
  prizesWon: number;
}

export interface GlobalLeaderboard {
  type: 'weekly' | 'monthly' | 'all_time' | 'skill_specific';
  category: string;
  entries: LeaderboardEntry[];
  lastUpdated: Date;
}

export interface LeaderboardEntry {
  rank: number;
  playerId: string;
  username: string;
  country?: string;
  score: number;
  change: number; // Position change from last period
  stats: {
    gamesPlayed: number;
    winRate: number;
    averageScore: number;
    bestScore: number;
  };
}

export interface LiveMatch {
  id: string;
  players: Player[];
  currentHole: number;
  scores: Record<string, number[]>; // playerId -> hole scores
  gameType: 'stroke_play' | 'match_play' | 'skins' | 'best_ball';
  status: 'waiting' | 'active' | 'paused' | 'completed';
  spectators: number;
}

export class MultiplayerGolfSystem {
  private socket: WebSocket | null = null;
  private currentChallenge: Challenge | null = null;
  private currentMatch: LiveMatch | null = null;
  private playerStats: any = {};

  constructor() {
    this.initializeWebSocket();
  }

  // Initialize WebSocket connection for real-time multiplayer
  private initializeWebSocket(): void {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    
    try {
      this.socket = new WebSocket(wsUrl);
      
      this.socket.onopen = () => {
        console.log('Multiplayer WebSocket connected');
        this.socket?.send(JSON.stringify({ type: 'join_multiplayer' }));
      };
      
      this.socket.onmessage = (event) => {
        this.handleWebSocketMessage(JSON.parse(event.data));
      };
      
      this.socket.onclose = () => {
        console.log('Multiplayer WebSocket disconnected');
        // Attempt to reconnect after 3 seconds
        setTimeout(() => this.initializeWebSocket(), 3000);
      };
      
      this.socket.onerror = (error) => {
        console.error('WebSocket error:', error);
      };
    } catch (error) {
      console.error('Failed to initialize WebSocket:', error);
    }
  }

  private handleWebSocketMessage(message: any): void {
    switch (message.type) {
      case 'challenge_update':
        if (this.currentChallenge?.id === message.challengeId) {
          this.currentChallenge = message.challenge;
        }
        break;
        
      case 'match_update':
        if (this.currentMatch?.id === message.matchId) {
          this.currentMatch = message.match;
        }
        break;
        
      case 'player_shot':
        this.handlePlayerShot(message);
        break;
        
      case 'leaderboard_update':
        this.handleLeaderboardUpdate(message);
        break;
    }
  }

  // Get available challenges
  async getAvailableChallenges(): Promise<Challenge[]> {
    try {
      const response = await fetch('/api/multiplayer/challenges', {
        credentials: 'include'
      });
      
      if (!response.ok) throw new Error('Failed to fetch challenges');
      
      return await response.json();
    } catch (error) {
      console.error('Error fetching challenges:', error);
      return this.getMockChallenges();
    }
  }

  // Join a challenge
  async joinChallenge(challengeId: string): Promise<boolean> {
    try {
      const response = await fetch(`/api/multiplayer/challenges/${challengeId}/join`, {
        method: 'POST',
        credentials: 'include'
      });
      
      if (!response.ok) throw new Error('Failed to join challenge');
      
      const challenge = await response.json();
      this.currentChallenge = challenge;
      
      // Notify WebSocket
      this.socket?.send(JSON.stringify({ 
        type: 'join_challenge', 
        challengeId 
      }));
      
      return true;
    } catch (error) {
      console.error('Error joining challenge:', error);
      return false;
    }
  }

  // Leave current challenge
  async leaveChallenge(): Promise<void> {
    if (!this.currentChallenge) return;
    
    try {
      await fetch(`/api/multiplayer/challenges/${this.currentChallenge.id}/leave`, {
        method: 'POST',
        credentials: 'include'
      });
      
      this.socket?.send(JSON.stringify({ 
        type: 'leave_challenge', 
        challengeId: this.currentChallenge.id 
      }));
      
      this.currentChallenge = null;
    } catch (error) {
      console.error('Error leaving challenge:', error);
    }
  }

  // Submit shot for challenge
  async submitChallengeShot(shotData: {
    distance: number;
    accuracy: number;
    clubUsed: string;
    conditions: any;
  }): Promise<void> {
    if (!this.currentChallenge) return;
    
    try {
      const response = await fetch(`/api/multiplayer/challenges/${this.currentChallenge.id}/shot`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(shotData),
        credentials: 'include'
      });
      
      if (!response.ok) throw new Error('Failed to submit shot');
      
      // Broadcast to other players
      this.socket?.send(JSON.stringify({
        type: 'player_shot',
        challengeId: this.currentChallenge.id,
        shotData
      }));
    } catch (error) {
      console.error('Error submitting shot:', error);
    }
  }

  // Get global leaderboards
  async getGlobalLeaderboards(type: GlobalLeaderboard['type'] = 'weekly'): Promise<GlobalLeaderboard[]> {
    try {
      const response = await fetch(`/api/multiplayer/leaderboards?type=${type}`, {
        credentials: 'include'
      });
      
      if (!response.ok) throw new Error('Failed to fetch leaderboards');
      
      return await response.json();
    } catch (error) {
      console.error('Error fetching leaderboards:', error);
      return this.getMockLeaderboards();
    }
  }

  // Create custom challenge
  async createChallenge(challengeData: Partial<Challenge>): Promise<Challenge | null> {
    try {
      const response = await fetch('/api/multiplayer/challenges/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(challengeData),
        credentials: 'include'
      });
      
      if (!response.ok) throw new Error('Failed to create challenge');
      
      return await response.json();
    } catch (error) {
      console.error('Error creating challenge:', error);
      return null;
    }
  }

  // Start live match with friends
  async startLiveMatch(playerIds: string[], gameType: LiveMatch['gameType']): Promise<LiveMatch | null> {
    try {
      const response = await fetch('/api/multiplayer/matches/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerIds, gameType }),
        credentials: 'include'
      });
      
      if (!response.ok) throw new Error('Failed to create match');
      
      const match = await response.json();
      this.currentMatch = match;
      
      // Join match room
      this.socket?.send(JSON.stringify({
        type: 'join_match',
        matchId: match.id
      }));
      
      return match;
    } catch (error) {
      console.error('Error starting match:', error);
      return null;
    }
  }

  // Submit match shot
  async submitMatchShot(holeNumber: number, shotData: any): Promise<void> {
    if (!this.currentMatch) return;
    
    try {
      await fetch(`/api/multiplayer/matches/${this.currentMatch.id}/shot`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ holeNumber, shotData }),
        credentials: 'include'
      });
      
      // Broadcast to other players
      this.socket?.send(JSON.stringify({
        type: 'match_shot',
        matchId: this.currentMatch.id,
        holeNumber,
        shotData
      }));
    } catch (error) {
      console.error('Error submitting match shot:', error);
    }
  }

  // Get player stats and achievements
  async getPlayerStats(): Promise<any> {
    try {
      const response = await fetch('/api/multiplayer/stats', {
        credentials: 'include'
      });
      
      if (!response.ok) throw new Error('Failed to fetch stats');
      
      this.playerStats = await response.json();
      return this.playerStats;
    } catch (error) {
      console.error('Error fetching player stats:', error);
      return this.getMockPlayerStats();
    }
  }

  // Handle player shot from other players
  private handlePlayerShot(message: any): void {
    // Update UI to show other player's shot
    const event = new CustomEvent('playerShot', {
      detail: {
        playerId: message.playerId,
        username: message.username,
        shotData: message.shotData
      }
    });
    window.dispatchEvent(event);
  }

  // Handle leaderboard updates
  private handleLeaderboardUpdate(message: any): void {
    const event = new CustomEvent('leaderboardUpdate', {
      detail: message.leaderboard
    });
    window.dispatchEvent(event);
  }

  // Mock data for development
  private getMockChallenges(): Challenge[] {
    return [
      {
        id: 'challenge_1',
        name: 'Daily Distance Challenge',
        description: 'Hit your longest drive of the day!',
        type: 'distance',
        difficulty: 'intermediate',
        maxPlayers: 50,
        currentPlayers: [],
        entryFee: 100,
        prizePool: 2500,
        duration: 60,
        requirements: { maxHandicap: 20 },
        status: 'waiting'
      },
      {
        id: 'challenge_2',
        name: 'Accuracy Masters',
        description: 'Test your precision with target practice',
        type: 'accuracy',
        difficulty: 'advanced',
        maxPlayers: 20,
        currentPlayers: [],
        entryFee: 250,
        prizePool: 5000,
        duration: 45,
        requirements: { minHandicap: 5 },
        status: 'waiting'
      },
      {
        id: 'challenge_3',
        name: 'Weekend Tournament',
        description: 'Full 18-hole tournament with multiple rounds',
        type: 'tournament',
        difficulty: 'pro',
        maxPlayers: 100,
        currentPlayers: [],
        entryFee: 500,
        prizePool: 25000,
        duration: 240,
        requirements: { skillRating: 1200 },
        status: 'waiting'
      }
    ];
  }

  private getMockLeaderboards(): GlobalLeaderboard[] {
    return [
      {
        type: 'weekly',
        category: 'Overall Performance',
        entries: [
          {
            rank: 1,
            playerId: 'player_1',
            username: 'GolfPro2024',
            country: 'US',
            score: 2850,
            change: 2,
            stats: { gamesPlayed: 25, winRate: 0.84, averageScore: 114, bestScore: 95 }
          },
          {
            rank: 2,
            playerId: 'player_2',
            username: 'SwingKing',
            country: 'UK',
            score: 2720,
            change: -1,
            stats: { gamesPlayed: 30, winRate: 0.77, averageScore: 91, bestScore: 87 }
          },
          {
            rank: 3,
            playerId: 'player_3',
            username: 'ChipMaster',
            country: 'CA',
            score: 2650,
            change: 1,
            stats: { gamesPlayed: 22, winRate: 0.82, averageScore: 121, bestScore: 102 }
          }
        ],
        lastUpdated: new Date()
      }
    ];
  }

  private getMockPlayerStats(): any {
    return {
      gamesPlayed: 45,
      totalWins: 18,
      winRate: 0.40,
      currentStreak: 3,
      bestStreak: 7,
      skillRating: 1150,
      totalEarnings: 12500,
      achievements: [
        { id: 'first_win', name: 'First Victory', description: 'Win your first challenge' },
        { id: 'distance_king', name: 'Distance King', description: 'Hit a 300+ yard drive' },
        { id: 'accuracy_ace', name: 'Accuracy Ace', description: 'Achieve 95%+ accuracy' }
      ],
      recentMatches: [
        { date: new Date(), result: 'Win', score: 92, opponent: 'GolfPro2024' },
        { date: new Date(), result: 'Loss', score: 98, opponent: 'SwingKing' },
        { date: new Date(), result: 'Win', score: 89, opponent: 'ChipMaster' }
      ]
    };
  }

  // Get current challenge
  getCurrentChallenge(): Challenge | null {
    return this.currentChallenge;
  }

  // Get current match
  getCurrentMatch(): LiveMatch | null {
    return this.currentMatch;
  }

  // Get WebSocket connection status
  isConnected(): boolean {
    return this.socket?.readyState === WebSocket.OPEN;
  }
}

// Global multiplayer system instance
export const multiplayerGolf = new MultiplayerGolfSystem();