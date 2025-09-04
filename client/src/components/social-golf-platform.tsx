import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Avatar } from '@/components/ui/avatar';
import { 
  Trophy, 
  Users, 
  Zap, 
  Target,
  Timer,
  Crown,
  Sword,
  Globe,
  TrendingUp,
  Medal,
  PlayCircle,
  Pause,
  RotateCcw
} from 'lucide-react';

interface Player {
  id: string;
  name: string;
  avatar: string;
  handicap: number;
  currentScore: number;
  holesPlayed: number;
  isOnline: boolean;
  location: string;
}

interface LiveTournament {
  id: string;
  name: string;
  type: 'stroke_play' | 'match_play' | 'skins' | 'best_ball';
  entryFee: number;
  prizePool: number;
  startTime: Date;
  duration: number; // in hours
  participants: number;
  maxParticipants: number;
  status: 'upcoming' | 'live' | 'finished';
  leaderboard: Array<{
    player: Player;
    score: number;
    holes: number;
    prize?: number;
  }>;
}

interface Challenge {
  id: string;
  challenger: Player;
  challenged: Player;
  type: 'longest_drive' | 'closest_pin' | 'most_accurate' | 'full_round';
  stakes: string;
  status: 'pending' | 'active' | 'completed';
  deadline: Date;
  results?: {
    challengerResult: number;
    challengedResult: number;
    winner: string;
  };
}

export function SocialGolfPlatform({
  currentPlayer,
  onChallengeAccept,
  onTournamentJoin
}: {
  currentPlayer: Player;
  onChallengeAccept: (challenge: Challenge) => void;
  onTournamentJoin: (tournament: LiveTournament) => void;
}) {
  const [activeTab, setActiveTab] = useState('tournaments');
  const [liveTournaments, setLiveTournaments] = useState<LiveTournament[]>([]);
  const [activeChallenges, setActiveChallenges] = useState<Challenge[]>([]);
  const [nearbyPlayers, setNearbyPlayers] = useState<Player[]>([]);
  const [globalLeaderboard, setGlobalLeaderboard] = useState<Player[]>([]);
  const [selectedChallenge, setSelectedChallenge] = useState<string | null>(null);
  
  // Mock data initialization
  useEffect(() => {
    // Initialize with mock tournament data
    setLiveTournaments([
      {
        id: '1',
        name: 'Global Sunday Shootout',
        type: 'stroke_play',
        entryFee: 10,
        prizePool: 5000,
        startTime: new Date(Date.now() + 3600000), // 1 hour from now
        duration: 4,
        participants: 247,
        maxParticipants: 500,
        status: 'upcoming',
        leaderboard: []
      },
      {
        id: '2',
        name: 'Closest to Pin Challenge',
        type: 'skins',
        entryFee: 5,
        prizePool: 1250,
        startTime: new Date(Date.now() - 1800000), // Started 30 min ago
        duration: 2,
        participants: 89,
        maxParticipants: 100,
        status: 'live',
        leaderboard: [
          { player: { id: '1', name: 'Tiger_97', avatar: '🐅', handicap: 2, currentScore: -3, holesPlayed: 9, isOnline: true, location: 'Florida, USA' }, score: -3, holes: 9, prize: 500 },
          { player: { id: '2', name: 'RoryFan', avatar: '🇮🇪', handicap: 5, currentScore: -2, holesPlayed: 9, isOnline: true, location: 'Dublin, Ireland' }, score: -2, holes: 9, prize: 300 },
          { player: { id: '3', name: 'GolfNinja', avatar: '🥷', handicap: 8, currentScore: -1, holesPlayed: 9, isOnline: false, location: 'Tokyo, Japan' }, score: -1, holes: 9, prize: 200 }
        ]
      },
      {
        id: '3',
        name: 'Weekend Warriors Match Play',
        type: 'match_play',
        entryFee: 15,
        prizePool: 3000,
        startTime: new Date(Date.now() + 7200000), // 2 hours from now
        duration: 6,
        participants: 32,
        maxParticipants: 64,
        status: 'upcoming',
        leaderboard: []
      }
    ]);
    
    // Initialize challenges
    setActiveChallenges([
      {
        id: '1',
        challenger: { id: '4', name: 'ProShooter', avatar: '🎯', handicap: 3, currentScore: 0, holesPlayed: 0, isOnline: true, location: 'California, USA' },
        challenged: currentPlayer,
        type: 'longest_drive',
        stakes: '$50 - Longest Drive Competition',
        status: 'pending',
        deadline: new Date(Date.now() + 86400000) // 24 hours
      },
      {
        id: '2',
        challenger: { id: '5', name: 'ChipMaster', avatar: '⛳', handicap: 6, currentScore: 0, holesPlayed: 0, isOnline: true, location: 'Scotland, UK' },
        challenged: currentPlayer,
        type: 'closest_pin',
        stakes: 'Bragging Rights + $25',
        status: 'pending',
        deadline: new Date(Date.now() + 172800000) // 48 hours
      }
    ]);
    
    // Initialize nearby players
    setNearbyPlayers([
      { id: '6', name: 'LocalAce', avatar: '🏌️', handicap: 12, currentScore: 0, holesPlayed: 0, isOnline: true, location: '2.3 miles away' },
      { id: '7', name: 'WeekendHero', avatar: '⭐', handicap: 15, currentScore: 0, holesPlayed: 0, isOnline: true, location: '5.7 miles away' },
      { id: '8', name: 'FairwayFinder', avatar: '🎯', handicap: 9, currentScore: 0, holesPlayed: 0, isOnline: false, location: '8.1 miles away' }
    ]);
    
    // Initialize global leaderboard
    setGlobalLeaderboard([
      { id: '9', name: 'WorldChamp', avatar: '👑', handicap: 0, currentScore: 0, holesPlayed: 0, isOnline: true, location: 'Augusta, GA' },
      { id: '10', name: 'TourPro', avatar: '🏆', handicap: 1, currentScore: 0, holesPlayed: 0, isOnline: true, location: 'Pebble Beach, CA' },
      { id: '11', name: 'Scratch_Player', avatar: '💎', handicap: 0, currentScore: 0, holesPlayed: 0, isOnline: false, location: 'St. Andrews, Scotland' }
    ]);
  }, [currentPlayer]);
  
  const challengePlayer = useCallback((targetPlayer: Player, challengeType: Challenge['type']) => {
    const newChallenge: Challenge = {
      id: Date.now().toString(),
      challenger: currentPlayer,
      challenged: targetPlayer,
      type: challengeType,
      stakes: challengeType === 'longest_drive' ? '$25 - Longest Drive' :
              challengeType === 'closest_pin' ? '$25 - Closest to Pin' :
              challengeType === 'most_accurate' ? '$30 - Most Accurate Round' :
              '$50 - Full Round Matchup',
      status: 'pending',
      deadline: new Date(Date.now() + 86400000)
    };
    
    setActiveChallenges(prev => [...prev, newChallenge]);
    
    // Simulate notification to other player
    setTimeout(() => {
      alert(`Challenge sent to ${targetPlayer.name}! They have 24 hours to respond.`);
    }, 500);
  }, [currentPlayer]);
  
  const acceptChallenge = useCallback((challenge: Challenge) => {
    setActiveChallenges(prev => 
      prev.map(c => 
        c.id === challenge.id 
          ? { ...c, status: 'active' as const }
          : c
      )
    );
    onChallengeAccept(challenge);
  }, [onChallengeAccept]);
  
  const joinTournament = useCallback((tournament: LiveTournament) => {
    onTournamentJoin(tournament);
    alert(`Successfully joined ${tournament.name}! Entry fee: $${tournament.entryFee}`);
  }, [onTournamentJoin]);
  
  return (
    <div className="space-y-4">
      {/* Navigation Tabs */}
      <div className="flex space-x-2 overflow-x-auto">
        {[
          { id: 'tournaments', label: 'Live Tournaments', icon: Trophy },
          { id: 'challenges', label: 'Challenges', icon: Sword },
          { id: 'nearby', label: 'Nearby Players', icon: Users },
          { id: 'leaderboard', label: 'Global Leaders', icon: Crown }
        ].map(tab => (
          <Button
            key={tab.id}
            size="sm"
            variant={activeTab === tab.id ? 'default' : 'outline'}
            onClick={() => setActiveTab(tab.id)}
            className="flex items-center space-x-1"
          >
            <tab.icon className="h-4 w-4" />
            <span>{tab.label}</span>
          </Button>
        ))}
      </div>
      
      {/* Live Tournaments */}
      {activeTab === 'tournaments' && (
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center space-x-2">
                <Globe className="h-5 w-5 text-blue-600" />
                <span>Live Global Tournaments</span>
                <Badge variant="outline" className="bg-blue-100 text-blue-800 animate-pulse">
                  {liveTournaments.filter(t => t.status === 'live').length} Live Now
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {liveTournaments.map(tournament => (
                <div key={tournament.id} className="p-4 border rounded-lg">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-semibold text-lg">{tournament.name}</h3>
                      <div className="flex items-center space-x-4 text-sm text-gray-600">
                        <span>Entry: ${tournament.entryFee}</span>
                        <span>Prize: ${tournament.prizePool.toLocaleString()}</span>
                        <span>{tournament.participants}/{tournament.maxParticipants} players</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <Badge 
                        variant="outline" 
                        className={`mb-2 ${
                          tournament.status === 'live' ? 'bg-green-100 text-green-800 animate-pulse' :
                          tournament.status === 'upcoming' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {tournament.status.toUpperCase()}
                      </Badge>
                      <div className="text-xs text-gray-500">
                        {tournament.status === 'upcoming' ? 
                          `Starts in ${Math.round((tournament.startTime.getTime() - Date.now()) / 60000)} min` :
                          `${tournament.duration}h duration`
                        }
                      </div>
                    </div>
                  </div>
                  
                  {/* Tournament Progress */}
                  <div className="mb-3">
                    <div className="flex justify-between text-sm mb-1">
                      <span>Spots Filled</span>
                      <span>{tournament.participants}/{tournament.maxParticipants}</span>
                    </div>
                    <Progress value={(tournament.participants / tournament.maxParticipants) * 100} className="h-2" />
                  </div>
                  
                  {/* Live Leaderboard */}
                  {tournament.status === 'live' && tournament.leaderboard.length > 0 && (
                    <div className="mb-3">
                      <h4 className="font-medium mb-2 flex items-center">
                        <TrendingUp className="h-4 w-4 mr-1" />
                        Live Leaderboard
                      </h4>
                      <div className="space-y-2">
                        {tournament.leaderboard.slice(0, 3).map((entry, index) => (
                          <div key={entry.player.id} className="flex items-center justify-between text-sm">
                            <div className="flex items-center space-x-2">
                              <span className={`font-bold ${
                                index === 0 ? 'text-yellow-600' :
                                index === 1 ? 'text-gray-600' :
                                'text-orange-600'
                              }`}>
                                #{index + 1}
                              </span>
                              <span>{entry.player.avatar}</span>
                              <span>{entry.player.name}</span>
                              <Badge variant="outline" className="text-xs">
                                {entry.score > 0 ? '+' : ''}{entry.score}
                              </Badge>
                            </div>
                            <div className="text-right">
                              <div className="text-xs text-gray-500">{entry.holes}/18 holes</div>
                              {entry.prize && <div className="text-xs font-medium text-green-600">${entry.prize}</div>}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  <div className="flex space-x-2">
                    <Button 
                      className="flex-1"
                      disabled={tournament.status === 'finished' || tournament.participants >= tournament.maxParticipants}
                      onClick={() => joinTournament(tournament)}
                    >
                      <PlayCircle className="mr-2 h-4 w-4" />
                      {tournament.status === 'live' ? 'Join Live' : 'Join Tournament'}
                    </Button>
                    {tournament.status === 'live' && (
                      <Button variant="outline" size="sm">
                        <Timer className="mr-1 h-3 w-3" />
                        Watch Live
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
      
      {/* Challenges */}
      {activeTab === 'challenges' && (
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center space-x-2">
                <Sword className="h-5 w-5 text-red-600" />
                <span>Active Challenges</span>
                <Badge variant="outline" className="bg-red-100 text-red-800">
                  {activeChallenges.filter(c => c.status === 'pending').length} Pending
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {activeChallenges.map(challenge => (
                <div key={challenge.id} className="p-4 border rounded-lg">
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center space-x-3">
                      <span className="text-2xl">{challenge.challenger.avatar}</span>
                      <div>
                        <h3 className="font-semibold">{challenge.challenger.name}</h3>
                        <p className="text-sm text-gray-600">
                          {challenge.type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())} Challenge
                        </p>
                        <p className="text-sm font-medium text-green-600">{challenge.stakes}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <Badge 
                        variant="outline" 
                        className={`mb-1 ${
                          challenge.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                          challenge.status === 'active' ? 'bg-green-100 text-green-800' :
                          'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {challenge.status.toUpperCase()}
                      </Badge>
                      <div className="text-xs text-gray-500">
                        {Math.round((challenge.deadline.getTime() - Date.now()) / 3600000)}h remaining
                      </div>
                    </div>
                  </div>
                  
                  {challenge.status === 'pending' && challenge.challenged.id === currentPlayer.id && (
                    <div className="flex space-x-2">
                      <Button 
                        className="flex-1"
                        onClick={() => acceptChallenge(challenge)}
                      >
                        <Target className="mr-2 h-4 w-4" />
                        Accept Challenge
                      </Button>
                      <Button variant="outline" className="flex-1">
                        Decline
                      </Button>
                    </div>
                  )}
                  
                  {challenge.status === 'active' && (
                    <div className="bg-green-50 p-3 rounded-lg">
                      <p className="text-sm text-green-800 font-medium">
                        Challenge Active! Complete your {challenge.type.replace('_', ' ')} and submit your result.
                      </p>
                      <Button size="sm" className="mt-2">
                        Submit Result
                      </Button>
                    </div>
                  )}
                </div>
              ))}
              
              {activeChallenges.length === 0 && (
                <div className="text-center py-8">
                  <Sword className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">No active challenges</p>
                  <p className="text-sm text-gray-500">Challenge nearby players to start competing!</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
      
      {/* Nearby Players */}
      {activeTab === 'nearby' && (
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center space-x-2">
                <Users className="h-5 w-5 text-green-600" />
                <span>Players Near You</span>
                <Badge variant="outline" className="bg-green-100 text-green-800">
                  {nearbyPlayers.filter(p => p.isOnline).length} Online
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {nearbyPlayers.map(player => (
                <div key={player.id} className="p-4 border rounded-lg">
                  <div className="flex justify-between items-center mb-3">
                    <div className="flex items-center space-x-3">
                      <div className="relative">
                        <span className="text-2xl">{player.avatar}</span>
                        {player.isOnline && (
                          <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
                        )}
                      </div>
                      <div>
                        <h3 className="font-semibold">{player.name}</h3>
                        <p className="text-sm text-gray-600">Handicap: {player.handicap}</p>
                        <p className="text-xs text-gray-500">{player.location}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <Badge variant="outline" className={player.isOnline ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}>
                        {player.isOnline ? 'Online' : 'Offline'}
                      </Badge>
                    </div>
                  </div>
                  
                  {player.isOnline && (
                    <div className="grid grid-cols-2 gap-2">
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => challengePlayer(player, 'longest_drive')}
                      >
                        <Zap className="mr-1 h-3 w-3" />
                        Long Drive
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => challengePlayer(player, 'closest_pin')}
                      >
                        <Target className="mr-1 h-3 w-3" />
                        Closest Pin
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => challengePlayer(player, 'most_accurate')}
                      >
                        <Medal className="mr-1 h-3 w-3" />
                        Accuracy
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => challengePlayer(player, 'full_round')}
                      >
                        <Trophy className="mr-1 h-3 w-3" />
                        Full Round
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
      
      {/* Global Leaderboard */}
      {activeTab === 'leaderboard' && (
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center space-x-2">
                <Crown className="h-5 w-5 text-yellow-600" />
                <span>Global Elite Players</span>
                <Badge variant="outline" className="bg-yellow-100 text-yellow-800">
                  Top Players Worldwide
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {globalLeaderboard.map((player, index) => (
                <div key={player.id} className="p-4 border rounded-lg">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center space-x-3">
                      <span className={`font-bold text-lg ${
                        index === 0 ? 'text-yellow-600' :
                        index === 1 ? 'text-gray-600' :
                        'text-orange-600'
                      }`}>
                        #{index + 1}
                      </span>
                      <div className="relative">
                        <span className="text-2xl">{player.avatar}</span>
                        {player.isOnline && (
                          <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
                        )}
                      </div>
                      <div>
                        <h3 className="font-semibold">{player.name}</h3>
                        <p className="text-sm text-gray-600">Scratch Player (Handicap: {player.handicap})</p>
                        <p className="text-xs text-gray-500">{player.location}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      {player.isOnline && (
                        <Button 
                          size="sm"
                          onClick={() => challengePlayer(player, 'full_round')}
                        >
                          <Sword className="mr-1 h-3 w-3" />
                          Challenge Elite
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}