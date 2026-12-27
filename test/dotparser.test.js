import { readFile } from "node:fs/promises";
import { URL } from "node:url";

import { expect } from "chai";

import { DOTToGraph, parseDOT } from "../lib/network/dotparser.js";
import { Network } from "../lib/network/Network.js";
import { canvasMockify } from "./canvas-mock.js";

describe("dotparser", function () {
  it("should parse a DOT file into JSON", async function () {
    const fixtureUrl = new URL("./dot.txt", import.meta.url);
    const data = await readFile(fixtureUrl, "utf8");

    const graph = parseDOT(data);

    expect(graph).to.deep.equal({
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

  it("should parse backslash-escaped quotes in strings", function () {
    const data = String.raw`digraph { a [label="\"a\"", shape=box]; b; }`;

    expect(parseDOT(data)).to.deep.equal({
      type: "digraph",
      nodes: [{ id: "a", attr: { label: '"a"', shape: "box" } }, { id: "b" }],
    });
  });

  it("should preserve backslashes around escaped quotes in paths", function () {
    const data = String.raw`digraph { 27 [IconPath="\"C:\Program Files (x86)\Microsoft Office\Root\Office16\SDXHelper.exe\" -Embedding"]; }`;

    expect(parseDOT(data)).to.deep.equal({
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

  it("should preserve backslash pairs before quotes", function () {
    const data = String.raw`digraph { a [label="C:\\"]; b [label="a\\\"b"]; }`;

    expect(parseDOT(data)).to.deep.equal({
      type: "digraph",
      nodes: [
        { id: "a", attr: { label: String.raw`C:\\` } },
        { id: "b", attr: { label: String.raw`a\\"b` } },
      ],
    });
  });

  it("should still parse doubled quotes in strings", function () {
    const data = 'digraph { a [label="hello ""world"""]; }';

    expect(parseDOT(data)).to.deep.equal({
      type: "digraph",
      nodes: [{ id: "a", attr: { label: 'hello "world"' } }],
    });
  });

  describe("quoted strings that look like DOT syntax", function () {
    [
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
    ].forEach((name) => {
      it(`accepts "${name}" as the name of a node`, function () {
        const data = `digraph { "${name}" [label=x]; a -> "${name}" -> b; "${name}" }`;
        const { nodes, edges } = DOTToGraph(data);

        expect(nodes).to.deep.equal([
          { id: name, label: "x" },
          { id: "a", label: "a" },
          { id: "b", label: "b" },
        ]);
        expect(edges).to.deep.equal([
          { from: "a", to: name, arrows: "to" },
          { from: name, to: "b", arrows: "to" },
        ]);
      });
    });

    it("accepts them as the names of graphs and subgraphs", function () {
      const data = 'graph "graph" { subgraph "{" { a } }';

      expect(parseDOT(data)).to.deep.equal({
        type: "graph",
        id: "graph",
        nodes: [{ id: "a" }],
        subgraphs: [{ type: "subgraph", id: "{", nodes: [{ id: "a" }] }],
      });
    });

    it("still reads quoted attribute names and values", function () {
      const { nodes } = DOTToGraph(
        'digraph { a ["label"="]", "shape"="box"] }',
      );

      expect(nodes).to.deep.equal([{ id: "a", label: "]", shape: "box" }]);
    });
  });

  /**
   * DOT-format examples taken from #3015
   */
  it("properly handles newline escape sequences in strings", function () {
    const data = 'dinetwork {1 [label="new\nline"];}';

    const graph = parseDOT(data);

    expect(graph).to.deep.equal({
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
      '	3 [color="#0d2b7c", label="query:1230:add_q\\n0.005283\\n6.83%\\n(0.0001)\\n(0.13%)\\n17×"];' +
      "\n" +
      '	3 -> 7 [color="#0d2a7b", fontcolor="#0d2a7b", label="0.005128\\n6.63%\\n17×"];' +
      "\n" +
      '	5 [color="#0d1976", label="urlresolvers:537:reverse\\n0.00219\\n2.83%\\n(0.000193)\\n(0.25%)\\n29×"];' +
      "\n" +
      "}";

    const graph2 = parseDOT(data2);
    //console.log(JSON.stringify(graph, null, 2));

    expect(graph2).to.deep.equal({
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

  it("replaces \\N in node labels with the node name (#2143)", function () {
    const data = String.raw`digraph {
      node [label="\N"];
      1 -> 2;
      a [label="node \N"];
      b [label="C:\\N"];
      c [label="new\nline"];
    }`;

    const labels = DOTToGraph(data).nodes.map((node) => node.label);

    expect(labels).to.deep.equal([
      "1",
      "2",
      "node a",
      String.raw`C:\\N`,
      "new\nline",
    ]);
  });

  it("does not recursively expand \\N in node names", function () {
    const data = String.raw`digraph {
      "a\Nb";
      "c\Nd" [label="node \N"];
    }`;

    const labels = DOTToGraph(data).nodes.map((node) => node.label);

    expect(labels).to.deep.equal([String.raw`a\Nb`, String.raw`node c\Nd`]);
  });

  describe("attribute lists", function () {
    const getNodes = (data) =>
      DOTToGraph(data).nodes.map(({ id, shape, mass }) => [id, shape, mass]);

    it("adds the new default attributes to the previous ones", function () {
      const data = `digraph {
        node [shape=box]; a;
        node [mass=2]; b;
        node [shape=dot]; c;
      }`;

      expect(getNodes(data)).to.deep.equal([
        ["a", "box", undefined],
        ["b", "box", 2],
        ["c", "dot", 2],
      ]);
    });

    it("keeps the default attributes of a subgraph inside of it", function () {
      const data = `digraph {
        node [shape=box];
        subgraph { node [mass=2]; a }
        b;
      }`;

      expect(getNodes(data)).to.deep.equal([
        ["a", "box", 2],
        ["b", "box", undefined],
      ]);
    });

    it("adds up the default attributes of edges", function () {
      const data = "digraph { edge [color=red]; edge [label=x]; a -> b }";

      expect(DOTToGraph(data).edges).to.deep.equal([
        {
          from: "a",
          to: "b",
          arrows: "to",
          color: { color: "red" },
          label: "x",
        },
      ]);
    });

    [
      "[shape=box, mass=2]",
      "[shape=box; mass=2;]",
      "[shape=box mass=2]",
      "[shape=box][mass=2]",
      "[shape=box, mass=2] []",
    ].forEach((list) => {
      it(`reads all the attributes of ${list}`, function () {
        expect(getNodes(`digraph { a ${list} }`)).to.deep.equal([
          ["a", "box", 2],
        ]);
      });
    });
  });

  it("preserves an explicitly empty label instead of using the node name", function () {
    const graph = DOTToGraph('digraph { a [label=""]; b; }');

    expect(graph.nodes.map((node) => node.label)).to.deep.equal(["", "b"]);
  });

  describe("edges in subgraphs", function () {
    const getEdges = (data) =>
      DOTToGraph(data).edges.map(({ from, to }) => `${from}->${to}`);

    it("keeps the edges declared in a subgraph", function () {
      const data = `digraph {
        subgraph cluster_0 { a0 -> a1 -> a2; }
        subgraph cluster_1 { b0 -> b1; }
        start -> a0;
        start -> b0;
      }`;

      expect(getEdges(data)).to.have.members([
        "a0->a1",
        "a1->a2",
        "b0->b1",
        "start->a0",
        "start->b0",
      ]);
    });

    it("keeps the edges declared in a nested subgraph", function () {
      const data = "digraph { subgraph { a -> b; subgraph { c -> d } } -> e }";

      expect(getEdges(data)).to.have.members([
        "a->b",
        "c->d",
        "a->e",
        "b->e",
        "c->e",
        "d->e",
      ]);
    });

    it("doesn't repeat the edges of a subgraph in the middle of a chain", function () {
      const data = "digraph { a -> { b -> c } -> d }";

      expect(getEdges(data)).to.have.members([
        "a->b",
        "a->c",
        "b->c",
        "b->d",
        "c->d",
      ]);
    });

    it("accepts empty subgraphs as endpoints", function () {
      const data = "digraph { a -> {} -> b; subgraph s {} -> c; c -> d }";
      const { nodes, edges } = DOTToGraph(data);

      expect(nodes.map(({ id }) => id)).to.deep.equal(["a", "b", "c", "d"]);
      expect(edges).to.deep.equal([{ from: "c", to: "d", arrows: "to" }]);
    });

    it("connects all the nodes of a subgraph declared in several parts", function () {
      const data = `digraph {
        subgraph s { b }
        a -> subgraph s { c }
        subgraph s { d }
        subgraph s {} -> e
      }`;
      const edges = DOTToGraph(data).edges.map(({ from, to }) => [from, to]);

      expect(edges).to.deep.equal([
        ["a", "b"],
        ["a", "c"],
        ["b", "e"],
        ["c", "e"],
        ["d", "e"],
      ]);
    });

    it("continues the subgraphs nested in a subgraph declared in several parts", function () {
      const data = `digraph {
        subgraph s { subgraph t { b } }
        subgraph s { a -> subgraph t { c } }
      }`;

      expect(DOTToGraph(data).edges).to.deep.equal([
        { from: "a", to: "b", arrows: "to" },
        { from: "a", to: "c", arrows: "to" },
      ]);
    });

    it("keeps subgraphs with the same name but different parents apart", function () {
      const data = "digraph { subgraph s { b } { a -> subgraph s { c } } }";

      expect(DOTToGraph(data).edges).to.deep.equal([
        { from: "a", to: "c", arrows: "to" },
      ]);
    });

    it("uses the default attributes of the subgraph", function () {
      const data = `digraph {
        edge [color=red];
        subgraph { edge [color=blue]; a -> b }
        c -> d;
      }`;

      expect(DOTToGraph(data).edges).to.have.deep.members([
        { from: "a", to: "b", arrows: "to", color: { color: "blue" } },
        { from: "c", to: "d", arrows: "to", color: { color: "red" } },
      ]);
    });
  });

  describe("attributes of an edge chain", function () {
    const getEdges = (data, attr) =>
      DOTToGraph(data).edges.map((edge) => [edge.from, edge.to, edge[attr]]);

    it("applies the attributes to all the edges", function () {
      const { edges } = DOTToGraph("digraph { a -> b -> c [color=red] }");

      expect(edges).to.deep.equal([
        { from: "a", to: "b", arrows: "to", color: { color: "red" } },
        { from: "b", to: "c", arrows: "to", color: { color: "red" } },
      ]);
    });

    it("applies the attributes to the edges of a subgraph in the chain", function () {
      const data = "digraph { a -> { b c } -> d [label=x] }";

      expect(getEdges(data, "label")).to.have.deep.members([
        ["a", "b", "x"],
        ["a", "c", "x"],
        ["b", "d", "x"],
        ["c", "d", "x"],
      ]);
    });

    it("overrides the default attributes in all the edges", function () {
      const data = "digraph { edge [label=x]; a -> b -> c [label=y]; c -> d }";

      expect(getEdges(data, "label")).to.deep.equal([
        ["a", "b", "y"],
        ["b", "c", "y"],
        ["c", "d", "x"],
      ]);
    });

    it("still accepts attributes in the middle of the chain", function () {
      const data = "digraph { a -> b [label=x] -> c -> d [label=y] }";

      expect(getEdges(data, "label")).to.deep.equal([
        ["a", "b", "x"],
        ["b", "c", "y"],
        ["c", "d", "y"],
      ]);
    });

    it("doesn't repeat the id attribute", function () {
      const data = "digraph { a -> b -> c [id=e1] }";

      expect(getEdges(data, "id")).to.deep.equal([
        ["a", "b", undefined],
        ["b", "c", "e1"],
      ]);
    });
  });

  describe("id attribute (#1848)", function () {
    before(function () {
      this.jsdom_global = canvasMockify("<div id='mynetwork'></div>");
      this.container = document.getElementById("mynetwork");
    });

    after(function () {
      this.jsdom_global();
    });

    it("keeps the edges of a node with an id attribute", function () {
      const graph = DOTToGraph('digraph { a [id="n1"]; b; a -> b }');
      expect(graph.nodes.map((node) => node.id)).to.deep.equal(["a", "b"]);

      const network = new Network(this.container, graph, { physics: false });
      try {
        expect(network.getConnectedNodes("a")).to.deep.equal(["b"]);
      } finally {
        network.destroy();
      }
    });

    it("loads nodes that share a default id attribute", function () {
      const graph = DOTToGraph('digraph { node [id="same"]; a; b; a -> b }');

      const network = new Network(this.container, graph, { physics: false });
      try {
        expect(network.getConnectedNodes("a")).to.deep.equal(["b"]);
      } finally {
        network.destroy();
      }
    });

    it("still uses the id attribute of an edge as the edge id", function () {
      const graph = DOTToGraph('digraph { a -> b [id="e1"] }');

      expect(graph.edges.map((edge) => edge.id)).to.deep.equal(["e1"]);
    });
  });

  describe("edge arrows", function () {
    const getArrows = (attrs) =>
      DOTToGraph(`digraph { a -> b [${attrs}] }`).edges[0].arrows;

    const dot = { enabled: true, type: "circle" };
    const box = { enabled: true, type: "box" };
    const normal = { enabled: true };
    const none = { enabled: false };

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
    ].forEach(([attrs, expected]) => {
      const reversed = attrs.split(", ").toReversed().join(", ");

      new Set([attrs, reversed]).forEach((list) => {
        it(`converts [${list}]`, function () {
          expect(getArrows(list)).to.deep.equal(expected);
        });
      });
    });

    it("keeps the other attributes of the edge", function () {
      const graph = DOTToGraph(
        "digraph { a -> b [label=x, arrowhead=dot, arrowtail=box, dir=both, color=red] }",
      );

      expect(graph.edges).to.deep.equal([
        {
          from: "a",
          to: "b",
          label: "x",
          color: { color: "red" },
          arrows: { to: dot, from: box },
        },
      ]);
    });

    it("uses the same arrows for all the edges of a subgraph", function () {
      const graph = DOTToGraph("digraph { {a b} -> c [arrowhead=dot] }");

      expect(graph.edges.map((edge) => edge.arrows)).to.deep.equal([
        { to: dot },
        { to: dot },
      ]);
    });
  });
});
