import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
}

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

    createScorecardMutation.mutate({
      playerNames: activePlayerNames,
      scores,
      totalScores: calculateTotals(),
      isCompleted: false,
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
          <Button variant="outline" className="w-full" data-testid="button-add-bet">
            Add Friendly Bet
          </Button>
        </div>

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
