import { GameProvider, useGame } from "./context/GameContext";
import { OnboardingScreen } from "./screens/OnboardingScreen";
import { KingdomMapScreen } from "./screens/KingdomMapScreen";
import { QuestScreen } from "./screens/QuestScreen";
import { FeedbackScreen } from "./screens/FeedbackScreen";
import { FundManagerScreen } from "./screens/FundManagerScreen";
import { BossBattleScreen } from "./screens/BossBattleScreen";
import { KingdomDashboardScreen } from "./screens/KingdomDashboardScreen";
import { EventScreen } from "./screens/EventScreen";
import { ConsequenceScreen } from "./screens/ConsequenceScreen";
import { StrategyScoreScreen } from "./screens/StrategyScoreScreen";
import { JournalScreen } from "./screens/JournalScreen";
import { KingdomCompleteScreen } from "./screens/KingdomCompleteScreen";
import { SwipeEventScreen } from "./screens/SwipeEventScreen";
import { CashflowQuestScreen } from "./screens/CashflowQuestScreen";
import { AllocationChallengeScreen } from "./screens/AllocationChallengeScreen";
import { DialogueSceneScreen } from "./screens/DialogueSceneScreen";
import { Phase1DemoScreen } from "./screens/Phase1DemoScreen";
import { Phase2DemoScreen } from "./screens/Phase2DemoScreen";
import { Phase3DemoScreen } from "./screens/Phase3DemoScreen";
import { Phase4DemoScreen } from "./screens/Phase4DemoScreen";
import { Phase5DemoScreen } from "./screens/Phase5DemoScreen";
import { WeeklyBriefingDemoScreen } from "./screens/WeeklyBriefingDemoScreen";
import { AdvisorCollectionScreen } from "./screens/AdvisorCollectionScreen";
import { WardrobeScreen } from "./screens/WardrobeScreen";
import { CoinCatcherScreen } from "./screens/CoinCatcherScreen";
import { BossEncounterScreen } from "./screens/BossEncounterScreen";
import { BuildKingdomScreen } from "./screens/BuildKingdomScreen";
import { TutorialScreen } from "./screens/TutorialScreen";
import { SettingsScreen } from "./screens/SettingsScreen";
import { SkipToMain } from "./components/SkipToMain";
import { CoinAwardToast } from "./components/CoinAwardToast";
import { KingdomUpgradeRevealHost } from "./components/KingdomUpgradeRevealHost";

function GameRouter() {
  const { state } = useGame();

  switch (state.currentScreen) {
    case "onboarding":
      return <OnboardingScreen />;
    case "dashboard":
      return <KingdomDashboardScreen />;
    case "event":
      return <EventScreen />;
    case "consequence":
      return <ConsequenceScreen />;
    case "strategyScore":
      return <StrategyScoreScreen />;
    case "journal":
      return <JournalScreen />;
    case "kingdom":
      return <KingdomMapScreen />;
    case "quest":
      return <QuestScreen />;
    case "feedback":
      return <FeedbackScreen />;
    case "fundManager":
      return <FundManagerScreen />;
    case "bossBattle":
      return <BossBattleScreen />;
    case "kingdomComplete":
      return <KingdomCompleteScreen />;
    case "swipeEvent":
      return <SwipeEventScreen />;
    case "cashflowQuest":
      return <CashflowQuestScreen />;
    case "allocationChallenge":
      return <AllocationChallengeScreen />;
    case "dialogueScene":
      return <DialogueSceneScreen />;
    case "advisorCollection":
      return <AdvisorCollectionScreen />;
    case "wardrobe":
      return <WardrobeScreen />;
    case "coinCatcher":
      return <CoinCatcherScreen />;
    case "bossEncounter":
      return <BossEncounterScreen />;
    case "buildKingdom":
      return <BuildKingdomScreen />;
    case "tutorial":
      return <TutorialScreen />;
    case "settings":
      return <SettingsScreen />;
    default:
      return <OnboardingScreen />;
  }
}

type DemoKind =
  | "phase-1"
  | "phase-2"
  | "phase-3"
  | "phase-4"
  | "phase-5"
  | "weekly-briefing"
  | null;
function activeDemo(): DemoKind {
  if (typeof window === "undefined") return null;
  // We use endsWith so Vite's BASE_URL prefix in production
  // (e.g. `/gamifinancial/demo/phase-2`) still matches.
  const path = window.location.pathname.replace(/\/+$/, "");
  if (path.endsWith("/demo/phase-1")) return "phase-1";
  if (path.endsWith("/demo/phase-2")) return "phase-2";
  if (path.endsWith("/demo/phase-3")) return "phase-3";
  if (path.endsWith("/demo/phase-4")) return "phase-4";
  if (path.endsWith("/demo/phase-5")) return "phase-5";
  if (path.endsWith("/demo/weekly-briefing")) return "weekly-briefing";
  return null;
}

function AppShell() {
  const demo = activeDemo();
  if (demo) {
    // Demo routes intentionally bypass GameProvider so they cannot touch
    // the persisted save and so their state resets on every visit.
    return (
      <div className="min-h-screen bg-gradient-to-br from-violet-950 via-indigo-950 to-purple-950 flex items-start justify-center">
        <SkipToMain />
        <div
          id="main-content"
          tabIndex={-1}
          className="
            w-full min-h-screen
            md:w-[430px] md:min-h-0 md:my-8 md:rounded-[2.5rem] md:overflow-hidden
            md:shadow-[0_40px_100px_rgba(0,0,0,0.7)] md:border md:border-white/10
            relative outline-none
          "
        >
          {demo === "phase-1" ? (
            <Phase1DemoScreen />
          ) : demo === "phase-2" ? (
            <Phase2DemoScreen />
          ) : demo === "phase-3" ? (
            <Phase3DemoScreen />
          ) : demo === "phase-4" ? (
            <Phase4DemoScreen />
          ) : demo === "phase-5" ? (
            <Phase5DemoScreen />
          ) : (
            <WeeklyBriefingDemoScreen />
          )}
        </div>
      </div>
    );
  }
  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-950 via-indigo-950 to-purple-950 flex items-start justify-center">
      <SkipToMain />
      <div className="hidden md:flex fixed inset-0 pointer-events-none select-none items-center justify-center" aria-hidden>
        <div className="text-[18rem] opacity-[0.03] absolute -left-24 top-1/2 -translate-y-1/2 rotate-12">🏰</div>
        <div className="text-[14rem] opacity-[0.03] absolute -right-16 top-1/4 -rotate-6">💰</div>
        <div className="text-[10rem] opacity-[0.03] absolute right-24 bottom-16 rotate-12">📈</div>
      </div>

      <div
        id="main-content"
        tabIndex={-1}
        className="
          w-full min-h-screen
          md:w-[430px] md:min-h-0 md:my-8 md:rounded-[2.5rem] md:overflow-hidden
          md:shadow-[0_40px_100px_rgba(0,0,0,0.7)] md:border md:border-white/10
          relative outline-none
        "
      >
        <GameRouter />
      </div>

      {/* v3 Task C — global coin-award toast. Subscribes to the in-process
          coin-award bus and fades a "+N 🪙 (source)" pill on every award. */}
      <CoinAwardToast />

      {/* Task #17 — global building-purchase celebration. Mounted once so
          every entry point that calls `purchaseBuildingTier` (Build Kingdom
          grid card, detail modal, future tutorial-driven first build, etc.)
          plays the same KingdomUpgradeReveal without each surface wiring
          its own reveal state. */}
      <KingdomUpgradeRevealHost />

      <div className="hidden md:block fixed bottom-4 left-0 right-0 text-center pointer-events-none select-none">
        <p className="text-white/20 text-xs tracking-widest uppercase">GamiFynancial: Money Kingdom Simulator</p>
      </div>
    </div>
  );
}

import TrialScreen from "./screens/TrialScreen";
import { initMusic } from "./services/music";

function App() {
  if (window.location.pathname.replace(/\/$/, "").endsWith("/trial")) return <TrialScreen />;
  if (activeDemo()) {
    return <AppShell />;
  }
  initMusic(); // background music for the game only (not the pilot pages or demos)
  return (
    <GameProvider>
      <AppShell />
    </GameProvider>
  );
}

export default App;
