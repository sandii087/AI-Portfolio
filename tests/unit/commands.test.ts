import { describe, expect, it } from "vitest";
import { isCommand, runCommand } from "@/lib/assistant";

describe("assistant terminal commands", () => {
  it("detects portfolio commands", () => {
    expect(isCommand("help")).toBe(true);
    expect(isCommand("cd sandy")).toBe(true);
    expect(isCommand("what did sandeep do at mercor")).toBe(false);
  });

  it("lists available commands", () => {
    const result = runCommand("help");
    expect(result?.answer).toMatch(/Commands: help/);
  });

  it("navigates to project case studies", () => {
    expect(runCommand("cd sandy")?.navigate).toBe("/projects/sandy-mac-ai-assistant");
    expect(runCommand("cd physiomotion")?.navigate).toBe("/projects/physiomotion-ai");
    expect(runCommand("cd devhub")?.navigate).toBe("/projects/devhub-ai");
  });

  it("clears the conversation", () => {
    expect(runCommand("clear")?.clear).toBe(true);
  });

  it("returns null for non-commands", () => {
    expect(runCommand("tell me about devhub")).toBeNull();
  });

  it("points resume command at the official PDF", () => {
    const result = runCommand("resume");
    expect(result?.source).toBe("/resume/Sandeep_Yadav_Software_Engineer.pdf");
  });
});
