import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import { ThemeProvider } from "@/hooks/useTheme";
import { Suspense, lazy } from "react";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Home from "@/pages/home";
import BallTracerPage from "@/pages/ball-tracer-page";
import GolfFeed from "@/pages/golf-feed";
import AICaddyPage from "@/pages/ai-caddy-page";
import TeeTimes from "@/pages/tee-times";
import Scorecard from "@/pages/scorecard";
import CreatePost from "@/pages/create-post";
import Profile from "@/pages/profile";
import ProShop from "@/pages/pro-shop";
import AIGolfRevolution from "@/pages/ai-golf-revolution";
import Weather from "@/pages/weather";
import Settings from "@/pages/settings";
import CourseSearch from "@/pages/course-search";
import InviteFriends from "@/pages/invite-friends";
import ActiveRound from "@/pages/active-round";
import CaddyMarketplace from "@/pages/caddy-marketplace";
import MusicSettings from "@/pages/music-settings";
import CommentatorSettings from "@/pages/commentator-settings";
import BecomeCaddy from "@/pages/become-caddy";
import WhosPlaying from "@/pages/whos-playing";
import CourseManagement from "@/pages/course-management";
import LiveGPSCaddy from "@/pages/live-gps-caddy";
import ADMDashboard from "@/pages/ADMDashboard";
import SystemDashboard from "@/pages/SystemDashboard";
import OnCourseOrdering from "@/pages/on-course-ordering";
import AICoach from "@/pages/ai-coach";
import Messages from "@/pages/messages";

// Lazy load 3D/AR/WebGL components to prevent startup crashes
const VirtualGolf = lazy(() => import("@/pages/virtual-golf"));
const ARGolf = lazy(() => import("@/pages/ar-golf"));
const WeatherSimulation = lazy(() => import("@/pages/weather-sim"));
const MultiplayerGolf = lazy(() => import("@/pages/multiplayer-golf"));
const BiomechanicsAnalysis = lazy(() => import("@/pages/biomechanics"));

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <Switch>
      {!isAuthenticated ? (
        <>
          <Route path="/" component={Landing} />
          <Route component={Landing} />
        </>
      ) : (
        <>
          <Route path="/" component={GolfFeed} />
          <Route path="/home" component={Home} />
          <Route path="/ai-caddy" component={AICaddyPage} />
          <Route path="/tee-times" component={TeeTimes} />
          <Route path="/scorecard" component={Scorecard} />
          <Route path="/create-post" component={CreatePost} />
          <Route path="/profile" component={Profile} />
          <Route path="/pro-shop" component={ProShop} />
          <Route path="/ball-tracer" component={BallTracerPage} />
          <Route path="/ai-features" component={AIGolfRevolution} />
          <Route path="/weather" component={Weather} />
          <Route path="/settings" component={Settings} />
          <Route path="/course-search" component={CourseSearch} />
          <Route path="/invite-friends" component={InviteFriends} />
          <Route path="/active-round" component={ActiveRound} />
          <Route path="/caddy-marketplace" component={CaddyMarketplace} />
          <Route path="/music-settings" component={MusicSettings} />
          <Route path="/commentator-settings" component={CommentatorSettings} />
          <Route path="/become-caddy" component={BecomeCaddy} />
          <Route path="/whos-playing" component={WhosPlaying} />
          <Route path="/course-management" component={CourseManagement} />
          <Route path="/live-gps-caddy" component={LiveGPSCaddy} />
          <Route path="/on-course-ordering" component={OnCourseOrdering} />
          <Route path="/virtual-golf" component={VirtualGolf} />
          <Route path="/ar-golf" component={ARGolf} />
          <Route path="/ai-coach" component={AICoach} />
          <Route path="/weather-sim" component={WeatherSimulation} />
          <Route path="/multiplayer" component={MultiplayerGolf} />
          <Route path="/biomechanics" component={BiomechanicsAnalysis} />
          <Route path="/adm-dashboard" component={ADMDashboard} />
          <Route path="/system-dashboard" component={SystemDashboard} />
          <Route path="/messages" component={Messages} />
          <Route path="/messages/:conversationId" component={Messages} />
          <Route component={NotFound} />
        </>
      )}
    </Switch>
  );
}

function App() {
  console.log("App component rendering");
  return (
    <div style={{ padding: "20px", background: "white", color: "black" }}>
      <h1>Hello - React is mounting!</h1>
      <p>This confirms React is working</p>
    </div>
  );
  
  // Temporarily commented out to test mounting
  /*
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <Toaster />
          <Suspense fallback={<div data-testid="status-loading-app">Loading...</div>}>
            <Router />
          </Suspense>
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
  */
}

export default App;
