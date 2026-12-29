import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { flushSync } from "react-dom";
import { prefersReducedMotion } from "../application/usePreferences";

type ProjectOrigin = {
  path: string;
  projectId: string;
  top: number;
  workspaceId: string;
};
type Destination = { top: number; focusProject?: string };

function findProject(layout: "source" | "detail", id: string) {
  const attribute = "data-project-" + layout;
  return Array.from(
    document.querySelectorAll<HTMLElement>("[" + attribute + "]"),
  ).find((element) => element.getAttribute(attribute) === id);
}

function getProjectOrigin(workspaceId: string) {
  const origin = history.state?.symosProjectOrigin as ProjectOrigin | undefined;
  return origin?.workspaceId === workspaceId ? origin : undefined;
}

export function useRouteMotion({
  readPath,
  workspaceId,
  pageHeading,
  samePage,
  animate,
  closeOverlays,
}: {
  readPath: () => string;
  workspaceId: string;
  pageHeading: RefObject<HTMLHeadingElement>;
  samePage: (from: string, to: string) => boolean;
  animate: boolean;
  closeOverlays: () => void;
}) {
  const [path, setPath] = useState(readPath);
  const requested = useRef(path);
  const origin = useRef(getProjectOrigin(workspaceId));
  const pendingFocus = useRef<Destination>();
  const current = useRef<{ cancel: () => void }>();

  useLayoutEffect(() => {
    const destination = pendingFocus.current;
    if (!destination) return;
    pendingFocus.current = undefined;
    window.scrollTo({ top: destination.top, behavior: "instant" });
    const focus = destination.focusProject
      ? findProject("source", destination.focusProject)
      : undefined;
    (focus ?? pageHeading.current)?.focus({ preventScroll: true });
  }, [path, pageHeading]);

  function changeRoute(
    next: string,
    from: ProjectOrigin | undefined,
    to: ProjectOrigin | undefined,
  ) {
    closeOverlays();
    if (next === requested.current) return;
    const previousPath = requested.current;
    requested.current = next;
    origin.current = to;
    const returning = from?.path === next ? from : undefined;
    const opening = to?.path === previousPath ? to : undefined;
    current.current?.cancel();
    if (next === path) return;
    if (samePage(path, next)) {
      setPath(next);
      return;
    }

    const commit = () => {
      pendingFocus.current = {
        top: returning?.top ?? 0,
        focusProject: returning?.projectId,
      };
      setPath(next);
    };

    const page = document.querySelector<HTMLElement>(".os-page-content");
    if (
      !page ||
      !animate ||
      !document.startViewTransition ||
      prefersReducedMotion()
    ) {
      commit();
      return;
    }

    const marked = new Set<HTMLElement>();
    const mark = (element: HTMLElement | null | undefined, name: string) => {
      if (!element) return;
      element.dataset.routeSnapshot = name;
      marked.add(element);
    };
    const markPage = () => {
      mark(
        document.querySelector<HTMLElement>(".os-page-content"),
        "workspace-page",
      );
      mark(document.querySelector<HTMLElement>(".os-topbar"), "workspace-bar");
    };
    const markProject = (
      element: HTMLElement | undefined,
      includeCover: boolean,
    ) => {
      mark(
        element?.querySelector<HTMLElement>('[data-motion-part="title"]'),
        "project-title",
      );
      if (includeCover)
        mark(
          element?.querySelector<HTMLElement>('[data-motion-part="cover"]'),
          "project-cover",
        );
    };
    const cleanup = () => {
      for (const element of marked) delete element.dataset.routeSnapshot;
      marked.clear();
    };

    const id = returning?.projectId ?? opening?.projectId;
    const source =
      id && previousPath === path
        ? findProject(returning ? "detail" : "source", id)
        : undefined;
    const includeCover =
      !!returning || !!source?.querySelector('[data-motion-part="cover"]');
    markPage();
    markProject(source, includeCover);
    let cancelled = false;
    const transition = document.startViewTransition(() => {
      if (cancelled) return;
      flushSync(commit);
      markPage();
      if (id && source)
        markProject(
          findProject(returning ? "source" : "detail", id),
          includeCover,
        );
    });
    const active = {
      cancel: () => {
        cancelled = true;
        transition.skipTransition();
        cleanup();
      },
    };
    current.current = active;
    // A hidden document or an unavailable snapshot can skip the animation.
    void transition.ready.catch(() => {});
    void transition.finished.then(settle, settle);
    function settle() {
      cleanup();
      if (current.current === active) current.current = undefined;
    }
  }

  function navigate(next: string, projectId?: string) {
    if (next === requested.current) {
      closeOverlays();
      return;
    }
    const to = projectId
      ? { path: requested.current, projectId, top: window.scrollY, workspaceId }
      : undefined;
    history.pushState({ symosProjectOrigin: to }, "", "#" + next);
    changeRoute(next, origin.current, to);
  }

  useEffect(() => {
    const sync = () =>
      changeRoute(readPath(), origin.current, getProjectOrigin(workspaceId));
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("hashchange", sync);
    };
  });

  useEffect(() => () => current.current?.cancel(), []);

  const projectOrigin =
    origin.current?.workspaceId === workspaceId ? origin.current : undefined;
  return {
    path,
    navigate,
    projectOrigin,
    replaceRoute: (next: string) => {
      if (next === requested.current) return;
      history.replaceState(history.state, "", "#" + next);
      changeRoute(next, origin.current, origin.current);
    },
    returnToProjectList: () => {
      if (projectOrigin) history.back();
      else navigate("/app/projects");
    },
  };
}
