import { describe, expect, it, vi } from "vitest";
import type { McpServer } from "@modelcontextprotocol/server";

// Registering tools only reads their settings; nothing here touches the database.
vi.mock("@/lib/db/client", () => ({ db: {} }));

const { registerTools } = await import("./tools");
const { registerExploreTools } = await import("./explore-tools");
const { registerSeoTools } = await import("./seo-tools");
const { MCP_INSTRUCTIONS } = await import("./server");

type ToolConfig = {
  title?: string;
  description?: string;
  inputSchema?: { shape?: Record<string, { description?: string }> };
  annotations?: Record<string, unknown>;
};

/** Every tool as the MCP server registers it, without running one. */
function registeredTools() {
  const tools: { name: string; config: ToolConfig }[] = [];
  const server = {
    registerTool: (name: string, config: ToolConfig) => tools.push({ name, config }),
  } as unknown as McpServer;
  const user = { id: "test" };
  registerTools(server, user, false);
  registerExploreTools(server, user, false);
  registerSeoTools(server, user, false);
  return tools;
}

const tools = registeredTools();
const names = tools.map((t) => t.name);

/** The texts an assistant and a directory read for one tool: its description and its inputs'. */
const texts = (config: ToolConfig) => [
  config.description ?? "",
  ...Object.values(config.inputSchema?.shape ?? {}).map((input) => input.description ?? ""),
];

describe("MCP tools, as Claude's directory reads them (docs/mcp.md)", () => {
  it("are the 18 tools", () => {
    expect(names).toHaveLength(18);
    expect(new Set(names).size).toBe(18);
  });

  it("each have a short title, in annotations too", () => {
    for (const { name, config } of tools) {
      expect(config.title, name).toBeTruthy();
      expect(config.title!.length, name).toBeLessThanOrEqual(40);
      expect(config.annotations?.title, name).toBe(config.title);
    }
  });

  it("are all marked read-only and never destructive", () => {
    for (const { name, config } of tools) {
      expect(config.annotations, name).toMatchObject({
        readOnlyHint: true,
        destructiveHint: false,
      });
    }
  });

  it("only say what they return: no other tool named, no advice to the model", () => {
    // The inputs' texts are really read (so the check below isn't empty).
    expect(tools.flatMap((t) => texts(t.config)).some((t) => t.startsWith("Which site"))).toBe(
      true,
    );
    for (const { name, config } of tools) {
      for (const text of texts(config)) {
        for (const other of names.filter((n) => n !== name)) {
          expect(text.includes(other), `${name} names ${other}: ${text}`).toBe(false);
        }
        expect(text, name).not.toMatch(/\b(Call this|Start here|Read it|Use (it|them|this) )/);
      }
    }
  });

  it("leave that advice to the server's instructions", () => {
    for (const tool of ["list_sites", "get_overview", "list_fields", "list_notes"]) {
      expect(MCP_INSTRUCTIONS, tool).toContain(tool);
    }
  });
});
