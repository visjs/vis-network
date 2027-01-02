import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterAll, beforeAll, describe, it } from "vitest";

import { DOTToGraph, parseDOT } from "../lib/network/dotparser.js";
import { Network } from "../lib/network/Network.js";
import { canvasMockify } from "./canvas-mock.js";

/**
 * Canonical serialization used for the order-independent array comparisons
 * that use deep-member canonical keys: deep-equal values always produce the
 * same key, so sorting both sides by this key and comparing the results with
 * `toStrictEqual` asserts exactly the same multiset membership.
 */
function canonicalKey(value) {
  if (value === undefined) {
    return "undefined";
  }
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map(canonicalKey).join(",")}]`;
  }
  return `{${Object.keys(value)
    .toSorted()
    .map((key) => `${JSON.stringify(key)}:${canonicalKey(value[key])})`)
    .join(",")}}`;
}

/**
 * Return a copy of `array` sorted by canonical key, for order-independent
 * comparison with `toStrictEqual` (see `canonicalKey`).
 */
function sortedByCanonicalKey(array) {
  return array.toSorted((a, b) => {
    const keyA = canonicalKey(a);
    const keyB = canonicalKey(b);
    if (keyA < keyB) {
      return -1;
    }
    if (keyA > keyB) {
      return 1;
    }
    return 0;
  });
}

describe("dotparser", function () {
  it("connects DOT ports to their nodes without creating extra nodes", function ({
    expect,
  }) {
    const { nodes, edges } = DOTToGraph(
      'digraph { A; 2; "C:literal"; A:out -> 2 : in /* compass */ : w -> "C:literal":e }',
    );
    expect(nodes.map(({ id }) => id)).toStrictEqual(["A", 2, "C:literal"]);
    expect(edges.map(({ from, to }) => [from, to])).toStrictEqual([
      ["A", 2],
      [2, "C:literal"],
    ]);
  });

  it("preserves colon-separated attribute values and quoted ports", function ({
    expect,
  }) {
    const { nodes, edges } = DOTToGraph(
      'graph { A:"out:1" [label=before:after]; A -- { B:west; C }; }',
    );
    expect(nodes.map(({ id, label }) => [id, label])).toStrictEqual([
      ["A", "before:after"],
      ["B", "B"],
      ["C", "C"],
    ]);
    expect(edges.map(({ from, to }) => [from, to])).toStrictEqual([
      ["A", "B"],
      ["A", "C"],
    ]);
  });

  it("preserves multiline DOT labels when resolving ports in a subgraph", function ({
    expect,
  }) {
    const { nodes, edges } = DOTToGraph(
      'digraph { subgraph { A [id="svg-A",label=<first:row<BR/>second>]; A:out -> "B:literal":in } }',
    );
    expect(nodes.map(({ id, label }) => [id, label])).toStrictEqual([
      ["A", "first:row\nsecond"],
      ["B:literal", "B:literal"],
    ]);
    expect(edges.map(({ from, to }) => [from, to])).toStrictEqual([
      ["A", "B:literal"],
    ]);
  });

  it("keeps colons in graph names and assignments", function ({ expect }) {
    const graph = parseDOT(
      "digraph top:name { setting=foo:bar; subgraph sub:name { A:p } }",
    );
    expect(graph.id).toBe("top:name");
    expect(graph.setting).toBe("foo:bar");
    expect(graph.subgraphs[0].id).toBe("sub:name");
    expect(graph.nodes.map(({ id }) => id)).toStrictEqual(["A"]);
  });

  it("rejects a missing port or compass identifier", function ({ expect }) {
    expect(() => parseDOT("graph { A: -- B }")).toThrow(
      "Port identifier expected",
    );
    expect(() => parseDOT("graph { A -- B:port: }")).toThrow(
      "Port identifier expected",
    );
  });

  it("should parse a DOT file into JSON", async function ({ expect }) {
    // Note: `new URL("./dot.txt", import.meta.url)` cannot be used here because
    // Vite rewrites that pattern to an http(s) dev-server asset URL, which
    // `readFile` rejects. Resolve the path from the module path instead.
    const fixturePath = join(
      dirname(fileURLToPath(import.meta.url)),
      "dot.txt",
    );
    const data = await readFile(fixturePath, "utf8");

    const graph = parseDOT(data);

    expect(graph).toStrictEqual({
      type: "digraph",
      id: "test_graph",
      rankdir: "LR",
      size: "8,5",
      font: "arial",
      nodes: [
        {
          id: "node1",
          attr: {
            shape: "doublecircle",
          },
        },
        {
          id: "node2",
          attr: {
            shape: "doublecircle",
          },
        },
        {
          id: "node3",
          attr: {
            shape: "doublecircle",
          },
        },
        {
          id: "node4",
          attr: {
            shape: "diamond",
            color: "red",
          },
        },
        {
          id: "node5",
          attr: {
            shape: "square",
            color: "blue",
            width: 3,
          },
        },
        {
          id: 6,
          attr: {
            shape: "circle",
          },
        },
        {
          id: "A",
          attr: {
            shape: "circle",
          },
        },
        {
          id: "B",
          attr: {
            shape: "circle",
          },
        },
        {
          id: "C",
          attr: {
            shape: "circle",
          },
        },
      ],
      edges: [
        {
          from: "node1",
          to: "node1",
          type: "->",
          attr: {
            length: 170,
            fontSize: 12,
            label: "a",
          },
        },
        {
          from: "node2",
          to: "node3",
          type: "->",
          attr: {
            length: 170,
            fontSize: 12,
            label: "b",
          },
        },
        {
          from: "node1",
          to: "node4",
          type: "--",
          attr: {
            length: 170,
            fontSize: 12,
            label: "c",
          },
        },
        {
          from: "node3",
          to: "node4",
          type: "->",
          attr: {
            length: 170,
            fontSize: 12,
            label: "d",
          },
        },
        {
          from: "node4",
          to: "node5",
          type: "->",
          attr: {
            length: 170,
            fontSize: 12,
          },
        },
        {
          from: "node5",
          to: 6,
          type: "->",
          attr: {
            length: 170,
            fontSize: 12,
          },
        },
        {
          from: "A",
          to: {
            nodes: [
              {
                id: "B",
                attr: {
                  shape: "circle",
                },
              },
              {
                id: "C",
                attr: {
                  shape: "circle",
                },
              },
            ],
          },
          type: "->",
          attr: {
            length: 170,
            fontSize: 12,
          },
        },
      ],
      subgraphs: [
        {
          nodes: [
            {
              id: "B",
              attr: {
                shape: "circle",
              },
            },
            {
              id: "C",
              attr: {
                shape: "circle",
              },
            },
          ],
        },
      ],
    });
  });

  it("should parse backslash-escaped quotes in strings", function ({ expect }) {
    const data = String.raw`digraph { a [label="\"a\"", shape=box]; b; }`;

    expect(parseDOT(data)).toStrictEqual({
      type: "digraph",
      nodes: [{ id: "a", attr: { label: '"a"', shape: "box" } }, { id: "b" }],
    });
  });

  it("should preserve backslashes around escaped quotes in paths", function ({
    expect,
  }) {
    const data = String.raw`digraph { 27 [IconPath="\"C:\Program Files (x86)\Microsoft Office\Root\Office16\SDXHelper.exe\" -Embedding"]; }`;

    expect(parseDOT(data)).toStrictEqual({
      type: "digraph",
      nodes: [
        {
          id: 27,
          attr: {
            IconPath: String.raw`"C:\Program Files (x86)\Microsoft Office\Root\Office16\SDXHelper.exe" -Embedding`,
          },
        },
      ],
    });
  });

  it("should preserve backslash pairs before quotes", function ({ expect }) {
    const data = String.raw`digraph { a [label="C:\\"]; b [label="a\\\"b"]; }`;

    expect(parseDOT(data)).toStrictEqual({
      type: "digraph",
      nodes: [
        { id: "a", attr: { label: String.raw`C:\\` } },
        { id: "b", attr: { label: String.raw`a\\"b` } },
      ],
    });
  });

  it("should still parse doubled quotes in strings", function ({ expect }) {
    const data = 'digraph { a [label="hello ""world"""]; }';

    expect(parseDOT(data)).toStrictEqual({
      type: "digraph",
      nodes: [{ id: "a", attr: { label: 'hello "world"' } }],
    });
  });

  describe("quoted strings joined with +", function () {
    it("joins attribute values", function ({ expect }) {
      const data = 'digraph { a [label="foo" + "bar", shape=box]; }';

      expect(parseDOT(data)).toStrictEqual({
        type: "digraph",
        nodes: [{ id: "a", attr: { label: "foobar", shape: "box" } }],
      });
    });

    it("joins several strings across lines, keeping their escapes", function ({
      expect,
    }) {
      const data = String.raw`digraph { a [label="say \"hi\"" +
        "\nline 2"+"" + "!"]; }`;

      expect(parseDOT(data)).toStrictEqual({
        type: "digraph",
        nodes: [{ id: "a", attr: { label: 'say "hi"\nline 2!' } }],
      });
    });

    it("breaks lines at \\l and \\r in joined strings", function ({ expect }) {
      const data = String.raw`digraph { a [label="left\l" + "right\r" + "end"]; }`;

      expect(parseDOT(data)).toStrictEqual({
        type: "digraph",
        nodes: [{ id: "a", attr: { label: "left\nright\nend" } }],
      });
    });

    it("joins node names", function ({ expect }) {
      const { nodes, edges } = DOTToGraph(
        'digraph { "multi" + "part" -> b; "multi" + "part" [label=x] }',
      );

      expect(nodes).toStrictEqual([
        { id: "multipart", label: "x" },
        { id: "b", label: "b" },
      ]);
      expect(edges).toStrictEqual([
        { from: "multipart", to: "b", arrows: "to" },
      ]);
    });

    it("keeps a + inside a string", function ({ expect }) {
      const { nodes } = DOTToGraph('digraph { a [label="1 + " + "1"] }');

      expect(nodes).toStrictEqual([{ id: "a", label: "1 + 1" }]);
    });

    it("still rejects + before an unquoted ID", function ({ expect }) {
      expect(() => parseDOT('digraph { a [label="foo" + bar] }')).toThrow(
        SyntaxError,
      );
    });
  });

  it("recognizes mixed-case DOT keywords", function ({ expect }) {
    const data = `StRiCt DiGraph Demo {
      GRAPH [label=Example]
      Node [shape=box]
      EDGE [color=Red]
      SubGraph Cluster { A -> a }
    }`;

    expect(parseDOT(data)).toStrictEqual(
      parseDOT(`strict digraph Demo {
        graph [label=Example]
        node [shape=box]
        edge [color=Red]
        subgraph Cluster { A -> a }
      }`),
    );
  });

  it("preserves case in IDs, quoted keywords and attributes", function ({
    expect,
  }) {
    const data = 'GRAPH G { "Node" -- "EDGE"; A [MyKey=Value Node=Edge]; a }';

    expect(parseDOT(data)).toStrictEqual({
      type: "graph",
      id: "G",
      nodes: [
        { id: "Node" },
        { id: "EDGE" },
        { id: "A", attr: { MyKey: "Value", Node: "Edge" } },
        { id: "a" },
      ],
      edges: [{ from: "Node", to: "EDGE", type: "--", attr: {} }],
    });
  });

  it("applies defaults to a subgraph at the end of an edge", function ({
    expect,
  }) {
    const data =
      "DiGraph { NODE [shape=box]; EDGE [width=2]; A -> SubGraph { B C } }";
    const { nodes, edges } = DOTToGraph(data);
    expect(nodes.map((node) => node.shape)).toStrictEqual([
      "box",
      "box",
      "box",
    ]);
    expect(edges.map((edge) => [edge.from, edge.to, edge.width])).toStrictEqual(
      [
        ["A", "B", 2],
        ["A", "C", 2],
      ],
    );
  });

  describe("quoted strings that look like DOT syntax", function () {
    it.for([
      "strict",
      "graph",
      "digraph",
      "subgraph",
      "node",
      "edge",
      "{",
      "}",
      "[",
      "]",
      ";",
      "=",
      ",",
      "->",
      "--",
      "",
    ])('accepts "%s" as the name of a node', function (name, { expect }) {
      const data = `digraph { "${name}" [label=x]; a -> "${name}" -> b; "${name}" }`;
      const { nodes, edges } = DOTToGraph(data);

      expect(nodes).toStrictEqual([
        { id: name, label: "x" },
        { id: "a", label: "a" },
        { id: "b", label: "b" },
      ]);
      expect(edges).toStrictEqual([
        { from: "a", to: name, arrows: "to" },
        { from: name, to: "b", arrows: "to" },
      ]);
    });

    it("accepts them as the names of graphs and subgraphs", function ({
      expect,
    }) {
      const data = 'graph "graph" { subgraph "{" { a } }';

      expect(parseDOT(data)).toStrictEqual({
        type: "graph",
        id: "graph",
        nodes: [{ id: "a" }],
        subgraphs: [{ type: "subgraph", id: "{", nodes: [{ id: "a" }] }],
      });
    });

    it("still reads quoted attribute names and values", function ({ expect }) {
      const { nodes } = DOTToGraph(
        'digraph { a ["label"="]", "shape"="box"] }',
      );

      expect(nodes).toStrictEqual([{ id: "a", label: "]", shape: "box" }]);
    });
  });

  /**
   * DOT-format examples taken from #3015
   */
  it("properly handles newline escape sequences in strings", function ({
    expect,
  }) {
    const data = 'dinetwork {1 [label="new\nline"];}';

    const graph = parseDOT(data);

    expect(graph).toStrictEqual({
      id: "dinetwork",
      nodes: [
        {
          id: 1,
          attr: {
            label: "new\nline", // And not "new\\nline"
          },
        },
      ],
    });

    // Note the double backslashes
    const data2 =
      "digraph {" +
      "\n" +
      '\t3 [color="#0d2b7c", label="query:1230:add_q\\n0.005283\\n6.83%\\n(0.0001)\\n(0.13%)\\n17×"];' +
      "\n" +
      '\t3 -> 7 [color="#0d2a7b", fontcolor="#0d2a7b", label="0.005128\\n6.63%\\n17×"];' +
      "\n" +
      '\t5 [color="#0d1976", label="urlresolvers:537:reverse\\n0.00219\\n2.83%\\n(0.000193)\\n(0.25%)\\n29×"];' +
      "\n" +
      "}";

    const graph2 = parseDOT(data2);
    //console.log(JSON.stringify(graph, null, 2));

    expect(graph2).toStrictEqual({
      type: "digraph",
      nodes: [
        {
          id: 3,
          attr: {
            color: "#0d2b7c",
            label: "query:1230:add_q\n0.005283\n6.83%\n(0.0001)\n(0.13%)\n17×",
          },
        },
        {
          id: 7,
        },
        {
          id: 5,
          attr: {
            color: "#0d1976",
            label:
              "urlresolvers:537:reverse\n0.00219\n2.83%\n(0.000193)\n(0.25%)\n29×",
          },
        },
      ],
      edges: [
        {
          from: 3,
          to: 7,
          type: "->",
          attr: {
            color: "#0d2a7b",
            fontcolor: "#0d2a7b",
            label: "0.005128\n6.63%\n17×",
          },
        },
      ],
    });
  });

  it("breaks lines at the left and right justified escapes \\l and \\r", function ({
    expect,
  }) {
    const data = String.raw`digraph {
      a [shape=box, label="first\lsecond\rthird\nfourth"];
      b [label="C:\\left\\right"];
      a -> b [label="edge\lline"];
    }`;

    const { nodes, edges } = DOTToGraph(data);

    expect(nodes.map((node) => node.label)).toStrictEqual([
      "first\nsecond\nthird\nfourth",
      String.raw`C:\\left\\right`,
    ]);
    expect(edges.map((edge) => edge.label)).toStrictEqual(["edge\nline"]);
  });

  it("replaces \\N in node labels with the node name (#2143)", function ({
    expect,
  }) {
    const data = String.raw`digraph {
      node [label="\N"];
      1 -> 2;
      a [label="node \N"];
      b [label="C:\\N"];
      c [label="new\nline"];
    }`;

    const labels = DOTToGraph(data).nodes.map((node) => node.label);

    expect(labels).toStrictEqual([
      "1",
      "2",
      "node a",
      String.raw`C:\\N`,
      "new\nline",
    ]);
  });

  it("does not recursively expand \\N in node names", function ({ expect }) {
    const data = String.raw`digraph {
      "a\Nb";
      "c\Nd" [label="node \N"];
    }`;

    const labels = DOTToGraph(data).nodes.map((node) => node.label);

    expect(labels).toStrictEqual([String.raw`a\Nb`, String.raw`node c\Nd`]);
  });

  describe("object names in labels and tooltips", function () {
    it("replaces \\G in node labels with the graph name", function ({
      expect,
    }) {
      const data = String.raw`digraph G1 {
        a [label="\N in \G"];
        subgraph cluster_x { b [label="\G"] }
      }`;

      const labels = DOTToGraph(data).nodes.map((node) => node.label);

      expect(labels).toStrictEqual(["a in G1", "G1"]);
    });

    it("replaces \\T, \\H, \\E and \\G in edge labels", function ({ expect }) {
      const data = String.raw`digraph G1 {
        edge [label="\E"];
        a -> b;
        b -> c [label="\T to \H in \G"];
      }`;

      const labels = DOTToGraph(data).edges.map((edge) => edge.label);

      expect(labels).toStrictEqual(["a->b", "b to c in G1"]);
    });

    it("writes \\E with -- in an undirected graph", function ({ expect }) {
      const { edges } = DOTToGraph(String.raw`graph { a -- b [label="\E"] }`);

      expect(edges.map((edge) => edge.label)).toStrictEqual(["a--b"]);
    });

    it("replaces the names for each edge from a subgraph", function ({
      expect,
    }) {
      const data = String.raw`digraph { {a b} -> c [label="\T"] }`;

      const labels = DOTToGraph(data).edges.map((edge) => edge.label);

      expect(labels).toStrictEqual(["a", "b"]);
    });

    it("replaces the names and \\L in tooltips, keeping \\L for an unlabeled edge", function ({
      expect,
    }) {
      const data = String.raw`digraph G1 {
        a [tooltip="\N: \L"];
        b [label="Bee", tooltip="\L in \G"];
        a -> b [label="ab", tooltip="\E (\L)"];
        b -> a [tooltip="\E \L"];
      }`;

      const { nodes, edges } = DOTToGraph(data);

      expect(nodes.map((node) => node.title)).toStrictEqual([
        "a: a",
        "Bee in G1",
      ]);
      expect(edges.map((edge) => edge.title)).toStrictEqual([
        "a->b (ab)",
        String.raw`b->a \L`,
      ]);
    });

    it("replaces \\G with nothing in an anonymous graph", function ({
      expect,
    }) {
      const { nodes } = DOTToGraph(String.raw`digraph { a [label="[\G]"] }`);

      expect(nodes.map((node) => node.label)).toStrictEqual(["[]"]);
    });

    it("keeps escapes that have no value for the object", function ({
      expect,
    }) {
      const data = String.raw`digraph {
        a [label="[\E] \T \H \L"];
        a -> b [label="\N \L"];
      }`;

      const { nodes, edges } = DOTToGraph(data);

      expect(nodes[0].label).toBe(String.raw`[] \T \H \L`);
      expect(edges[0].label).toBe(String.raw`\N \L`);
    });

    it("leaves escaped backslashes alone", function ({ expect }) {
      const data = String.raw`digraph G1 {
        a [label="C:\\G"];
        a -> b [label="C:\\T"];
      }`;

      const { nodes, edges } = DOTToGraph(data);

      expect(nodes[0].label).toBe(String.raw`C:\\G`);
      expect(edges[0].label).toBe(String.raw`C:\\T`);
    });

    it("does not expand escapes in the names themselves", function ({
      expect,
    }) {
      const data = String.raw`digraph "\H" { "\T" -> "\G" [label="\T \H \G"] }`;

      const { edges } = DOTToGraph(data);

      expect(edges[0].label).toBe(String.raw`\T \G \H`);
    });
  });

  describe("attribute lists", function () {
    const getNodes = (data) =>
      DOTToGraph(data).nodes.map(({ id, shape, mass }) => [id, shape, mass]);

    it("adds the new default attributes to the previous ones", function ({
      expect,
    }) {
      const data = `digraph {
        node [shape=box]; a;
        node [mass=2]; b;
        node [shape=dot]; c;
      }`;

      expect(getNodes(data)).toStrictEqual([
        ["a", "box", undefined],
        ["b", "box", 2],
        ["c", "dot", 2],
      ]);
    });

    it("keeps the default attributes of a subgraph inside of it", function ({
      expect,
    }) {
      const data = `digraph {
        node [shape=box];
        subgraph { node [mass=2]; a }
        b;
      }`;

      expect(getNodes(data)).toStrictEqual([
        ["a", "box", 2],
        ["b", "box", undefined],
      ]);
    });

    it("adds up the default attributes of edges", function ({ expect }) {
      const data = "digraph { edge [color=red]; edge [label=x]; a -> b }";

      expect(DOTToGraph(data).edges).toStrictEqual([
        {
          from: "a",
          to: "b",
          arrows: "to",
          color: { color: "red" },
          label: "x",
        },
      ]);
    });

    it.for([
      "[shape=box, mass=2]",
      "[shape=box; mass=2;]",
      "[shape=box mass=2]",
      "[shape=box][mass=2]",
      "[shape=box, mass=2] []",
    ])("reads all the attributes of %s", function (list, { expect }) {
      expect(getNodes(`digraph { a ${list} }`)).toStrictEqual([
        ["a", "box", 2],
      ]);
    });
  });

  it("preserves an explicitly empty label instead of using the node name", function ({
    expect,
  }) {
    const graph = DOTToGraph('digraph { a [label=""]; b; }');

    expect(graph.nodes.map((node) => node.label)).toStrictEqual(["", "b"]);
  });

  describe("edges in subgraphs", function () {
    const getEdges = (data) =>
      DOTToGraph(data).edges.map(({ from, to }) => `${from}->${to}`);

    it("keeps the edges declared in a subgraph", function ({ expect }) {
      const data = `digraph {
        subgraph cluster_0 { a0 -> a1 -> a2; }
        subgraph cluster_1 { b0 -> b1; }
        start -> a0;
        start -> b0;
      }`;

      // Order-independent membership: compare sorted copies.
      expect(getEdges(data).toSorted()).toStrictEqual(
        ["a0->a1", "a1->a2", "b0->b1", "start->a0", "start->b0"].toSorted(),
      );
    });

    it("keeps the edges declared in a nested subgraph", function ({ expect }) {
      const data = "digraph { subgraph { a -> b; subgraph { c -> d } } -> e }";

      expect(getEdges(data).toSorted()).toStrictEqual(
        ["a->b", "c->d", "a->e", "b->e", "c->e", "d->e"].toSorted(),
      );
    });

    it("doesn't repeat the edges of a subgraph in the middle of a chain", function ({
      expect,
    }) {
      const data = "digraph { a -> { b -> c } -> d }";

      expect(getEdges(data).toSorted()).toStrictEqual(
        ["a->b", "a->c", "b->c", "b->d", "c->d"].toSorted(),
      );
    });

    it("accepts empty subgraphs as endpoints", function ({ expect }) {
      const data = "digraph { a -> {} -> b; subgraph s {} -> c; c -> d }";
      const { nodes, edges } = DOTToGraph(data);

      expect(nodes.map(({ id }) => id)).toStrictEqual(["a", "b", "c", "d"]);
      expect(edges).toStrictEqual([{ from: "c", to: "d", arrows: "to" }]);
    });

    it("connects all the nodes of a subgraph declared in several parts", function ({
      expect,
    }) {
      const data = `digraph {
        subgraph s { b }
        a -> subgraph s { c }
        subgraph s { d }
        subgraph s {} -> e
      }`;
      const edges = DOTToGraph(data).edges.map(({ from, to }) => [from, to]);

      expect(edges).toStrictEqual([
        ["a", "b"],
        ["a", "c"],
        ["b", "e"],
        ["c", "e"],
        ["d", "e"],
      ]);
    });

    it("continues the subgraphs nested in a subgraph declared in several parts", function ({
      expect,
    }) {
      const data = `digraph {
        subgraph s { subgraph t { b } }
        subgraph s { a -> subgraph t { c } }
      }`;

      expect(DOTToGraph(data).edges).toStrictEqual([
        { from: "a", to: "b", arrows: "to" },
        { from: "a", to: "c", arrows: "to" },
      ]);
    });

    it("keeps subgraphs with the same name but different parents apart", function ({
      expect,
    }) {
      const data = "digraph { subgraph s { b } { a -> subgraph s { c } } }";

      expect(DOTToGraph(data).edges).toStrictEqual([
        { from: "a", to: "c", arrows: "to" },
      ]);
    });

    it("uses the default attributes of the subgraph", function ({ expect }) {
      const data = `digraph {
        edge [color=red];
        subgraph { edge [color=blue]; a -> b }
        c -> d;
      }`;

      expect(sortedByCanonicalKey(DOTToGraph(data).edges)).toStrictEqual(
        sortedByCanonicalKey([
          { from: "a", to: "b", arrows: "to", color: { color: "blue" } },
          { from: "c", to: "d", arrows: "to", color: { color: "red" } },
        ]),
      );
    });
  });

  describe("strict graphs", function () {
    const getEdges = (data) =>
      DOTToGraph(data).edges.map(({ from, to }) => `${from}->${to}`);

    it("keeps one edge per pair of nodes", function ({ expect }) {
      expect(
        getEdges("strict digraph { a -> b; a -> b; a -> b }"),
      ).toStrictEqual(["a->b"]);
    });

    it("keeps multi-edges in a graph that is not strict", function ({
      expect,
    }) {
      expect(getEdges("digraph { a -> b; a -> b }")).toStrictEqual([
        "a->b",
        "a->b",
      ]);
    });

    it("applies the attributes of a repeated edge to the first one", function ({
      expect,
    }) {
      const data = `strict digraph {
        a -> b [color=red, label=first];
        c -> d;
        a -> b [label=second, style=dashed];
      }`;

      expect(DOTToGraph(data).edges).toStrictEqual([
        {
          from: "a",
          to: "b",
          color: { color: "red" },
          label: "second",
          dashes: true,
          arrows: "to",
        },
        { from: "c", to: "d", arrows: "to" },
      ]);
    });

    it("keeps both directions in a digraph", function ({ expect }) {
      expect(getEdges("strict digraph { a -> b; b -> a }")).toStrictEqual([
        "a->b",
        "b->a",
      ]);
    });

    it("treats both directions as one edge in an undirected graph", function ({
      expect,
    }) {
      const { edges } = DOTToGraph("strict graph { a -- b; b -- a [label=x] }");

      expect(edges).toStrictEqual([{ from: "a", to: "b", label: "x" }]);
    });

    it("merges the edges that a subgraph endpoint expands to", function ({
      expect,
    }) {
      const data = "strict digraph { a -> { b c }; a -> b; c -> c; c -> c }";

      expect(getEdges(data)).toStrictEqual(["a->b", "a->c", "c->c"]);
    });
  });

  describe("attributes of an edge chain", function () {
    const getEdges = (data, attr) =>
      DOTToGraph(data).edges.map((edge) => [edge.from, edge.to, edge[attr]]);

    it("applies the attributes to all the edges", function ({ expect }) {
      const { edges } = DOTToGraph("digraph { a -> b -> c [color=red] }");

      expect(edges).toStrictEqual([
        { from: "a", to: "b", arrows: "to", color: { color: "red" } },
        { from: "b", to: "c", arrows: "to", color: { color: "red" } },
      ]);
    });

    it("applies the attributes to the edges of a subgraph in the chain", function ({
      expect,
    }) {
      const data = "digraph { a -> { b c } -> d [label=x] }";

      expect(sortedByCanonicalKey(getEdges(data, "label"))).toStrictEqual(
        sortedByCanonicalKey([
          ["a", "b", "x"],
          ["a", "c", "x"],
          ["b", "d", "x"],
          ["c", "d", "x"],
        ]),
      );
    });

    it("overrides the default attributes in all the edges", function ({
      expect,
    }) {
      const data = "digraph { edge [label=x]; a -> b -> c [label=y]; c -> d }";

      expect(getEdges(data, "label")).toStrictEqual([
        ["a", "b", "y"],
        ["b", "c", "y"],
        ["c", "d", "x"],
      ]);
    });

    it("still accepts attributes in the middle of the chain", function ({
      expect,
    }) {
      const data = "digraph { a -> b [label=x] -> c -> d [label=y] }";

      expect(getEdges(data, "label")).toStrictEqual([
        ["a", "b", "x"],
        ["b", "c", "y"],
        ["c", "d", "y"],
      ]);
    });

    it("doesn't repeat the id attribute", function ({ expect }) {
      const data = "digraph { a -> b -> c [id=e1] }";

      expect(getEdges(data, "id")).toStrictEqual([
        ["a", "b", undefined],
        ["b", "c", "e1"],
      ]);
    });
  });

  describe("id attribute (#1848)", function () {
    let cleanupCanvasMock;
    let container;

    beforeAll(function () {
      cleanupCanvasMock = canvasMockify("<div id='mynetwork'></div>");
      container = document.getElementById("mynetwork");
    });

    afterAll(function () {
      cleanupCanvasMock();
    });

    it("keeps the edges of a node with an id attribute", function ({ expect }) {
      const graph = DOTToGraph('digraph { a [id="n1"]; b; a -> b }');
      expect(graph.nodes.map((node) => node.id)).toStrictEqual(["a", "b"]);

      const network = new Network(container, graph, { physics: false });
      try {
        expect(network.getConnectedNodes("a")).toStrictEqual(["b"]);
      } finally {
        network.destroy();
      }
    });

    it("loads nodes that share a default id attribute", function ({ expect }) {
      const graph = DOTToGraph('digraph { node [id="same"]; a; b; a -> b }');

      const network = new Network(container, graph, { physics: false });
      try {
        expect(network.getConnectedNodes("a")).toStrictEqual(["b"]);
      } finally {
        network.destroy();
      }
    });

    it("still uses the id attribute of an edge as the edge id", function ({
      expect,
    }) {
      const graph = DOTToGraph('digraph { a -> b [id="e1"] }');

      expect(graph.edges.map((edge) => edge.id)).toStrictEqual(["e1"]);
    });
  });

  describe("edge arrows", function () {
    const getArrows = (attrs) =>
      DOTToGraph(`digraph { a -> b [${attrs}] }`).edges[0].arrows;

    const dot = { enabled: true, type: "circle" };
    const box = { enabled: true, type: "box" };
    const normal = { enabled: true };
    const none = { enabled: false };

    it.for(
      [
        // Without dir only the head of the edge has an arrow.
        ["arrowhead=dot", { to: dot }],
        ["arrowhead=none", { to: none }],
        ["arrowtail=box", "to"],
        ["arrowhead=dot, arrowtail=box", { to: dot }],

        ["dir=forward", { to: normal }],
        ["arrowhead=dot, dir=forward", { to: dot }],
        ["arrowtail=box, dir=forward", { to: normal }],

        ["dir=back", { from: normal }],
        ["arrowhead=dot, dir=back", { from: normal }],
        ["arrowtail=box, dir=back", { from: box }],

        ["dir=both", { to: normal, from: normal }],
        ["arrowhead=dot, dir=both", { to: dot, from: normal }],
        ["arrowtail=box, dir=both", { to: normal, from: box }],
        ["arrowhead=dot, arrowtail=box, dir=both", { to: dot, from: box }],
        ["arrowhead=none, arrowtail=box, dir=both", { to: none, from: box }],

        ["dir=none", ""],
        ["arrowhead=dot, dir=none", ""],
        ["arrowtail=box, dir=none", ""],
      ].flatMap(([attrs, expected]) => {
        const reversed = attrs.split(", ").toReversed().join(", ");
        return [...new Set([attrs, reversed])].map((list) => [list, expected]);
      }),
    )("converts [%s]", function ([list, expected], { expect }) {
      expect(getArrows(list)).toStrictEqual(expected);
    });

    it("keeps the other attributes of the edge", function ({ expect }) {
      const graph = DOTToGraph(
        "digraph { a -> b [label=x, arrowhead=dot, arrowtail=box, dir=both, color=red] }",
      );

      expect(graph.edges).toStrictEqual([
        {
          from: "a",
          to: "b",
          label: "x",
          color: { color: "red" },
          arrows: { to: dot, from: box },
        },
      ]);
    });

    it("uses the same arrows for all the edges of a subgraph", function ({
      expect,
    }) {
      const graph = DOTToGraph("digraph { {a b} -> c [arrowhead=dot] }");

      expect(graph.edges.map((edge) => edge.arrows)).toStrictEqual([
        { to: dot },
        { to: dot },
      ]);
    });
  });

  describe("node colors", function () {
    it.for([
      ["a [color=red, fillcolor=yellow]", "yellow"],
      ["a [fillcolor=yellow, color=red]", "yellow"],
      ["node [color=red]; a [fillcolor=yellow]", "yellow"],
      ["node [fillcolor=yellow]; a [color=red]", "yellow"],

      // Without fillcolor the node is filled with color.
      ["a [color=red]", "red"],
      ['a [fillcolor="", color=red]', "red"],
      ['a [color=red, fillcolor=""]', "red"],
    ])(
      "%s fills the node with %s",
      function ([statements, background], { expect }) {
        const graph = DOTToGraph(`digraph { ${statements} }`);

        expect(graph.nodes[0].color).toStrictEqual({
          border: "red",
          background,
        });
      },
    );
  });
});
