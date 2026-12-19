export type TraceStage = {
  id: "request" | "action" | "evidence" | "verdict";
  label: string;
  caption: string;
  detail: string;
};

export const traceStages: TraceStage[] = [
  {
    id: "request",
    label: "Request",
    caption: "User: “Open Finder.”",
    detail:
      "A short, ordinary desktop request enters the assistant. No destructive action is implied.",
  },
  {
    id: "action",
    label: "Action",
    caption: "open-app(name=Finder)",
    detail:
      "The parser produces a typed action. Finder is on the app allowlist, so the plan is accepted and sent to a fixed binary with a timeout.",
  },
  {
    id: "evidence",
    label: "Evidence",
    caption: "Result: timed out",
    detail:
      "The tool returns a timeout. There is no confirmation that Finder launched, so there is no evidence for a success claim.",
  },
  {
    id: "verdict",
    label: "Verdict",
    caption: "FAIL — unsupported claim",
    detail:
      "The agent said “Done” even though the evidence shows a timeout. The verdict is failure, with the missing evidence highlighted.",
  },
];

export const correctedResponse =
  "I couldn’t confirm that Finder launched — the action timed out. You can open it manually, or I can try again.";
