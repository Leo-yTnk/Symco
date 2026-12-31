import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { useSelectionIndicator } from "./useSelectionIndicator";

export function PageTabs<Value extends string>({
  options,
  value,
  onChange,
  label,
  children,
  actions,
  "data-tour": tour,
}: {
  options: Record<Value, string>;
  value: Value;
  onChange: (value: Value) => void;
  label: string;
  children: ReactNode;
  actions?: ReactNode;
  "data-tour"?: string;
}) {
  const id = useId();
  const keys = Object.keys(options) as Value[];
  const [focused, setFocused] = useState<Value>();
  const panelHadFocus = useRef(false);
  const { track, indicator } = useSelectionIndicator(value);

  function reveal(tab?: HTMLElement | null) {
    const list = track.current?.parentElement;
    if (!list || !tab) return;
    const listBounds = list.getBoundingClientRect();
    const tabBounds = tab.getBoundingClientRect();
    if (tabBounds.left < listBounds.left)
      list.scrollLeft += tabBounds.left - listBounds.left;
    else if (tabBounds.right > listBounds.right)
      list.scrollLeft += tabBounds.right - listBounds.right;
  }

  useLayoutEffect(() => {
    const selected = document.getElementById(id + "-tab-" + value);
    reveal(selected);
    if (panelHadFocus.current && document.activeElement === document.body) {
      panelHadFocus.current = false;
      selected?.focus({ preventScroll: true });
    }
  }, [id, value]);

  function moveFocus(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const size = keys.length;
    let target: number;
    switch (event.key) {
      case "ArrowRight":
        target = (index + 1) % size;
        break;
      case "ArrowLeft":
        target = (index + size - 1) % size;
        break;
      case "Home":
        target = 0;
        break;
      case "End":
        target = size - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    const tab = document.getElementById(id + "-tab-" + keys[target]);
    tab?.focus({ preventScroll: true });
    reveal(tab);
  }

  return (
    <>
      <div className="os-page-tabs-bar">
        <div className="os-page-tabs-scroll">
          <div
            className="os-page-tabs"
            role="tablist"
            aria-label={label}
            data-tour={tour}
            ref={track}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget))
                setFocused(undefined);
            }}
          >
            <span
              ref={indicator}
              className="os-page-tab-indicator"
              aria-hidden="true"
            />
            {keys.map((key, index) => (
              <button
                key={key}
                id={id + "-tab-" + key}
                role="tab"
                type="button"
                aria-selected={key === value}
                aria-controls={id + "-panel-" + key}
                tabIndex={key === (focused ?? value) ? 0 : -1}
                data-indicator-anchor={key === value}
                onFocus={() => setFocused(key)}
                onKeyDown={(event) => moveFocus(event, index)}
                onClick={() => {
                  if (key !== value) onChange(key);
                }}
              >
                {options[key]}
              </button>
            ))}
          </div>
        </div>
        {actions && <div className="os-page-tabs-actions">{actions}</div>}
      </div>
      {keys.map((key) => (
        <div
          key={key}
          id={id + "-panel-" + key}
          role="tabpanel"
          aria-labelledby={id + "-tab-" + key}
          hidden={key !== value}
          tabIndex={key === value ? 0 : undefined}
          className="os-page-tab-panel"
          onFocusCapture={() => {
            panelHadFocus.current = true;
          }}
          onBlur={(event) => {
            if (
              event.relatedTarget &&
              !event.currentTarget.contains(event.relatedTarget)
            ) {
              panelHadFocus.current = false;
            }
          }}
        >
          {key === value ? children : null}
        </div>
      ))}
    </>
  );
}
