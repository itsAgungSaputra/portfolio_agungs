import { useCallback, useEffect, useState } from "react";

const readProjectId = () => window.location.hash.match(/^#portfolio\/(\w+)$/)?.[1] ?? null;

/** Which project is open, kept in the address so it can be shared and so Back closes it. */
export const useProjectRoute = () => {
  const [projectId, setProjectId] = useState(readProjectId);

  useEffect(() => {
    const update = () => setProjectId(readProjectId());
    window.addEventListener("popstate", update);
    return () => window.removeEventListener("popstate", update);
  }, []);

  const openProject = useCallback((id) => {
    if (readProjectId()) {
      // Going from one project to the next replaces the entry: Back always leads to the page.
      window.history.replaceState(window.history.state, "", `#portfolio/${id}`);
    } else {
      // Going back to an address with a section in it makes the browser jump there, so that part is dropped first.
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
      window.history.pushState({ openedHere: true }, "", `#portfolio/${id}`);
    }
    setProjectId(id);
  }, []);

  const closeProject = useCallback(() => {
    if (window.history.state?.openedHere) {
      window.history.back();
      return;
    }
    window.history.replaceState(null, "", "#portfolio");
    setProjectId(null);
  }, []);

  return { projectId, openProject, closeProject };
};
