import { parsePortfolioActions, type PortfolioAction } from "@/lib/actions";

/**
 * Browser-side structured controller bus.
 *
 * Only allowlisted, JSON-shaped actions validated by parsePortfolioActions can
 * cross this boundary. Nothing here evaluates strings, URLs or JavaScript.
 * Components that receive a command (3D scene, sphere, project cards) remain
 * free to ignore it when the user interacts manually.
 */

export const PORTFOLIO_ACTION_EVENT = "portfolio:action";
export const OPEN_COMMAND_PALETTE_EVENT = "open-command-palette";

/**
 * Allowlisted actions are retained briefly so lazily loaded subscribers (for
 * example the dynamically imported 3D scene) can still apply a command that
 * was dispatched while their chunk was mounting. Only already-validated
 * actions are stored; entries expire automatically.
 */
const RECENT_ACTION_TTL_MS = 5_000;
const RECENT_ACTION_LIMIT = 6;
type RecentAction = { action: PortfolioAction; at: number };
let recentActions: RecentAction[] = [];

function rememberAction(action: PortfolioAction): void {
  const now = Date.now();
  recentActions = [
    ...recentActions.filter((entry) => now - entry.at <= RECENT_ACTION_TTL_MS),
    { action, at: now },
  ].slice(-RECENT_ACTION_LIMIT);
}

function recentValidActions(now: number): PortfolioAction[] {
  recentActions = recentActions.filter((entry) => now - entry.at <= RECENT_ACTION_TTL_MS);
  return recentActions.map((entry) => entry.action);
}

export const ACTION_LABELS: Record<PortfolioAction["type"], string> = {
  navigate_portfolio: "Navigate portfolio",
  highlight_project: "Highlight project card",
  focus_technology: "Focus technology",
  rotate_technology_sphere: "Rotate technology sphere",
  control_3d_scene: "Control 3D scene",
  reset_3d_view: "Reset 3D view",
  open_project_demo: "Open project case study",
};

/** Validates an action and broadcasts it. Returns the validated action or null. */
export function dispatchPortfolioAction(action: unknown): PortfolioAction | null {
  if (typeof window === "undefined") return null;
  const [validated] = parsePortfolioActions([action]);
  if (!validated) return null;
  rememberAction(validated);
  browserWindow().dispatchEvent(
    new CustomEvent<{ action: PortfolioAction }>(PORTFOLIO_ACTION_EVENT, {
      detail: { action: validated },
    })
  );
  return validated;
}

function browserWindow(): Window {
  return window;
}

/** Subscribes to validated portfolio actions. Returns an unsubscribe function. */
export function onPortfolioAction(handler: (action: PortfolioAction) => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  const win = browserWindow();
  // Replay recent commands to late subscribers (e.g. lazy 3D scene mount).
  for (const action of recentValidActions(Date.now())) handler(action);
  const listener = (event: Event) => {
    const detail = (event as CustomEvent<{ action?: unknown }>).detail;
    const [validated] = parsePortfolioActions([detail?.action]);
    if (validated) handler(validated);
  };
  win.addEventListener(PORTFOLIO_ACTION_EVENT, listener);
  return () => win.removeEventListener(PORTFOLIO_ACTION_EVENT, listener);
}

export function openCommandPalette(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(OPEN_COMMAND_PALETTE_EVENT));
}

export function requestOpenAssistant(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event("open-assistant"));
}
