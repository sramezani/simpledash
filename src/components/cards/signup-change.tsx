import { PencilIcon } from "lucide-react";
import type { ReactNode } from "react";
import { PopoverButton } from "@/components/shared/popover-button";

/** The pencil next to Signups or Sales: opens its picker in a small panel. */
export function PickerChange({
  id = "signup-change",
  label = "Change the signup event",
  picker,
}: {
  id?: string;
  label?: string;
  picker: ReactNode;
}) {
  return (
    <PopoverButton
      id={id}
      label={label}
      panel={picker}
      panelClassName="w-[22rem] max-w-[calc(100vw-2rem)]"
      className="relative inline-flex size-7 items-center justify-center rounded-md text-muted-foreground after:absolute after:-inset-2 hover:bg-muted hover:text-foreground"
    >
      <PencilIcon className="size-3.5" aria-hidden="true" />
    </PopoverButton>
  );
}
