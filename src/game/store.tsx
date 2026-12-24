import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import * as engine from "./engine";
import { rupees } from "./format";
import { playSound } from "./sound";
import type { ActionResult, EmployeeId, GameEvent, GameState, ProductId, UpgradeId } from "./types";

const SAVE_KEY = "shop-empire-save-v1";
const TICK_MS = 500;

export interface SalePop {
  id: number;
  amount: number;
}

interface GameContextValue {
  state: GameState;
  /** False until the saved game has been read from this device. */
  ready: boolean;
  mods: engine.Modifiers;
  salePops: SalePop[];
  buyStock: (id: ProductId, qty: number) => boolean;
  setPrice: (id: ProductId, price: number) => boolean;
  setListed: (id: ProductId, listed: boolean) => boolean;
  setOpen: (open: boolean) => boolean;
  buyUpgrade: (id: UpgradeId) => boolean;
  hire: (id: EmployeeId) => boolean;
  fire: (id: EmployeeId) => boolean;
  claimMission: (index: number) => boolean;
  updatePlayer: (patch: { name?: string; avatar?: string }) => boolean;
  updateSettings: (patch: { sound?: boolean; notifications?: boolean }) => void;
  resetGame: () => void;
}

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GameState>(engine.createInitialState);
  const [ready, setReady] = useState(false);
  const [salePops, setSalePops] = useState<SalePop[]>([]);
  const stateRef = useRef(state);
  const dirty = useRef(false);
  const popId = useRef(0);

  const commit = useCallback((next: GameState) => {
    stateRef.current = next;
    dirty.current = true;
    setState(next);
  }, []);

  const save = useCallback(() => {
    if (!dirty.current) return;
    try {
      window.localStorage.setItem(SAVE_KEY, engine.serialize(stateRef.current));
      dirty.current = false;
    } catch {
      // Storage can be full or blocked; the game keeps running.
    }
  }, []);

  const handleEvents = useCallback((events: GameEvent[]) => {
    const { sound, notifications } = stateRef.current.settings;
    for (const e of events) {
      switch (e.type) {
        case "sale": {
          popId.current += 1;
          const pop = { id: popId.current, amount: e.amount };
          setSalePops((p) => [...p.slice(-4), pop]);
          window.setTimeout(() => setSalePops((p) => p.filter((x) => x.id !== pop.id)), 1500);
          if (sound) playSound("sale");
          break;
        }
        case "levelUp":
          if (sound) playSound("level");
          toast.success(`Level ${e.level} reached!`, {
            description: `You earned ${rupees(e.reward)} and unlocked new products.`,
          });
          break;
        case "missionReady":
          if (notifications) toast(`Mission complete: ${e.title}`, { description: "Claim your reward." });
          break;
        case "achievement":
          if (sound) playSound("reward");
          if (notifications) toast(`Achievement unlocked: ${e.title}`);
          break;
        case "dayEnd":
          if (notifications) {
            toast(`Day ${e.day} finished`, {
              description:
                e.quit > 0
                  ? `${e.quit} staff member${e.quit === 1 ? "" : "s"} quit because salaries could not be paid.`
                  : e.salaries > 0
                    ? `Salaries paid: ${rupees(e.salaries)}. New missions are ready.`
                    : "New missions are ready.",
            });
          }
          break;
        case "walkout":
        case "restock":
          break;
      }
    }
  }, []);

  const run = useCallback(
    (result: ActionResult, successSound?: "buy" | "reward"): boolean => {
      if (!result.ok) {
        if (result.error) toast.error(result.error);
        if (stateRef.current.settings.sound) playSound("error");
        return false;
      }
      commit(result.state);
      if (successSound && result.state.settings.sound) playSound(successSound);
      handleEvents(result.events);
      return true;
    },
    [commit, handleEvents],
  );

  // Load the saved game once, in the browser.
  useEffect(() => {
    let loaded: GameState | null = null;
    try {
      loaded = engine.deserialize(window.localStorage.getItem(SAVE_KEY));
    } catch {
      loaded = null;
    }
    if (loaded) {
      stateRef.current = loaded;
      setState(loaded);
    }
    setReady(true);
  }, []);

  // Game loop + autosave.
  useEffect(() => {
    if (!ready) return;
    let last = performance.now();
    const loop = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(now - last, 1000);
      last = now;
      if (document.hidden) return;
      const result = engine.tick(stateRef.current, dt);
      if (result.state !== stateRef.current) {
        commit(result.state);
        handleEvents(result.events);
      }
    }, TICK_MS);
    const saver = window.setInterval(save, 2000);
    const onHide = () => save();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onHide);
    return () => {
      window.clearInterval(loop);
      window.clearInterval(saver);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onHide);
      save();
    };
  }, [ready, commit, handleEvents, save]);

  const value = useMemo<GameContextValue>(() => {
    const cur = () => stateRef.current;
    return {
      state,
      ready,
      mods: engine.getModifiers(state),
      salePops,
      buyStock: (id, qty) => run(engine.buyStock(cur(), id, qty), "buy"),
      setPrice: (id, price) => run(engine.setPrice(cur(), id, price)),
      setListed: (id, listed) => run(engine.setListed(cur(), id, listed)),
      setOpen: (open) => run(engine.setOpen(cur(), open)),
      buyUpgrade: (id) => run(engine.buyUpgrade(cur(), id), "reward"),
      hire: (id) => run(engine.hireEmployee(cur(), id), "buy"),
      fire: (id) => run(engine.fireEmployee(cur(), id)),
      claimMission: (index) => run(engine.claimMission(cur(), index), "reward"),
      updatePlayer: (patch) => run(engine.updatePlayer(cur(), patch)),
      updateSettings: (patch) => {
        run(engine.updateSettings(cur(), patch));
      },
      resetGame: () => {
        const fresh = engine.createInitialState();
        commit(fresh);
        save();
        setSalePops([]);
      },
    };
  }, [state, ready, salePops, run, commit, save]);

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error("useGame must be used inside GameProvider");
  return ctx;
}
