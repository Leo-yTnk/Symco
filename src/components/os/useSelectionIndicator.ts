import { useLayoutEffect, useRef } from "react";

export function useSelectionIndicator(value: string | undefined) {
  const track = useRef<HTMLDivElement>(null);
  const indicator = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const container = track.current;
    const marker = indicator.current;
    if (!container || !marker) return;
    const position = () => {
      const selected = container.querySelector<HTMLElement>(
        '[data-indicator-anchor="true"]',
      );
      if (!selected) {
        marker.removeAttribute("data-ready");
        return;
      }
      const origin = container.getBoundingClientRect();
      const target = selected.getBoundingClientRect();
      marker.style.setProperty(
        "--indicator-x",
        target.left -
          origin.left +
          container.scrollLeft -
          container.clientLeft +
          "px",
      );
      marker.style.setProperty(
        "--indicator-y",
        target.top -
          origin.top +
          container.scrollTop -
          container.clientTop +
          "px",
      );
      marker.style.setProperty("--indicator-width", target.width + "px");
      marker.style.setProperty("--indicator-height", target.height + "px");

      if (!marker.hasAttribute("data-ready") && target.width > 0) {
        // Set the opening position before allowing subsequent moves to animate.
        marker.getBoundingClientRect();
        marker.setAttribute("data-ready", "");
      }
    };
    position();

    if (typeof ResizeObserver === "undefined") return;
    const resize = new ResizeObserver(position);
    resize.observe(container);
    for (const element of container.querySelectorAll(
      "[data-indicator-anchor], [data-indicator-group]",
    )) {
      resize.observe(element);
    }
    return () => resize.disconnect();
  }, [value]);

  return { track, indicator };
}
