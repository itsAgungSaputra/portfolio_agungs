import { Component, lazy, Suspense, useState } from "react";
import { LanguageProvider } from "./context/LanguageContext";

const RoomExperience = lazy(() => import("./room/RoomExperience"));
const WebVersion = lazy(() => import("./web/WebVersion"));

const supportsWebGL = () => {
  const context = document.createElement("canvas").getContext("webgl2");
  context?.getExtension("WEBGL_lose_context")?.loseContext();
  return Boolean(context);
};

class RoomBoundary extends Component {
  state = { hasFailed: false };

  static getDerivedStateFromError() {
    return { hasFailed: true };
  }

  componentDidCatch(error) {
    console.error("The room could not be shown:", error);
  }

  render() {
    return this.state.hasFailed ? <WebVersion isFallback /> : this.props.children;
  }
}

export default function App() {
  // "text" was this version's first name, so older links keep working.
  const [wantsWeb] = useState(() => ["web", "text"].includes(new URLSearchParams(window.location.search).get("view")));
  const [canShowRoom, setCanShowRoom] = useState(() => wantsWeb || supportsWebGL());

  return (
    <LanguageProvider>
      <Suspense fallback={<div className={`min-h-dvh ${wantsWeb ? "bg-[#F1F1EE] dark:bg-[#141413]" : "bg-warm-900"}`} />}>
        {wantsWeb || !canShowRoom ? (
          <WebVersion isFallback={!canShowRoom} />
        ) : (
          <RoomBoundary>
            <RoomExperience onContextLost={() => setCanShowRoom(false)} />
          </RoomBoundary>
        )}
      </Suspense>
    </LanguageProvider>
  );
}
