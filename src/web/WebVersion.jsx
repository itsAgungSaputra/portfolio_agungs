import { startTransition, useCallback, useEffect, useState } from "react";
import "@fontsource-variable/mona-sans/wdth.css";
import { getProjects } from "../content/projects";
import { useLanguage } from "../context/LanguageContext";
import About from "./About";
import Contact from "./Contact";
import Journey from "./Journey";
import Nav from "./Nav";
import Opening from "./Opening";
import ProjectDetail from "./ProjectDetail";
import Studies from "./Studies";
import Work from "./Work";
import { holdScroll, prefersReducedMotion, scrollToTarget, ScrollTrigger, startSmoothScroll } from "./motion";
import { useProjectRoute } from "./useProjectRoute";
import "./web.css";

const findSection = () => {
  const [id] = window.location.hash.slice(1).split("/");
  return id && document.getElementById(id);
};

const WebVersion = ({ isFallback }) => {
  const { t, language } = useLanguage();
  const { projectId, openProject, closeProject } = useProjectRoute();
  // Where the picture was in the gallery when it was clicked, so the detail can grow out of it.
  const [origin, setOrigin] = useState(null);
  const [shownId, setShownId] = useState(projectId);
  const projects = getProjects(t);
  // The first screen is drawn on its own and the chapters follow once it has settled.
  // Only a link into the page has to wait for everything.
  const [isWhole, setIsWhole] = useState(() => window.location.hash.length > 1 || prefersReducedMotion());
  const addChapters = useCallback(() => startTransition(() => setIsWhole(true)), []);

  useEffect(() => {
    if (isWhole) ScrollTrigger.refresh();
  }, [isWhole]);

  useEffect(() => {
    // Going back from a project must not move the page underneath it.
    window.history.scrollRestoration = "manual";
    if (prefersReducedMotion()) return undefined;
    return startSmoothScroll();
  }, []);

  useEffect(() => {
    const goToSection = (isInstant) => {
      const section = findSection();
      if (section) scrollToTarget(section, { isInstant });
    };
    // Section heights settle once the type has loaded.
    document.fonts.ready.then(() => {
      ScrollTrigger.refresh();
      goToSection(true);
    });
    const handleHashChange = ({ oldURL, newURL }) => {
      // Opening or closing a project changes the address too, but the page should stay where it is.
      if (!/#portfolio\/\w/.test(oldURL + newURL)) goToSection(false);
    };
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  useEffect(() => ScrollTrigger.refresh(), [language]);

  useEffect(() => {
    if (projectId) setShownId(projectId);
    holdScroll(Boolean(projectId));
  }, [projectId]);

  const open = useCallback((id, from = null) => {
    setOrigin(from);
    openProject(id);
  }, [openProject]);

  const shownProject = projects.find(({ id }) => id === shownId);

  return (
    <div className="web">
      <a href="#about" className="web-skip">{t("web.skipToContent")}</a>
      <Nav isFallback={isFallback} />
      <main>
        <Opening isFallback={isFallback} onReady={addChapters} />
        {isWhole && (
          <>
            <About />
            <Work projects={projects} onOpen={open} openId={shownProject ? shownId : null} />
            <Journey />
            <Studies />
            <Contact isFallback={isFallback} />
          </>
        )}
      </main>
      {shownProject && (
        <ProjectDetail
          project={shownProject}
          nextProject={projects[(projects.indexOf(shownProject) + 1) % projects.length]}
          origin={origin}
          isOpen={Boolean(projectId)}
          onOpen={open}
          onClose={closeProject}
          onClosed={() => setShownId(null)}
        />
      )}
    </div>
  );
};

export default WebVersion;
