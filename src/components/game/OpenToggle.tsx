import { DoorClosed, DoorOpen } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { useGame } from "@/game/store";

export function OpenToggle({ size = "default", className }: { size?: ButtonProps["size"]; className?: string }) {
  const { state, setOpen } = useGame();
  return (
    <Button
      size={size}
      variant={state.open ? "outline" : "success"}
      className={className}
      onClick={() => setOpen(!state.open)}
    >
      {state.open ? <DoorClosed /> : <DoorOpen />}
      {state.open ? "Close shop" : "Open shop"}
    </Button>
  );
}
