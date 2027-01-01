// Compile-time checks for the Network constructor and setData.
import { DataSet, DataView } from "vis-data";

import { Network } from "../lib/network/Network.js";
import type {
  Edge,
  KeyedEdge,
  KeyedNode,
  Node,
} from "../lib/network/Network.js";

declare const container: HTMLElement;

const nodes = new DataSet<KeyedNode<"key">, "key">([{ key: "a" }], {
  fieldId: "key",
});
const edges = new DataSet<KeyedEdge<"link">, "link">(
  [{ link: 0, from: "a", to: "a" }],
  { fieldId: "link" },
);
const network = new Network(container, { nodes, edges: new DataView(edges) });
network.setData({ nodes: new DataView(nodes), edges });

const arrays = { nodes: [{ id: 1 }], edges: [{ from: 1, to: 1 }] };
const plain = new Network(container, arrays);
plain.setData({ nodes: new DataSet<Node>(), edges: new DataSet<Edge>() });

const mixed = new Network<"key" | "id">(container, { nodes, edges: [] });
mixed.setData(arrays);
mixed.setData({ nodes, edges: arrays.edges });

// @ts-expect-error The inferred node key is "key".
network.setData({ nodes: new DataSet<Node>() });
// @ts-expect-error The inferred edge key is "link".
network.setData({ edges: new DataSet<Edge>() });
// @ts-expect-error Arrays have no fieldId.
network.setData({ nodes: arrays.nodes });
// @ts-expect-error Plain arrays use "id".
plain.setData({ nodes });
// @ts-expect-error Networks with different keys are not interchangeable.
network satisfies Network;
