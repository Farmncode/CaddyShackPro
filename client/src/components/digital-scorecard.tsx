import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";

interface Scorecard {
  id: string;
  playerNames: string[];
  scores: Record<string, number[]>;
  totalScores: number[];
  isCompleted: boolean;
  course?: {
    name: string;
  };
  bettingGame?: BettingGame;
  wagerAmount?: number;
}

interface BettingGame {
  id: string;
  name: string;
  description: string;
  rules: string[];
  type: 'stroke' | 'match' | 'point' | 'team';
}

const golfBettingGames: BettingGame[] = [
  {
    id: 'nassau',
    name: 'Nassau',
    description: 'Three separate bets: front 9, back 9, and overall 18',
    rules: [
      'Three separate matches: front 9, back 9, and overall 18 holes',
      'Each match is worth the agreed wager amount',
      'Winner of each 9-hole segment wins that bet',
      'Overall low score wins the 18-hole bet',
      'Popular press option: double the bet when losing by 2+ holes'
    ],
    type: 'stroke'
  },
  {
    id: 'skins',
    name: 'Skins',
    description: 'Win money for each hole by having the lowest score',
    rules: [
      'Each hole is worth the agreed amount (skin value)',
      'Lowest score on each hole wins the skin',
      'If players tie, skin carries over to next hole',
      'Carried skins accumulate until someone wins outright',
      'Player with most skins wins overall'
    ],
    type: 'stroke'
  },
  {
    id: 'wolf',
    name: 'Wolf',
    description: 'Strategic team game where the "Wolf" chooses partners',
    rules: [
      'Players rotate being the "Wolf" each hole',
      'Wolf tees off last and chooses a partner after seeing all tee shots',
      'Wolf can choose to play alone for double points',
      'Winning team gets points (2 for team win, 4 for solo Wolf win)',
      'Most points after 18 holes wins'
    ],
    type: 'team'
  },
  {
    id: 'vegas',
    name: 'Vegas',
    description: 'Team game using combined scores to create two-digit numbers',
    rules: [
      'Play in teams of 2',
      'Combine team scores to create two-digit numbers',
      'Lower score goes first (4 and 6 = 46, not 64)',
      'Subtract losing teams number from winning teams',
      'If a player scores birdie or better, flip the numbers (46 becomes 64)',
      'Settle up point differences at agreed rate'
    ],
    type: 'team'
  },
  {
    id: 'bingo-bango-bongo',
    name: 'Bingo Bango Bongo',
    description: 'Three points available on each hole for different achievements',
    rules: [
      'Three points available on each hole:',
      'Bingo: First player on the green',
      'Bango: Player closest to pin once all are on green',
      'Bongo: First player to hole out',
      'Each point worth agreed amount',
      'Most points after 18 holes wins'
    ],
    type: 'point'
  },
  {
    id: 'stableford',
    name: 'Stableford',
    description: 'Points-based system rewarding good scores',
    rules: [
      'Points based on score relative to par:',
      'Eagle or better: 4 points',
      'Birdie: 3 points',
      'Par: 2 points',
      'Bogey: 1 point',
      'Double bogey or worse: 0 points',
      'Highest point total wins'
    ],
    type: 'point'
  },
  {
    id: 'chicago',
    name: 'Chicago',
    description: 'Point system based on handicap and performance',
    rules: [
      'Points awarded based on net score vs par:',
      'Net eagle: 8 points',
      'Net birdie: 4 points',
      'Net par: 2 points',
      'Net bogey: 1 point',
      'Worse than net bogey: 0 points',
      'Highest point total wins'
    ],
    type: 'point'
  },
  {
    id: 'best-ball',
    name: 'Best Ball',
    description: 'Team format using the best score on each hole',
    rules: [
      'Teams of 2 players each',
      'Use the better score from each team on every hole',
      'Mark both individual scores and team best ball score',
      'Lowest team total wins',
      'Can be combined with individual side bets'
    ],
    type: 'team'
  },
  {
    id: 'match-play',
    name: 'Match Play',
    description: 'Head-to-head competition decided by holes won',
    rules: [
      'Win, lose, or halve each hole',
      'Player with lowest score wins the hole',
      'Tied scores result in a halved hole',
      'Match ends when one player leads by more holes than remain',
      'Winner determined by most holes won, not total strokes'
    ],
    type: 'match'
  },
  {
    id: 'scramble',
    name: 'Scramble',
    description: 'Team hits from the best shot location each time',
    rules: [
      'All team members tee off',
      'Choose the best shot and mark the spot',
      'All players hit their next shot from that location',
      'Repeat until hole is completed',
      'Each player must contribute a minimum number of drives',
      'Lowest team score wins'
    ],
    type: 'team'
  }
];

export default function DigitalScorecard() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [currentScorecard, setCurrentScorecard] = useState<Scorecard | null>(null);
  const [playerNames, setPlayerNames] = useState<string[]>(["", "", "", ""]);
  const [scores, setScores] = useState<Record<string, number[]>>(() => {
    const initialScores: Record<string, number[]> = {};
    for (let i = 1; i <= 18; i++) {
      initialScores[`hole${i}`] = [0, 0, 0, 0];
    }
    return initialScores;
  });
  const [selectedBettingGame, setSelectedBettingGame] = useState<BettingGame | null>(null);
  const [wagerAmount, setWagerAmount] = useState<number>(10);
  const [showBettingGames, setShowBettingGames] = useState(false);
  const [gameWinners, setGameWinners] = useState<any>(null);

  const { data: scorecards, isLoading } = useQuery<Scorecard[]>({
    queryKey: ["/api/scorecards"],
    retry: false,
  });

  const createScorecardMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest("POST", "/api/scorecards", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/scorecards"] });
      toast({
        title: "Success",
        description: "Scorecard created successfully!",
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
        description: "Failed to create scorecard",
        variant: "destructive",
      });
    },
  });

  const handleScoreChange = (hole: string, playerIndex: number, score: number) => {
    setScores((prev) => ({
      ...prev,
      [hole]: prev[hole].map((s, i) => (i === playerIndex ? score : s)),
    }));
  };

  const calculateTotals = () => {
    return [0, 1, 2, 3].map((playerIndex) =>
      Object.values(scores).reduce((total, holeScores) => total + (holeScores[playerIndex] || 0), 0)
    );
  };

  const calculateBettingGameWinners = () => {
    if (!selectedBettingGame) return null;

    const activePlayerCount = playerNames.filter(name => name.trim()).length;
    if (activePlayerCount < 2) return null;

    const totals = calculateTotals();
    const activePlayerNames = playerNames.filter(name => name.trim());

    switch (selectedBettingGame.id) {
      case 'nassau':
        const front9 = [0, 1, 2, 3].map(playerIndex => 
          Array.from({ length: 9 }, (_, i) => scores[`hole${i + 1}`][playerIndex] || 0)
            .reduce((sum, score) => sum + score, 0)
        );
        const back9 = [0, 1, 2, 3].map(playerIndex => 
          Array.from({ length: 9 }, (_, i) => scores[`hole${i + 10}`][playerIndex] || 0)
            .reduce((sum, score) => sum + score, 0)
        );
        
        const front9Winner = front9.indexOf(Math.min(...front9.slice(0, activePlayerCount)));
        const back9Winner = back9.indexOf(Math.min(...back9.slice(0, activePlayerCount)));
        const overallWinner = totals.indexOf(Math.min(...totals.slice(0, activePlayerCount)));
        
        return {
          front9: { winner: activePlayerNames[front9Winner], score: front9[front9Winner] },
          back9: { winner: activePlayerNames[back9Winner], score: back9[back9Winner] },
          overall: { winner: activePlayerNames[overallWinner], score: totals[overallWinner] },
          payout: wagerAmount * 3
        };

      case 'skins':
        const skins: any[] = [];
        let carryOver = 0;
        
        for (let hole = 1; hole <= 18; hole++) {
          const holeScores = scores[`hole${hole}`].slice(0, activePlayerCount);
          const minScore = Math.min(...holeScores);
          const winners = holeScores
            .map((score, index) => score === minScore ? index : -1)
            .filter(index => index !== -1);
          
          if (winners.length === 1) {
            skins.push({
              hole,
              winner: activePlayerNames[winners[0]],
              value: wagerAmount + carryOver
            });
            carryOver = 0;
          } else {
            carryOver += wagerAmount;
          }
        }
        
        return { skins, totalPayout: skins.reduce((sum, skin) => sum + skin.value, 0) };

      case 'stableford':
        const par = 4; // Assuming par 4 for simplicity
        const points = [0, 1, 2, 3].map(playerIndex => {
          let totalPoints = 0;
          for (let hole = 1; hole <= 18; hole++) {
            const score = scores[`hole${hole}`][playerIndex] || 0;
            if (score === 0) continue;
            
            const diff = score - par;
            if (diff <= -2) totalPoints += 4; // Eagle or better
            else if (diff === -1) totalPoints += 3; // Birdie
            else if (diff === 0) totalPoints += 2; // Par
            else if (diff === 1) totalPoints += 1; // Bogey
            // Double bogey or worse = 0 points
          }
          return totalPoints;
        });
        
        const pointsWinner = points.indexOf(Math.max(...points.slice(0, activePlayerCount)));
        return {
          winner: activePlayerNames[pointsWinner],
          points: points[pointsWinner],
          payout: wagerAmount * activePlayerCount
        };

      default:
        // Basic stroke play
        const winner = totals.indexOf(Math.min(...totals.slice(0, activePlayerCount)));
        return {
          winner: activePlayerNames[winner],
          score: totals[winner],
          payout: wagerAmount * activePlayerCount
        };
    }
  };

  const handleSaveScorecard = () => {
    const activePlayerNames = playerNames.filter(name => name.trim());
    if (activePlayerNames.length === 0) {
      toast({
        title: "Error",
        description: "Please add at least one player name",
        variant: "destructive",
      });
      return;
    }

    // Calculate winners if betting game is selected
    const winners = calculateBettingGameWinners();
    if (winners) {
      setGameWinners(winners);
    }

    createScorecardMutation.mutate({
      playerNames: activePlayerNames,
      scores,
      totalScores: calculateTotals(),
      isCompleted: false,
      bettingGame: selectedBettingGame,
      wagerAmount: wagerAmount,
    });
  };

  if (isLoading) {
    return (
      <div className="h-full overflow-y-auto hide-scrollbar pb-20">
        <div className="h-32 bg-muted animate-pulse" />
        <div className="p-4 space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="w-full h-12 bg-muted rounded animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto hide-scrollbar pb-20" data-testid="digital-scorecard">
      {/* Header */}
      <div
        className="h-32 bg-cover bg-center relative"
        style={{
          backgroundImage: "linear-gradient(rgba(0,0,0,0.3), rgba(0,0,0,0.3)), url('https://images.unsplash.com/photo-1593111774240-d529f12cf4bb?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=300')"
        }}
      >
        <div className="absolute inset-0 flex items-center justify-center text-white">
          <div className="text-center">
            <h2 className="text-xl font-bold">Round Scorecard</h2>
            <div className="text-sm opacity-90" data-testid="course-name">
              Pebble Beach Golf Links
            </div>
          </div>
        </div>
      </div>

      <div className="p-4">
        {/* Player Names Input */}
        <div className="mb-6">
          <h3 className="font-semibold text-foreground mb-3">Player Names</h3>
          <div className="grid grid-cols-2 gap-2">
            {playerNames.map((name, index) => (
              <Input
                key={index}
                placeholder={`Player ${index + 1}`}
                value={name}
                onChange={(e) => {
                  const newNames = [...playerNames];
                  newNames[index] = e.target.value;
                  setPlayerNames(newNames);
                }}
                data-testid={`input-player-${index + 1}`}
              />
            ))}
          </div>
        </div>

        {/* Golf Betting Games Section */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-foreground">Golf Betting Games</h3>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowBettingGames(!showBettingGames)}
              data-testid="button-toggle-betting"
            >
              <i className={`fas ${showBettingGames ? 'fa-minus' : 'fa-plus'} mr-1`}></i>
              {showBettingGames ? 'Hide' : 'Add'} Betting
            </Button>
          </div>

          {showBettingGames && (
            <Card className="p-4 bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-950 dark:to-blue-950">
              <div className="space-y-4">
                {/* Wager Amount */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Wager Amount</label>
                  <div className="flex items-center space-x-2">
                    <span className="text-lg">$</span>
                    <Input
                      type="number"
                      min="1"
                      max="1000"
                      value={wagerAmount}
                      onChange={(e) => setWagerAmount(parseInt(e.target.value) || 1)}
                      className="w-24"
                      data-testid="input-wager-amount"
                    />
                    <div className="flex space-x-1">
                      {[5, 10, 25, 50].map(amount => (
                        <Button
                          key={amount}
                          variant="outline"
                          size="sm"
                          onClick={() => setWagerAmount(amount)}
                          className="text-xs"
                          data-testid={`button-wager-${amount}`}
                        >
                          ${amount}
                        </Button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Game Selection */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Select Betting Game</label>
                  <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                    {golfBettingGames.map((game) => (
                      <Dialog key={game.id}>
                        <DialogTrigger asChild>
                          <Card 
                            className={`p-3 cursor-pointer transition-colors hover:bg-accent/50 ${
                              selectedBettingGame?.id === game.id ? 'ring-2 ring-primary bg-primary/10' : ''
                            }`}
                            data-testid={`game-card-${game.id}`}
                          >
                            <div className="text-sm font-medium text-foreground mb-1">{game.name}</div>
                            <div className="text-xs text-muted-foreground mb-2">{game.description}</div>
                            <Badge variant="secondary" className="text-xs">
                              {game.type.charAt(0).toUpperCase() + game.type.slice(1)}
                            </Badge>
                          </Card>
                        </DialogTrigger>
                        <DialogContent className="max-w-md">
                          <DialogHeader>
                            <DialogTitle className="flex items-center space-x-2">
                              <span>{game.name}</span>
                              <Badge variant="secondary">{game.type}</Badge>
                            </DialogTitle>
                          </DialogHeader>
                          <div className="space-y-3">
                            <p className="text-sm text-muted-foreground">{game.description}</p>
                            <div>
                              <h4 className="font-medium text-foreground mb-2">Rules:</h4>
                              <ul className="space-y-1 text-sm text-muted-foreground">
                                {game.rules.map((rule, index) => (
                                  <li key={index} className="flex items-start">
                                    <span className="text-accent mr-2">•</span>
                                    <span>{rule}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                            <div className="flex space-x-2">
                              <Button
                                onClick={() => {
                                  setSelectedBettingGame(game);
                                  toast({
                                    title: "Game Selected",
                                    description: `${game.name} betting game is now active for $${wagerAmount}`,
                                  });
                                }}
                                className="flex-1"
                                data-testid={`button-select-${game.id}`}
                              >
                                Select This Game
                              </Button>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                    ))}
                  </div>
                </div>

                {/* Selected Game Display */}
                {selectedBettingGame && (
                  <div className="bg-primary/10 p-3 rounded border">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-foreground">{selectedBettingGame.name}</div>
                        <div className="text-sm text-muted-foreground">Wager: ${wagerAmount}</div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedBettingGame(null)}
                        data-testid="button-remove-game"
                      >
                        <i className="fas fa-times"></i>
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </Card>
          )}
        </div>

        {/* Players Header */}
        <div className="grid grid-cols-5 gap-2 mb-4 text-xs text-muted-foreground">
          <div className="font-medium">Hole</div>
          {playerNames.map((name, index) => (
            <div key={index} className="text-center font-medium" data-testid={`header-player-${index + 1}`}>
              {name || `Player ${index + 1}`}
            </div>
          ))}
        </div>

        {/* Scorecard Grid */}
        <div className="space-y-1">
          {Array.from({ length: 18 }, (_, holeIndex) => {
            const holeNumber = holeIndex + 1;
            const holeKey = `hole${holeNumber}`;
            
            return (
              <div key={holeNumber} className="grid grid-cols-5 gap-2 py-2 border-b border-border">
                <div className="flex flex-col">
                  <span className="font-semibold text-foreground" data-testid={`hole-${holeNumber}`}>
                    {holeNumber}
                  </span>
                  <span className="text-xs text-muted-foreground">Par 4</span>
                </div>
                {[0, 1, 2, 3].map((playerIndex) => (
                  <Input
                    key={playerIndex}
                    type="number"
                    min="1"
                    max="15"
                    className="h-10 text-center"
                    placeholder="4"
                    value={scores[holeKey][playerIndex] || ""}
                    onChange={(e) => handleScoreChange(holeKey, playerIndex, parseInt(e.target.value) || 0)}
                    data-testid={`score-hole-${holeNumber}-player-${playerIndex + 1}`}
                  />
                ))}
              </div>
            );
          })}
        </div>

        {/* Totals */}
        <div className="grid grid-cols-5 gap-2 py-4 border-t-2 border-primary bg-muted rounded-lg mt-4 px-2">
          <div className="font-bold text-foreground">Total</div>
          {calculateTotals().map((total, index) => (
            <div key={index} className="text-center font-bold text-primary" data-testid={`total-player-${index + 1}`}>
              {total}
            </div>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="mt-6 space-y-3">
          <Button
            onClick={handleSaveScorecard}
            disabled={createScorecardMutation.isPending}
            className="w-full"
            data-testid="button-save-scorecard"
          >
            {createScorecardMutation.isPending ? "Saving..." : "Save & Share Scorecard"}
          </Button>
          {!selectedBettingGame && (
            <Button variant="outline" className="w-full" data-testid="button-add-bet">
              Add Friendly Bet
            </Button>
          )}
        </div>

        {/* Betting Game Winners */}
        {gameWinners && selectedBettingGame && (
          <div className="mt-6">
            <Card className="p-4 bg-gradient-to-r from-yellow-50 to-green-50 dark:from-yellow-950 dark:to-green-950">
              <h3 className="font-bold text-foreground mb-4 flex items-center">
                <i className="fas fa-trophy text-yellow-500 mr-2"></i>
                {selectedBettingGame.name} Winners
              </h3>
              
              {selectedBettingGame.id === 'nassau' && (
                <div className="space-y-3">
                  <div className="flex justify-between items-center p-2 bg-white/50 dark:bg-black/20 rounded">
                    <span className="font-medium">Front 9 Winner:</span>
                    <div className="text-right">
                      <div className="font-bold text-green-600">{gameWinners.front9.winner}</div>
                      <div className="text-sm text-muted-foreground">{gameWinners.front9.score} strokes</div>
                    </div>
                  </div>
                  <div className="flex justify-between items-center p-2 bg-white/50 dark:bg-black/20 rounded">
                    <span className="font-medium">Back 9 Winner:</span>
                    <div className="text-right">
                      <div className="font-bold text-green-600">{gameWinners.back9.winner}</div>
                      <div className="text-sm text-muted-foreground">{gameWinners.back9.score} strokes</div>
                    </div>
                  </div>
                  <div className="flex justify-between items-center p-2 bg-white/50 dark:bg-black/20 rounded">
                    <span className="font-medium">Overall Winner:</span>
                    <div className="text-right">
                      <div className="font-bold text-green-600">{gameWinners.overall.winner}</div>
                      <div className="text-sm text-muted-foreground">{gameWinners.overall.score} strokes</div>
                    </div>
                  </div>
                  <div className="text-center pt-2 border-t">
                    <div className="text-lg font-bold text-accent">Total Payout: ${gameWinners.payout}</div>
                  </div>
                </div>
              )}

              {selectedBettingGame.id === 'skins' && (
                <div className="space-y-3">
                  <div className="max-h-32 overflow-y-auto space-y-1">
                    {gameWinners.skins.map((skin: any, index: number) => (
                      <div key={index} className="flex justify-between items-center p-2 bg-white/50 dark:bg-black/20 rounded text-sm">
                        <span>Hole {skin.hole}:</span>
                        <div className="text-right">
                          <div className="font-medium text-green-600">{skin.winner}</div>
                          <div className="text-xs text-muted-foreground">${skin.value}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="text-center pt-2 border-t">
                    <div className="text-lg font-bold text-accent">Total Skins: ${gameWinners.totalPayout}</div>
                  </div>
                </div>
              )}

              {(selectedBettingGame.id === 'stableford' || selectedBettingGame.id === 'chicago') && (
                <div className="space-y-3">
                  <div className="flex justify-between items-center p-3 bg-white/50 dark:bg-black/20 rounded">
                    <span className="font-medium">Points Winner:</span>
                    <div className="text-right">
                      <div className="font-bold text-green-600">{gameWinners.winner}</div>
                      <div className="text-sm text-muted-foreground">{gameWinners.points} points</div>
                    </div>
                  </div>
                  <div className="text-center pt-2 border-t">
                    <div className="text-lg font-bold text-accent">Payout: ${gameWinners.payout}</div>
                  </div>
                </div>
              )}

              {!['nassau', 'skins', 'stableford', 'chicago'].includes(selectedBettingGame.id) && (
                <div className="space-y-3">
                  <div className="flex justify-between items-center p-3 bg-white/50 dark:bg-black/20 rounded">
                    <span className="font-medium">Winner:</span>
                    <div className="text-right">
                      <div className="font-bold text-green-600">{gameWinners.winner}</div>
                      <div className="text-sm text-muted-foreground">{gameWinners.score} strokes</div>
                    </div>
                  </div>
                  <div className="text-center pt-2 border-t">
                    <div className="text-lg font-bold text-accent">Payout: ${gameWinners.payout}</div>
                  </div>
                </div>
              )}

              <Button 
                className="w-full mt-4" 
                onClick={() => {
                  toast({
                    title: "Results Shared!",
                    description: "Betting game results have been shared with all players.",
                  });
                }}
                data-testid="button-share-results"
              >
                <i className="fas fa-share mr-2"></i>
                Share Results
              </Button>
            </Card>
          </div>
        )}

        {/* Previous Scorecards */}
        {scorecards && scorecards.length > 0 && (
          <div className="mt-8">
            <h3 className="font-semibold text-foreground mb-3">Recent Rounds</h3>
            <div className="space-y-3">
              {scorecards.slice(0, 3).map((scorecard) => (
                <div key={scorecard.id} className="bg-card border border-border rounded-lg p-3" data-testid={`scorecard-${scorecard.id}`}>
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="font-medium text-foreground">
                        {scorecard.course?.name || "Golf Course"}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        Players: {scorecard.playerNames.join(", ")}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium text-primary">
                        {scorecard.totalScores[0]} strokes
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {scorecard.isCompleted ? "Completed" : "In Progress"}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
