import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, it } from "vitest";

import { DOTToGraph, parseDOT } from "../../lib/network/dotparser.js";

describe("DOT", function (): void {
  it("imports text-only HTML-like node and edge labels as plain text", function ({
    expect,
  }): void {
    const graph = DOTToGraph(`digraph {
      0 [label=<Intensity &lt; 120 | Height (px) &le; 2.5<br/>gini = 0.158<BR />samples = 8946>, fillcolor="red"];
      0 -> 1 [label=<A &amp; B>];
      1 [label="Keep &lt; and <br/> literally"];
    }`);
    expect(graph.nodes[0].label).toBe(
      "Intensity < 120 | Height (px) ≤ 2.5\ngini = 0.158\nsamples = 8946",
    );
    expect(graph.nodes[1].label).toBe("Keep &lt; and <br/> literally");
    expect(graph.nodes[0].color.background).toBe("red");
    expect(graph.edges[0].label).toBe("A & B");
  });

  it("treats escaped tags as text without interpreting them twice", function ({
    expect,
  }): void {
    const graph = DOTToGraph("digraph { a [label=<&lt;br/&gt; &amp;lt;>]; }");
    expect(graph.nodes[0].label).toBe("<br/> &lt;");
  });

  it("rejects unclosed labels, unsupported markup and angle-delimited tooltips", function ({
    expect,
  }): void {
    for (const attr of [
      "label=<unclosed",
      "label=<<TABLE></TABLE>>",
      "tooltip=<text>",
    ]) {
      expect(() => parseDOT(`digraph { a [${attr}]; }`)).toThrow(SyntaxError);
    }
  });

  const dotRE = /\.gv\.txt$/i;

  const dataDir = join(dirname(fileURLToPath(import.meta.url)), "data");

  const cases = readdirSync(dataDir)
    .filter((dotName): boolean => dotRE.test(dotName))
    .map(
      (
        dotName,
      ): {
        name: string;
        dot: string;
        parseDOTObject: any;
        dotToGraphObject: any;
      } => {
        const name = dotName.slice(0, -7);
        const pathHead = join(dataDir, name);

        const dotPath = `${pathHead}.gv.txt`;
        const parseDOTPath = `${pathHead}.parse-dot.json`;
        const dotToGraphPath = `${pathHead}.dot-to-graph.json`;

        /*
         * Update this test after changes (make sure the changes are correct).
         */
        // writeFileSync(
        //   parseDOTPath,
        //   JSON.stringify(parseDOT(readFileSync(dotPath, 'utf8')), undefined, 4)
        // )
        // writeFileSync(
        //   dotToGraphPath,
        //   JSON.stringify(
        //     DOTToGraph(readFileSync(dotPath, 'utf8')),
        //     undefined,
        //     4
        //   )
        // )

        return {
          name,
          dot: readFileSync(dotPath, "utf8"),
          parseDOTObject: JSON.parse(readFileSync(parseDOTPath, "utf8")),
          dotToGraphObject: JSON.parse(readFileSync(dotToGraphPath, "utf8")),
        };
      },
    );

  it.for(cases)(
    "parseDOT $name",
    function ({ dot, parseDOTObject }, { expect }): void {
      const parsedObject = parseDOT(dot);
      const cleanObject = JSON.parse(JSON.stringify(parsedObject));
      expect(cleanObject).toStrictEqual(parseDOTObject);
    },
  );

  it.for(cases)(
    "DOTToGraph $name",
    function ({ dot, dotToGraphObject }, { expect }): void {
      const parsedObject = DOTToGraph(dot);
      const cleanObject = JSON.parse(JSON.stringify(parsedObject));
      expect(cleanObject).toStrictEqual(dotToGraphObject);
    },
  );
});
