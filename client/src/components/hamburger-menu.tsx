import { useState } from "react";
import { Button } from "@/components/ui/button";

interface HamburgerMenuProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export default function HamburgerMenu({ activeTab, onTabChange }: HamburgerMenuProps) {
  const [isOpen, setIsOpen] = useState(false);

  const tabs = [
    { id: "feed", icon: "fas fa-home", label: "Social Feed" },
    { id: "ai-caddy", icon: "fas fa-robot", label: "AI Caddy" },
    { id: "players", icon: "fas fa-user-friends", label: "Players" },
    { id: "caddy", icon: "fas fa-user-tie", label: "Caddies" },
    { id: "scorecard", icon: "fas fa-clipboard-list", label: "Scorecard" },
    { id: "ball-tracer", icon: "fas fa-video", label: "Ball Tracer" },
    { id: "tee-times", icon: "fas fa-calendar-alt", label: "Tee Times" },
    { id: "course-gps", icon: "fas fa-map-pin", label: "Course GPS" },
    { id: "music", icon: "fas fa-music", label: "YouTube Music" },
    { id: "shop", icon: "fas fa-shopping-bag", label: "Pro Shop" },
    { id: "ai-coach", icon: "fas fa-graduation-cap", label: "AI Coach" },
    { id: "weather-sim", icon: "fas fa-cloud-sun", label: "Weather Sim" },
    { id: "multiplayer", icon: "fas fa-users", label: "Multiplayer" },
    { id: "biomechanics", icon: "fas fa-running", label: "Biomechanics" },
    { id: "settings", icon: "fas fa-cog", label: "Settings" },
  ];

  const handleTabChange = (tabId: string) => {
    onTabChange(tabId);
    setIsOpen(false);
  };

  const currentTab = tabs.find(tab => tab.id === activeTab);

  return (
    <>
      {/* Hamburger Menu Button */}
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 hover:bg-accent border border-border"
        data-testid="button-menu"
      >
        <i className={`fas ${isOpen ? 'fa-times' : 'fa-bars'} text-lg text-foreground`}></i>
      </Button>

      {/* Menu Overlay */}
      {isOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/50 z-40"
            onClick={() => setIsOpen(false)}
            data-testid="menu-backdrop"
          />
          
          {/* Menu Panel */}
          <div className="fixed top-0 left-0 w-80 h-full bg-card border-r border-border z-50 shadow-xl">
            {/* Menu Header */}
            <div className="bg-primary text-primary-foreground px-6 py-4 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <i className="fas fa-golf-ball text-2xl"></i>
                <div>
                  <div className="font-bold text-lg">CaddyShack</div>
                  <div className="text-xs opacity-90">Golf Platform</div>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsOpen(false)}
                className="text-primary-foreground hover:bg-primary-foreground/20 p-2"
                data-testid="button-close-menu"
              >
                <i className="fas fa-times"></i>
              </Button>
            </div>

            {/* Current Page Indicator */}
            <div className="px-6 py-3 bg-accent/50 border-b border-border">
              <div className="flex items-center space-x-2 text-sm">
                <i className={`${currentTab?.icon} text-accent-foreground`}></i>
                <span className="text-accent-foreground font-medium">{currentTab?.label}</span>
              </div>
            </div>

            {/* Menu Items */}
            <div className="py-2">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  className={`w-full flex items-center space-x-4 px-6 py-4 text-left transition-colors hover:bg-accent/50 ${
                    activeTab === tab.id 
                      ? "bg-primary/10 text-primary border-r-4 border-primary" 
                      : "text-foreground"
                  }`}
                  onClick={() => handleTabChange(tab.id)}
                  data-testid={`menu-item-${tab.id}`}
                >
                  <i className={`${tab.icon} text-xl w-6 text-center`}></i>
                  <span className="font-medium">{tab.label}</span>
                  {activeTab === tab.id && (
                    <div className="ml-auto">
                      <i className="fas fa-check text-primary text-sm"></i>
                    </div>
                  )}
                </button>
              ))}
            </div>

            {/* Menu Footer */}
            <div className="absolute bottom-0 left-0 right-0 p-6 bg-muted/30 border-t border-border">
              <div className="text-center">
                <div className="text-sm font-medium text-muted-foreground">PRO Subscription</div>
                <div className="text-xs text-muted-foreground mt-1">$4.99/month • All features unlocked</div>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}