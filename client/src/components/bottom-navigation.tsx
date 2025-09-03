interface BottomNavigationProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export default function BottomNavigation({ activeTab, onTabChange }: BottomNavigationProps) {
  const tabs = [
    { id: "feed", icon: "fas fa-home", label: "Feed" },
    { id: "ai-caddy", icon: "fas fa-robot", label: "AI Caddy" },
    { id: "players", icon: "fas fa-user-friends", label: "Players" },
    { id: "caddy", icon: "fas fa-user-tie", label: "Caddies" },
    { id: "scorecard", icon: "fas fa-clipboard-list", label: "Score" },
    { id: "tee-times", icon: "fas fa-calendar-alt", label: "Tee Times" },
    { id: "shop", icon: "fas fa-shopping-bag", label: "Shop" },
    { id: "settings", icon: "fas fa-golf-ball", label: "Settings" },
  ];

  return (
    <nav className="bg-card border-t border-border px-2 py-2 flex items-center justify-around">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          className={`flex flex-col items-center py-2 px-1 transition-colors ${
            activeTab === tab.id ? "text-primary" : "text-muted-foreground"
          }`}
          onClick={() => onTabChange(tab.id)}
          data-testid={`tab-${tab.id}`}
        >
          <i className={`${tab.icon} text-xl mb-1`}></i>
          <span className="text-xs">{tab.label}</span>
        </button>
      ))}
    </nav>
  );
}
