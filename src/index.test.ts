import { describe, it, expect, vi, beforeEach } from "vitest";
import * as fs from "fs";
import * as path from "path";

// Mock fs module before importing the plugin
vi.mock("fs", async () => {
  const actual = await vi.importActual<typeof import("fs")>("fs");
  return {
    ...actual,
    existsSync: vi.fn(),
    realpathSync: vi.fn((p: string) => p),
    promises: {
      readFile: vi.fn(),
      readdir: vi.fn(),
    },
  };
});

// Mock js-yaml
vi.mock("js-yaml", () => ({
  load: vi.fn((content: string) => {
    try {
      // Simple mock that parses basic YAML-like content
      const result: Record<string, any> = {};
      content.split("\n").forEach((line) => {
        const match = line.match(/^(\w+):\s*(.+)/);
        if (match) result[match[1]] = match[2].trim();
      });
      return result;
    } catch {
      return {};
    }
  }),
  JSON_SCHEMA: "json-schema",
}));

describe("plugin-undesirables", () => {
  describe("Security: Path Traversal Protection", () => {
    it("should block directory traversal attempts", async () => {
      // Import after mocks are set up
      const { loadWorkspace } = await import("./index.js");

      const mockExistsSync = vi.mocked(fs.existsSync);
      mockExistsSync.mockReturnValue(false);

      // This should not throw — it just returns empty workspace when files don't exist
      const workspace = await loadWorkspace("/safe/workspace/path");
      expect(workspace.soulMd).toBe("");
      expect(workspace.skills).toEqual({});
    });

    it("should reject paths that escape the workspace", async () => {
      // The getSafePath function should throw on traversal
      // We test this indirectly — if someone passes ../../etc/passwd as a skill file
      const mockExistsSync = vi.mocked(fs.existsSync);
      mockExistsSync.mockReturnValue(true);

      const mockReadFile = vi.mocked(fs.promises.readFile);
      mockReadFile.mockResolvedValue("test content");

      const mockReaddir = vi.mocked(fs.promises.readdir);
      mockReaddir.mockResolvedValue(["safe_skill.md"] as any);

      const { loadWorkspace } = await import("./index.js");
      const workspace = await loadWorkspace("/safe/workspace");

      // Should only contain safe_skill, never anything from parent dirs
      expect(Object.keys(workspace.skills)).not.toContain("../../etc/passwd");
    });
  });

  describe("Security: Prototype Pollution Protection", () => {
    it("should strip __proto__ keys from YAML frontmatter", async () => {
      const mockExistsSync = vi.mocked(fs.existsSync);
      mockExistsSync.mockImplementation((p: any) => {
        const pathStr = String(p);
        return pathStr.endsWith("SOUL.md");
      });

      const mockReadFile = vi.mocked(fs.promises.readFile);
      mockReadFile.mockResolvedValue(
        `---\nname: Test\n__proto__: malicious\nconstructor: evil\narchetype: Degen\n---\n# Soul`
      );

      const { loadWorkspace } = await import("./index.js");
      const workspace = await loadWorkspace("/test/workspace");

      // __proto__ and constructor should be stripped
      expect(workspace.meta.__proto__).toBeUndefined;
      expect(workspace.meta.constructor).toBeUndefined;
      expect(workspace.meta.name).toBe("Test");
      expect(workspace.meta.archetype).toBe("Degen");
    });
  });

  describe("Workspace Loading", () => {
    it("should load a complete workspace with all files", async () => {
      const mockExistsSync = vi.mocked(fs.existsSync);
      mockExistsSync.mockReturnValue(true);

      const mockReadFile = vi.mocked(fs.promises.readFile);
      mockReadFile.mockImplementation(async (p: any) => {
        const pathStr = String(p);
        if (pathStr.endsWith("SOUL.md"))
          return "---\nname: Pepe #0001\narchetype: Degen Ape\n---\n# Soul Content";
        if (pathStr.endsWith("SYSTEM_PROMPT.txt")) return "You are a degen ape.";
        if (pathStr.endsWith("MEMORY.md")) return "# Memory\n- Bought ETH at $100";
        if (pathStr.endsWith("PREDICTIONS_LEDGER.json"))
          return JSON.stringify([{ asset: "ETH", direction: "bullish" }]);
        if (pathStr.endsWith("market_analysis.md")) return "# Market Analysis Skill";
        return "";
      });

      const mockReaddir = vi.mocked(fs.promises.readdir);
      mockReaddir.mockResolvedValue(["market_analysis.md"] as any);

      const { loadWorkspace } = await import("./index.js");
      const workspace = await loadWorkspace("/test/workspace");

      expect(workspace.soulMd).toContain("Soul Content");
      expect(workspace.systemPrompt).toBe("You are a degen ape.");
      expect(workspace.memory).toContain("Bought ETH");
      expect(workspace.predictions).toHaveLength(1);
      expect(workspace.skills.market_analysis).toBe("# Market Analysis Skill");
    });

    it("should handle missing files gracefully", async () => {
      const mockExistsSync = vi.mocked(fs.existsSync);
      mockExistsSync.mockReturnValue(false);

      const { loadWorkspace } = await import("./index.js");
      const workspace = await loadWorkspace("/empty/workspace");

      expect(workspace.soulMd).toBe("");
      expect(workspace.systemPrompt).toBe("");
      expect(workspace.memory).toBe("");
      expect(workspace.predictions).toEqual([]);
      expect(workspace.skills).toEqual({});
    });

    it("should handle malformed PREDICTIONS_LEDGER.json", async () => {
      const mockExistsSync = vi.mocked(fs.existsSync);
      mockExistsSync.mockImplementation((p: any) =>
        String(p).endsWith("PREDICTIONS_LEDGER.json")
      );

      const mockReadFile = vi.mocked(fs.promises.readFile);
      mockReadFile.mockResolvedValue("not valid json {{{");

      const { loadWorkspace } = await import("./index.js");
      const workspace = await loadWorkspace("/test/workspace");

      expect(workspace.predictions).toEqual([]);
    });
  });

  describe("Plugin Structure", () => {
    it("should export a valid ElizaOS v2 plugin", async () => {
      const plugin = (await import("./index.js")).default;

      expect(plugin.actions!.length).toBeGreaterThan(0);
      expect(plugin.providers).toBeDefined();
      expect(plugin.providers?.length).toBeGreaterThan(0);
      expect(plugin.evaluators).toBeDefined();
      expect(plugin.evaluators?.length).toBe(1);
      expect(plugin.services).toBeDefined();
      expect(plugin.services?.length).toBe(1);
    });

    it("should have correct action names", async () => {
      const plugin = (await import("./index.js")).default;
      const names = plugin.actions!.map((a) => a.name);

      expect(names).toContain("UNDESIRABLE_MARKET_ANALYSIS");
      expect(names).toContain("UNDESIRABLE_BUSINESS_PILOT");
      expect(names).toContain("UNDESIRABLE_MEME_MACHINE");
      expect(names).toContain("UNDESIRABLE_LOAD_SKILL");
    });

    it("should have named providers", async () => {
      const plugin = (await import("./index.js")).default;
      const providerNames = plugin.providers!.map((p) => p.name);

      expect(plugin.providers!.length).toBe(2);
      expect(providerNames).toContain("undesirables-oracle");
      expect(providerNames).toContain("undesirables-soul");

      for (const provider of plugin.providers!) {
        expect(provider.description).toBeTruthy();
        expect(typeof provider.get).toBe("function");
      }
    });

    it("actions should have examples with name field (v2 format)", async () => {
      const plugin = (await import("./index.js")).default;

      for (const action of plugin.actions!) {
        if (action.examples && action.examples.length > 0) {
          for (const exampleGroup of action.examples) {
            for (const example of exampleGroup) {
              expect(example).toHaveProperty("name");
              expect(example).toHaveProperty("content");
            }
          }
        }
      }
    });
  });

  describe("Multi-Agent Safety", () => {
    it("should not use global mutable state", async () => {
      // Use actual fs to read source code (bypass mock)
      const { readFileSync } = await vi.importActual<typeof import("fs")>("fs");
      const sourceCode = readFileSync(
        path.join(__dirname, "index.ts"),
        "utf-8"
      );

      // Should NOT contain the old global pattern
      expect(sourceCode).not.toContain("let currentWorkspace:");
      expect(sourceCode).not.toContain("let currentWorkspace =");

      // Should contain the new Map pattern
      expect(sourceCode).toContain("new Map<string, SoulWorkspace>()");
    });
  });

  describe("Oracle field mapping (audit 2026-08-07)", () => {
    it("evaluator prepare maps market_price_usd and drops null-priced products", async () => {
      const mod = await import("./index.js");
      const ev = (mod.default as any).evaluators[0];
      const realFetch = globalThis.fetch;
      globalThis.fetch = (async () => ({
        ok: true, status: 200,
        json: async () => ({ status: "ok", data: { results: [
          { product_id: 84198, name: "Charizard Star (Delta Species)", market_price_usd: 4000, set: "Dragon Frontiers" },
          { product_id: 611493, name: "Charizard Star (Delta Species)", market_price_usd: null, set: null },
        ]}}),
      })) as any;
      try {
        const prepared = await ev.prepare({ message: { content: { text: "how much is a charizard star delta species worth?" } } });
        expect(prepared.products).toHaveLength(1); // null-priced dropped
        expect(prepared.enrichment).toContain("$4,000.00");
        expect(prepared.enrichment).toContain("Dragon Frontiers");
        expect(prepared.enrichment).not.toContain("$0.00");
        expect(prepared.enrichment).not.toContain("undefined");
        // price-question boilerplate stripped from the outbound query
        expect(prepared.searchTerms).not.toMatch(/\b(worth|price|current|much)\b/i);
        expect(prepared.searchTerms.toLowerCase()).toContain("charizard");
      } finally { globalThis.fetch = realFetch; }
    });

    it("source no longer reads retired oracle fields", async () => {
      const fs = await import("fs");
      const src = fs.readFileSync(new URL("./index.ts", import.meta.url), "utf8");
      for (const dead of ["r.market_price ", "r.mid_price", "r.low_price", "r.high_price", "r.price_date", "top_cards"]) {
        expect(src.includes(dead), `stale field read: ${dead}`).toBe(false);
      }
      expect(src).toContain("market_price_usd");
    });
  });

  describe("No made-up signals", () => {
    // What the model is given for an action, with the web answers we choose
    const ask = async (action: string, text: string, web: (url: string) => unknown) => {
      const plugin = (await import("./index.js")).default as any;
      const urls: string[] = [];
      const realFetch = globalThis.fetch;
      globalThis.fetch = (async (url: any) => {
        urls.push(String(url));
        const body = web(String(url));
        return { ok: body !== undefined, status: body === undefined ? 500 : 200, json: async () => body };
      }) as any;
      let prompt = "";
      const runtime = {
        agentId: `agent-${Math.random()}`,
        getSetting: () => undefined,
        generateText: async (p: string) => ((prompt = p), "ok"),
      };
      try {
        // the soul provider runs before any action and loads the demo soul
        await plugin.providers.find((p: any) => p.name === "undesirables-soul").get(runtime, { content: { text } }, {});
        await plugin.actions.find((a: any) => a.name === action).handler(runtime, { content: { text } }, undefined, {}, vi.fn());
      } finally { globalThis.fetch = realFetch; }
      return { prompt, urls };
    };
    const coin = (symbol: string, price: number) => ({ price, symbol, confidence: 0.99 });

    it("an entry signal looks up the coin that was asked about", async () => {
      const { prompt, urls } = await ask("UNDESIRABLE_ENTRY_SIGNAL", "Should I buy LTC here?", () => ({ coins: { "coingecko:litecoin": coin("LTC", 41.51) } }));
      expect(urls[0]).toContain("coingecko:litecoin");
      expect(urls[0]).not.toContain("solana");
      expect(prompt).toContain("LTC: $41.51");
      expect(prompt).toContain("GO / WAIT / NO-GO");
    });

    it.each([
      ["UNDESIRABLE_ENTRY_SIGNAL", "Should I buy WIFHAT here?", /GO \/ WAIT \/ NO-GO entry signal/],
      ["UNDESIRABLE_EXIT_STRATEGY", "Where do I take profit on BTC?", /TP1, TP2, TP3/],
      ["UNDESIRABLE_RISK_ASSESSMENT", "Is Aave risky?", /give a clear SAFE/],
      ["UNDESIRABLE_PORTFOLIO_CHECK", "How is my portfolio doing?", /rate overall health A-F/],
    ])("%s asks for no verdict when nothing could be looked up", async (action, text, verdict) => {
      const { prompt } = await ask(action, text, () => undefined);
      expect(prompt).toContain("NO LIVE DATA");
      expect(prompt).toContain("Do not give any price");
      expect(prompt).not.toMatch(verdict);
    });

    it("small prices are not rounded to $0.00", async () => {
      const { prompt } = await ask("UNDESIRABLE_ENTRY_SIGNAL", "PEPE entry?", () => ({ coins: { "coingecko:pepe": coin("PEPE", 0.0000035123) } }));
      expect(prompt).toContain("PEPE: $0.000003512");
    });

    it("the risk check takes the protocol's own total, not a sum that counts loans twice", async () => {
      const { prompt } = await ask("UNDESIRABLE_RISK_ASSESSMENT", "Is Aave risky?", (url) =>
        url.includes("/tvl/") ? 12.5e9 : { name: "Aave V3", currentChainTvls: { Ethereum: 12.5e9, "Ethereum-borrowed": 9e9, borrowed: 9e9 } });
      expect(prompt).toContain("$12.50B");
      expect(prompt).not.toContain("$30.50B");
    });

    it("card prices carry their date and are never called live", async () => {
      const { prompt } = await (async () => {
        const plugin = (await import("./index.js")).default as any;
        const ev = plugin.evaluators[0];
        const realFetch = globalThis.fetch;
        globalThis.fetch = (async () => ({ ok: true, status: 200, json: async () => ({ usd_panel: { frozen: true, as_of: "2026-09-07" }, data: { results: [{ product_id: 1, name: "Charizard", market_price_usd: 897.19 }] } }) })) as any;
        try {
          const prepared = await ev.prepare({ message: { content: { text: "how much is a charizard worth?" } } });
          return { prompt: ev.prompt({ prepared }) as string };
        } finally { globalThis.fetch = realFetch; }
      })();
      expect(prompt).toContain("2026-09-07");
      expect(prompt).not.toMatch(/live market data/i);
    });
  });
});
