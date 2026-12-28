import { SlidersHorizontal } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { Button } from "./controls";

export function FilterPanel({
  search,
  actions,
  activeCount,
  children,
}: {
  search?: ReactNode;
  actions?: ReactNode;
  activeCount: number;
  children: ReactNode;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <div className="os-filter-panel">
      <div className="os-filter-bar">
        {search}
        <Button
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((current) => !current)}
        >
          <SlidersHorizontal size={16} aria-hidden="true" />
          Filtros{activeCount > 0 ? ` (${activeCount})` : ""}
        </Button>
        {actions}
      </div>
      <div id={id} hidden={!open}>
        {open && children}
      </div>
    </div>
  );
}
