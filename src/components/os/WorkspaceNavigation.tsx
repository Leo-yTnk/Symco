import type { LucideIcon } from "lucide-react";
import { useEffect, useRef, type PointerEvent } from "react";
import { useSelectionIndicator } from "./useSelectionIndicator";

export type NavigationDestination = {
  label: string;
  path: string;
  icon: LucideIcon;
};

type PointerPosition = { x: number; y: number; id: number };

function hoverEntryEdge(
  event: PointerEvent<HTMLButtonElement>,
  previous: PointerPosition | null,
) {
  const { left, right, top, bottom } =
    event.currentTarget.getBoundingClientRect();
  const { clientX: x, clientY: y } = event;
  if (previous?.id === event.pointerId) {
    // When a move crosses two edges, the later crossing enters the rectangle.
    const horizontalEdge = previous.x < left ? "left" : "right";
    const verticalEdge = previous.y < top ? "top" : "bottom";
    const horizontalTime =
      previous.x < left || previous.x > right
        ? ((horizontalEdge === "left" ? left : right) - previous.x) /
          (x - previous.x)
        : -1;
    const verticalTime =
      previous.y < top || previous.y > bottom
        ? ((verticalEdge === "top" ? top : bottom) - previous.y) /
          (y - previous.y)
        : -1;
    if (horizontalTime >= 0 || verticalTime >= 0) {
      return horizontalTime >= verticalTime ? horizontalEdge : verticalEdge;
    }
  }

  const distances = {
    left: x - left,
    right: right - x,
    top: y - top,
    bottom: bottom - y,
  };
  return Object.entries(distances).reduce((nearest, edge) =>
    edge[1] < nearest[1] ? edge : nearest,
  )[0];
}

export function WorkspaceNavigation({
  destinations,
  activePath,
  navigate,
}: {
  destinations: NavigationDestination[];
  activePath: string;
  navigate: (path: string) => void;
}) {
  const { track, indicator } = useSelectionIndicator(activePath);
  const lastPointer = useRef<PointerPosition | null>(null);

  useEffect(() => {
    function rememberPointer(event: globalThis.PointerEvent) {
      if (event.pointerType !== "touch") {
        lastPointer.current = {
          x: event.clientX,
          y: event.clientY,
          id: event.pointerId,
        };
      }
    }
    window.addEventListener("pointermove", rememberPointer, { passive: true });
    return () => window.removeEventListener("pointermove", rememberPointer);
  }, []);

  return (
    <nav className="os-primary-nav" aria-label="Navega��o principal">
      <div className="os-nav-track" ref={track}>
        <span className="os-nav-indicator" aria-hidden="true" ref={indicator} />
        {destinations.map(({ label, path, icon: Icon }) => {
          const active = path === activePath;
          return (
            <button
              key={path}
              type="button"
              aria-current={active ? "page" : undefined}
              data-indicator-anchor={active}
              data-tour={path === "/app/projects" ? "projects" : undefined}
              onPointerEnter={(event) => {
                if (event.pointerType === "touch" || event.buttons !== 0) return;
                event.currentTarget.dataset.hoverEntry = hoverEntryEdge(
                  event,
                  lastPointer.current,
                );
              }}
              onClick={() => navigate(path)}
            >
              <Icon size={19} aria-hidden="true" />
              <span className="os-nav-label">
                <span>{label}</span>
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
