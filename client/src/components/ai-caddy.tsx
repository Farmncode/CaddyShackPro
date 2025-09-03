import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const mockRecommendations = [
  {
    id: "1",
    type: "club",
    title: "Club Recommendation",
    content: "Based on wind conditions and your average 7-iron distance, I recommend using a 6-iron for this shot. Aim 5 yards left of pin to account for wind.",
    tags: ["6-Iron", "Aim Left"],
  },
  {
    id: "2",
    type: "performance",
    title: "Performance Insight",
    content: "Your putting has improved 15% this round. Keep focusing on the follow-through we practiced.",
    improvement: "+15% Putting",
  },
];

export default function AICaddy() {
  const [isListening, setIsListening] = useState(false);

  const handleVoiceCommand = () => {
    setIsListening(!isListening);
    // Mock voice interaction
    setTimeout(() => setIsListening(false), 3000);
  };

  return (
    <div className="h-full flex flex-col" data-testid="ai-caddy">
      {/* AI Caddy Header */}
      <div className="p-4 border-b border-border">
        <div
          className="bg-cover bg-center h-32 rounded-lg mb-4"
          style={{
            backgroundImage: "url('https://images.unsplash.com/photo-1506905925346-21bda4d32df4?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&h=300')"
          }}
        />
        <div className="text-center">
          <h2 className="text-xl font-bold text-foreground mb-2">AI Caddy Assistant</h2>
          <div className="flex items-center justify-center space-x-2 text-sm text-muted-foreground">
            <i className="fas fa-map-marker-alt"></i>
            <span data-testid="current-location">Pebble Beach - Hole 7</span>
          </div>
        </div>
      </div>

      {/* Current Conditions */}
      <div className="p-4 border-b border-border bg-muted">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <i className="fas fa-wind text-primary mb-1"></i>
            <div className="text-xs text-muted-foreground">Wind</div>
            <div className="font-semibold text-foreground" data-testid="weather-wind">8mph SW</div>
          </div>
          <div>
            <i className="fas fa-thermometer-half text-primary mb-1"></i>
            <div className="text-xs text-muted-foreground">Temp</div>
            <div className="font-semibold text-foreground" data-testid="weather-temp">72°F</div>
          </div>
          <div>
            <i className="fas fa-bullseye text-primary mb-1"></i>
            <div className="text-xs text-muted-foreground">Pin</div>
            <div className="font-semibold text-foreground" data-testid="pin-distance">147 yds</div>
          </div>
        </div>
      </div>

      {/* AI Recommendations */}
      <div className="flex-1 overflow-y-auto hide-scrollbar p-4 space-y-4">
        {mockRecommendations.map((recommendation) => (
          <Card key={recommendation.id} className="p-4" data-testid={`recommendation-${recommendation.id}`}>
            <div className="flex items-start space-x-3">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                recommendation.type === "club" ? "bg-primary" : "bg-secondary"
              }`}>
                <i className={`fas ${
                  recommendation.type === "club" ? "fa-robot text-primary-foreground" : "fa-chart-line text-secondary-foreground"
                }`}></i>
              </div>
              <div className="flex-1">
                <div className="text-sm font-medium text-foreground mb-1">
                  {recommendation.title}
                </div>
                <div className="text-sm text-muted-foreground mb-3">
                  {recommendation.content}
                </div>
                {recommendation.tags && (
                  <div className="flex space-x-2">
                    {recommendation.tags.map((tag, index) => (
                      <span
                        key={index}
                        className="text-xs bg-accent/20 text-accent-foreground px-2 py-1 rounded"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
                {recommendation.improvement && (
                  <div className="flex items-center text-xs text-green-600">
                    <i className="fas fa-arrow-up mr-1"></i>
                    <span>{recommendation.improvement}</span>
                  </div>
                )}
              </div>
            </div>
          </Card>
        ))}

        {/* Voice Interaction */}
        <Card className="p-4">
          <div className="text-center">
            <Button
              onClick={handleVoiceCommand}
              className={`w-16 h-16 rounded-full mb-3 mx-auto ${
                isListening 
                  ? "bg-red-500 hover:bg-red-600 text-white animate-pulse" 
                  : "bg-primary hover:bg-primary/90"
              }`}
              data-testid="button-voice-command"
            >
              <i className={`fas ${isListening ? "fa-stop" : "fa-microphone"} text-xl`}></i>
            </Button>
            <div className="text-sm text-muted-foreground">
              {isListening ? "Listening..." : "Tap to ask your AI Caddy"}
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              "What club should I use?" or "Show me the green layout"
            </div>
          </div>
        </Card>

        {/* AR Features */}
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="font-medium text-foreground">AR Features</span>
            <i className="fas fa-magic text-accent"></i>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Button
              variant="outline"
              className="p-3 h-auto flex-col"
              data-testid="button-shot-tracer"
            >
              <i className="fas fa-eye text-primary mb-2"></i>
              <div className="text-xs">Shot Tracer</div>
            </Button>
            <Button
              variant="outline"
              className="p-3 h-auto flex-col"
              data-testid="button-putt-line"
            >
              <i className="fas fa-route text-primary mb-2"></i>
              <div className="text-xs">Putt Line</div>
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
