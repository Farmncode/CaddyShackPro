import { useState } from "react";
import HamburgerMenu from "@/components/hamburger-menu";
import SocialFeed from "@/components/social-feed";
import AICaddy from "@/components/ai-caddy";
import PlayerDiscovery from "@/components/player-discovery";
import CaddyMarketplace from "@/components/caddy-marketplace";
import DigitalScorecard from "@/components/digital-scorecard";
import TeeTimeBooking from "@/components/tee-time-booking";
import ProShop from "@/components/pro-shop";
import Settings from "@/components/settings";
import { BallTracer } from "@/components/ball-tracer";
import MusicSettings from "@/pages/music-settings";

export default function Home() {
  const [activeTab, setActiveTab] = useState("feed");

  const renderTabContent = () => {
    switch (activeTab) {
      case "feed":
        return <SocialFeed />;
      case "ai-caddy":
        return <AICaddy />;
      case "players":
        return <PlayerDiscovery />;
      case "caddy":
        return <CaddyMarketplace />;
      case "scorecard":
        return <DigitalScorecard />;
      case "tee-times":
        return <TeeTimeBooking />;
      case "music":
        return <MusicSettings />;
      case "course-gps":
        window.location.href = '/course-management';
        return null;
      case "shop":
        return <ProShop />;
      case "ball-tracer":
        return <BallTracer />;
      case "ai-coach":
        window.location.href = '/ai-coach';
        return null;
      case "weather-sim":
        window.location.href = '/weather-sim';
        return null;
      case "multiplayer":
        window.location.href = '/multiplayer';
        return null;
      case "biomechanics":
        window.location.href = '/biomechanics';
        return null;
      case "settings":
        return <Settings />;
      default:
        return <SocialFeed />;
    }
  };

  return (
    <div className="h-screen flex flex-col max-w-md mx-auto bg-background border-x border-border">
      {/* Header */}
      <header className="bg-card border-b border-border px-4 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <HamburgerMenu activeTab={activeTab} onTabChange={setActiveTab} />
          <div className="flex items-center space-x-2">
            <i className="fas fa-golf-ball text-primary text-xl" data-testid="icon-logo"></i>
            <span className="text-lg font-bold text-foreground">CaddyShack</span>
            <span className="text-xs bg-accent text-accent-foreground px-2 py-0.5 rounded-full font-medium">PRO</span>
          </div>
        </div>
        <div className="flex items-center space-x-4">
          <i className="fas fa-bell text-muted-foreground text-lg" data-testid="button-notifications"></i>
          <i className="fas fa-comment text-muted-foreground text-lg" data-testid="button-messages"></i>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 overflow-hidden">
        {renderTabContent()}
      </div>

      {/* Floating Action Button */}
      <div className="fixed bottom-4 right-4 z-10">
        <button 
          className="w-14 h-14 bg-primary text-primary-foreground rounded-full shadow-lg flex items-center justify-center hover:bg-primary/90 transition-colors"
          data-testid="button-quick-post"
        >
          <i className="fas fa-plus text-lg"></i>
        </button>
      </div>
    </div>
  );
}
