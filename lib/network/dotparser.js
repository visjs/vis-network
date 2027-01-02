// mapping of attributes from DOT (the keys) to vis.js (the values)
const NODE_ATTR_MAPPING = {
  fontsize: "font.size",
  fontcolor: "font.color",
  labelfontcolor: "font.color",
  fontname: "font.face",
  color: "color.border",
  fillcolor: "color.background",
  tooltip: "title",
  labeltooltip: "title",
};
const EDGE_ATTR_MAPPING = Object.create(NODE_ATTR_MAPPING);
EDGE_ATTR_MAPPING.color = "color.color";
EDGE_ATTR_MAPPING.style = "dashes";

// token types enumeration
const TOKENTYPE = {
  NULL: 0,
  DELIMITER: 1,
  IDENTIFIER: 2,
  UNKNOWN: 3,
};

// map with all delimiters
const DELIMITERS = {
  "{": true,
  "}": true,
  "[": true,
  "]": true,
  ";": true,
  "=": true,
  ",": true,

  "->": true,
  "--": true,
};

let dot = ""; // current dot file
let index = 0; // current index in dot file
let c = ""; // current token character in expr
let token = ""; // current token
let tokenType = TOKENTYPE.NULL; // type of the token
let identifier = ""; // value of the token if it is an identifier

/**
 * Get the first character from the dot file.
 * The character is stored into the char c. If the end of the dot file is
 * reached, the function puts an empty string in c.
 */
function first() {
  index = 0;
  c = dot.charAt(0);
}

/**
 * Get the next character from the dot file.
 * The character is stored into the char c. If the end of the dot file is
 * reached, the function puts an empty string in c.
 */
function next() {
  index++;
  c = dot.charAt(index);
}

/**
 * Preview the next character from the dot file.
 * @returns {string} cNext
 */
function nextPreview() {
  return dot.charAt(index + 1);
}

/**
 * Test whether given character is alphabetic or numeric ( a-zA-Z_0-9.:# )
 * @param {string} c
 * @param {boolean} allowColon
 * @returns {boolean} isAlphaNumeric
 */
function isAlphaNumeric(c, allowColon) {
  const charCode = c.charCodeAt(0);

  if (charCode < 47) {
    // #.
    return charCode === 35 || charCode === 46;
  }
  if (charCode < 59) {
    // 0-9 and, outside node endpoints, :
    return charCode > 47 && (charCode !== 58 || allowColon);
  }
  if (charCode < 91) {
    // A-Z
    return charCode > 64;
  }
  if (charCode < 96) {
    // _
    return charCode === 95;
  }
  if (charCode < 123) {
    // a-z
    return charCode > 96;
  }

  return false;
}

/**
 * Merge all options of object b into object b
 * @param {object} a
 * @param {object} b
 * @returns {object} a
 */
function merge(a, b) {
  if (!a) {
    a = {};
  }

  if (b) {
    for (const name in b) {
      if (b.hasOwnProperty(name)) {
        a[name] = b[name];
      }
    }
  }
  return a;
}

/**
 * Set a value in an object, where the provided parameter name can be a
 * path with nested parameters. For example:
 *
 * const obj = {a: 2};
 * setValue(obj, 'b.c', 3);     // obj = {a: 2, b: {c: 3}}
 * @param {object} obj
 * @param {string} path  A parameter name or dot-separated parameter path,
 *                      like "color.highlight.border".
 * @param {*} value
 */
function setValue(obj, path, value) {
  const keys = path.split(".");
  let o = obj;
  while (keys.length) {
    const key = keys.shift();
    if (keys.length) {
      // this isn't the end point
      if (!o[key]) {
        o[key] = {};
      }
      o = o[key];
    } else {
      // this is the end point
      o[key] = value;
    }
  }
}

/**
 * Add a node to a graph object. If there is already a node with
 * the same id, their attributes will be merged.
 * @param {object} graph
 * @param {object} node
 */
function addNode(graph, node) {
  let i, len;
  let current = null;

  // find root graph (in case of subgraph)
  const graphs = [graph]; // list with all graphs from current graph to root graph
  let root = graph;
  while (root.parent) {
    graphs.push(root.parent);
    root = root.parent;
  }

  // find existing node (at root level) by its id
  if (root.nodes) {
    for (i = 0, len = root.nodes.length; i < len; i++) {
      if (node.id === root.nodes[i].id) {
        current = root.nodes[i];
        break;
      }
    }
  }

  if (!current) {
    // this is a new node
    current = {
      id: node.id,
    };
    if (graph.node) {
      // clone default attributes
      current.attr = merge(current.attr, graph.node);
    }
  }

  // add node to this (sub)graph and all its parent graphs
  for (i = graphs.length - 1; i >= 0; i--) {
    const g = graphs[i];

    if (!g.nodes) {
      g.nodes = [];
    }
    if (g.nodes.indexOf(current) === -1) {
      g.nodes.push(current);
    }
  }

  // merge attributes
  if (node.attr) {
    current.attr = merge(current.attr, node.attr);
  }
}

/**
 * Add an edge to a graph object
 * @param {object} graph
 * @param {object} edge
 */
function addEdge(graph, edge) {
  if (!graph.edges) {
    graph.edges = [];
  }
  graph.edges.push(edge);
  if (graph.edge) {
    const attr = merge({}, graph.edge); // clone default attributes
    edge.attr = merge(attr, edge.attr); // merge attributes
  }
}

/**
 * Create an edge to a graph object
 * @param {object} graph
 * @param {string | number | object} from
 * @param {string | number | object} to
 * @param {string} type
 * @param {object | null} attr
 * @returns {object} edge
 */
function createEdge(graph, from, to, type, attr) {
  const edge = {
    from: from,
    to: to,
    type: type,
  };

  if (graph.edge) {
    edge.attr = merge({}, graph.edge); // clone default attributes
  }
  edge.attr = merge(edge.attr || {}, attr); // merge attributes

  // Move arrows attribute from attr to edge temporally created in
  // parseAttributeList().
  if (attr != null) {
    if (attr.hasOwnProperty("arrows") && attr["arrows"] != null) {
      edge["arrows"] = { to: { enabled: true, type: attr.arrows.type } };
    }
  }
  return edge;
}

/**
 * Get next token in the current dot file.
 * The token and token type are available as token/identifier and tokenType
 * @param {boolean} options.allowColon Keep colons in unquoted graph names and attribute values.
 * @param {boolean} options.allowHTMLLikeLabel Whether to accept an angle-delimited label value.
 */
function getToken({ allowColon = false, allowHTMLLikeLabel = false } = {}) {
  tokenType = TOKENTYPE.NULL;
  token = "";

  // skip over whitespaces
  while (c === " " || c === "\t" || c === "\n" || c === "\r") {
    // space, tab, enter
    next();
  }

  let isComment;
  do {
    isComment = false;

    // skip comment
    if (c === "#") {
      // find the previous non-space character
      let i = index - 1;
      while (dot.charAt(i) === " " || dot.charAt(i) === "\t") {
        i--;
      }
      if (dot.charAt(i) === "\n" || dot.charAt(i) === "") {
        // the # is at the start of a line, this is indeed a line comment
        while (c != "" && c != "\n") {
          next();
        }
        isComment = true;
      }
    }
    if (c === "/" && nextPreview() === "/") {
      // skip line comment
      while (c != "" && c != "\n") {
        next();
      }
      isComment = true;
    }
    if (c === "/" && nextPreview() === "*") {
      // skip block comment
      while (c != "") {
        if (c === "*" && nextPreview() === "/") {
          // end of block comment found. skip these last two characters
          next();
          next();
          break;
        } else {
          next();
        }
      }
      isComment = true;
    }

    // skip over whitespaces
    while (c === " " || c === "\t" || c === "\n" || c === "\r") {
      // space, tab, enter
      next();
    }
  } while (isComment);

  // check for end of dot file
  if (c === "") {
    // token is still empty
    tokenType = TOKENTYPE.DELIMITER;
    return;
  }

  // check for delimiters consisting of 2 characters
  const c2 = c + nextPreview();
  if (DELIMITERS[c2]) {
    tokenType = TOKENTYPE.DELIMITER;
    token = c2;
    next();
    next();
    return;
  }

  // check for delimiters consisting of 1 character
  if (DELIMITERS[c] || (c === ":" && !allowColon)) {
    tokenType = TOKENTYPE.DELIMITER;
    token = c;
    next();
    return;
  }

  // check for an identifier (number or string)
  // TODO: more precise parsing of numbers/strings
  if (isAlphaNumeric(c, allowColon) || c === "-") {
    token += c;
    next();

    while (isAlphaNumeric(c, allowColon)) {
      token += c;
      next();
    }
    if (token === "false") {
      token = false; // convert to boolean
    } else if (token === "true") {
      token = true; // convert to boolean
    } else if (!isNaN(Number(token))) {
      token = Number(token); // convert to number
    }
    tokenType = TOKENTYPE.IDENTIFIER;
    identifier = token;
    return;
  }

  // Only label values accept this subset of Graphviz HTML-like strings.
  // Produce plain canvas text, not HTML, and leave quoted DOT strings alone.
  if (allowHTMLLikeLabel && c === "<") {
    const label = /<((?:[^<>]|<br\s*\/>)*)>/iy;
    label.lastIndex = index;
    const match = label.exec(dot);
    if (!match) {
      throw newSyntaxError(
        "Expected a text-only label with optional <BR/> breaks",
      );
    }
    const entities = {
      amp: "&",
      lt: "<",
      gt: ">",
      quot: '"',
      apos: "'",
      le: "≤",
      ge: "≥",
    };
    token = match[1]
      .replace(/[\t\r\n]/g, "")
      .replace(/<br\s*\/>/gi, "\n")
      .replace(/&(amp|lt|gt|quot|apos|le|ge);/g, (_, name) => entities[name]);
    tokenType = TOKENTYPE.IDENTIFIER;
    identifier = token;
    index = label.lastIndex;
    c = dot.charAt(index);
    return;
  }

  // check for a string enclosed by double quotes
  if (c === '"') {
    // Strings joined with "+" are one string: "foo" + "bar" is "foobar"
    do {
      next();
      while (c != "" && (c != '"' || (c === '"' && nextPreview() === '"'))) {
        if (c === '"') {
          // skip the escape character
          token += c;
          next();
        } else if (c === "\\" && nextPreview() === "\\") {
          token += c;
          next();
          token += c;
        } else if (c === "\\" && nextPreview() === '"') {
          token += '"';
          next();
        } else if (
          c === "\\" &&
          (nextPreview() === "n" ||
            nextPreview() === "l" ||
            nextPreview() === "r")
        ) {
          // Honor the line break escapes: Graphviz centers a line that ends in
          // \n and justifies one that ends in \l or \r left or right. Labels
          // have one alignment here, so all three break the line.
          token += "\n";
          next();
        } else {
          token += c;
        }
        next();
      }
      if (c != '"') {
        throw newSyntaxError('End of string " expected');
      }
      next();
    } while (skipToConcatenatedString());
    tokenType = TOKENTYPE.IDENTIFIER;
    identifier = token;
    token = `"${token}"`;
    return;
  }

  // something unknown is found, wrong characters, a syntax error
  tokenType = TOKENTYPE.UNKNOWN;
  while (c != "") {
    token += c;
    next();
  }
  throw new SyntaxError('Syntax error in part "' + chop(token, 30) + '"');
}

/**
 * Move to the opening quote of a string joined to the previous one with "+".
 * Nothing is skipped when no such string follows.
 * @returns {boolean} Whether a joined string follows.
 */
function skipToConcatenatedString() {
  const concatenation = /[ \t\n\r]*\+[ \t\n\r]*"/y;
  concatenation.lastIndex = index;
  if (!concatenation.test(dot)) {
    return false;
  }
  index = concatenation.lastIndex - 1;
  c = dot.charAt(index);
  return true;
}

/**
 * Compare only keywords case-insensitively. Quoted tokens keep their quotes.
 * @param {string} keyword Lowercase DOT keyword
 * @returns {boolean} Whether the current token matches
 */
function isKeyword(keyword) {
  return (
    typeof token === "string" &&
    token.length === keyword.length &&
    token.toLowerCase() === keyword
  );
}

/**
 * Parse a graph.
 * @returns {object} graph
 */
function parseGraph() {
  const graph = {};

  first();
  getToken();

  // optional strict keyword
  if (isKeyword("strict")) {
    graph.strict = true;
    getToken();
  }

  // graph or digraph keyword
  if (isKeyword("graph") || isKeyword("digraph")) {
    graph.type = token.toLowerCase();
    getToken({ allowColon: true });
  }

  // optional graph id
  if (tokenType === TOKENTYPE.IDENTIFIER) {
    graph.id = identifier;
    getToken();
  }

  // open angle bracket
  if (token != "{") {
    throw newSyntaxError("Angle bracket { expected");
  }
  getToken();

  // statements
  parseStatements(graph);

  // close angle bracket
  if (token != "}") {
    throw newSyntaxError("Angle bracket } expected");
  }
  getToken();

  // end of file
  if (token !== "") {
    throw newSyntaxError("End of file expected");
  }
  getToken();

  // remove temporary default options
  delete graph.node;
  delete graph.edge;
  delete graph.graph;

  return graph;
}

/**
 * Parse a list with statements.
 * @param {object} graph
 */
function parseStatements(graph) {
  while (token !== "" && token != "}") {
    parseStatement(graph);
    if (token === ";") {
      getToken();
    }
  }
}

/**
 * Parse a single statement. Can be a an attribute statement, node
 * statement, a series of node statements and edge statements, or a
 * parameter.
 * @param {object} graph
 */
function parseStatement(graph) {
  // parse subgraph
  const subgraph = parseSubgraph(graph);
  if (subgraph) {
    // edge statements
    parseEdge(graph, subgraph);

    return;
  }

  // parse an attribute statement
  const attr = parseAttributeStatement(graph);
  if (attr) {
    return;
  }

  // parse node
  if (tokenType != TOKENTYPE.IDENTIFIER) {
    throw newSyntaxError("Identifier expected");
  }
  const id = identifier; // id can be a string or a number
  getToken();

  if (token === "=") {
    // id statement
    getToken({ allowColon: true });
    if (tokenType != TOKENTYPE.IDENTIFIER) {
      throw newSyntaxError("Identifier expected");
    }
    graph[id] = identifier;
    getToken();
    // TODO: implement comma separated list with "a_list: ID=ID [','] [a_list] "
  } else {
    skipPort();
    parseNodeStatement(graph, id);
  }
}

/**
 * Parse a subgraph
 * @param {object} graph    parent graph object
 * @returns {object | null} subgraph
 */
function parseSubgraph(graph) {
  let subgraph = null;

  // optional subgraph keyword
  if (isKeyword("subgraph")) {
    subgraph = {};
    subgraph.type = "subgraph";
    getToken({ allowColon: true });

    // optional graph id
    if (tokenType === TOKENTYPE.IDENTIFIER) {
      subgraph.id = identifier;
      getToken();
    }
  }

  // open angle bracket
  if (token === "{") {
    getToken();

    if (!subgraph) {
      subgraph = {};
    }

    // a subgraph can be declared in several parts with the same name
    const declared =
      subgraph.id !== undefined &&
      graph.subgraphs?.find(({ id }) => id === subgraph.id);
    if (declared) {
      subgraph = declared;
    } else {
      subgraph.nodes = [];
    }
    subgraph.parent = graph;
    subgraph.node = graph.node;
    subgraph.edge = graph.edge;
    subgraph.graph = graph.graph;

    // statements
    parseStatements(subgraph);

    // close angle bracket
    if (token != "}") {
      throw newSyntaxError("Angle bracket } expected");
    }
    getToken();

    // remove temporary default options
    delete subgraph.node;
    delete subgraph.edge;
    delete subgraph.graph;
    delete subgraph.parent;

    // register at the parent graph
    if (!declared) {
      if (!graph.subgraphs) {
        graph.subgraphs = [];
      }
      graph.subgraphs.push(subgraph);
    }

    // An edge only connects the nodes declared so far, not the ones that a later
    // part of the subgraph adds.
    return { ...subgraph, nodes: [...subgraph.nodes] };
  }

  return subgraph;
}

/**
 * parse an attribute statement like "node [shape=circle fontSize=16]".
 * Available keywords are 'node', 'edge', 'graph'.
 * The attributes are added to the previous default attributes.
 * @param {object} graph
 * @returns {string | null} keyword Returns the name of the parsed attribute
 *                                  (node, edge, graph), or null if nothing
 *                                  is parsed.
 */
function parseAttributeStatement(graph) {
  // attribute statements
  if (isKeyword("node")) {
    getToken();

    // node attributes
    graph.node = merge(merge({}, graph.node), parseAttributeList());
    return "node";
  } else if (isKeyword("edge")) {
    getToken();

    // edge attributes
    graph.edge = merge(merge({}, graph.edge), parseAttributeList());
    return "edge";
  } else if (isKeyword("graph")) {
    getToken();

    // graph attributes
    graph.graph = merge(merge({}, graph.graph), parseAttributeList());
    return "graph";
  }

  return null;
}

/**
 * Consume an optional DOT port (:name or :name:compass). Vis Network
 * connects to the node itself, not to a specific port on its shape.
 */
function skipPort() {
  for (
    let i = 0;
    i < 2 && tokenType === TOKENTYPE.DELIMITER && token === ":";
    i++
  ) {
    getToken();
    if (tokenType !== TOKENTYPE.IDENTIFIER) {
      throw newSyntaxError("Port identifier expected");
    }
    getToken();
  }
}

/**
 * parse a node statement
 * @param {object} graph
 * @param {string | number} id
 */
function parseNodeStatement(graph, id) {
  // node statement
  const node = {
    id: id,
  };
  const attr = parseAttributeList();
  if (attr) {
    node.attr = attr;
  }
  addNode(graph, node);

  // edge statements
  parseEdge(graph, id);
}

/**
 * Parse an edge or a series of edges
 * @param {object} graph
 * @param {string | number} from        Id of the from node
 */
function parseEdge(graph, from) {
  let chain = []; // edges that don't have their attributes yet

  while (token === "->" || token === "--") {
    let to;
    const type = token;
    getToken();

    const subgraph = parseSubgraph(graph);
    if (subgraph) {
      to = subgraph;
    } else {
      if (tokenType != TOKENTYPE.IDENTIFIER) {
        throw newSyntaxError("Identifier or subgraph expected");
      }
      to = identifier;
      addNode(graph, {
        id: to,
      });
      getToken();
      skipPort();
    }

    chain.push({ from, to, type });

    // parse edge attributes
    const attr = parseAttributeList();

    // create the edges, the attributes belong to all the edges of the chain
    if (attr || (token !== "->" && token !== "--")) {
      chain.forEach((edge, i) => {
        const edgeAttr = merge({}, attr);
        if (i < chain.length - 1) {
          // ids have to be unique, only the last edge keeps it
          delete edgeAttr.id;
        }
        addEdge(
          graph,
          createEdge(graph, edge.from, edge.to, edge.type, edgeAttr),
        );
      });
      chain = [];
    }

    from = to;
  }
}

/**
 * Merge 'dir', 'arrowhead' and 'arrowtail' into a single 'arrows' attribute.
 * As explained in [1], 'dir' selects which arrows are drawn: 'arrowhead' only
 * has an effect with 'forward' and 'both', 'arrowtail' only with 'back' and
 * 'both'. Without 'dir' the tail has no arrow.
 * [1] https://www.graphviz.org/doc/info/attrs.html#h:undir_note
 * @param {object[]} attr_list  Array of objects of attribute set
 * @returns {object[]} attr_list  Updated attr_list
 */
function parseArrowAttributes(attr_list) {
  let attr;
  let dir_type;
  let to;
  let from;
  const other_attrs = [];
  for (const item of attr_list) {
    if (item.name === "dir") {
      dir_type = item.value;
    } else if (item.name === "arrowhead") {
      to = item.value;
    } else if (item.name === "arrowtail") {
      from = item.value;
    } else {
      other_attrs.push(item);
      continue;
    }
    attr = item.attr;
  }

  let arrows;
  if (dir_type === undefined) {
    if (to === undefined) {
      return other_attrs;
    }
    arrows = { to };
  } else if (dir_type === "both") {
    arrows = { to: to ?? { enabled: true }, from: from ?? { enabled: true } };
  } else if (dir_type === "forward") {
    arrows = { to: to ?? { enabled: true } };
  } else if (dir_type === "back") {
    arrows = { from: from ?? { enabled: true } };
  } else if (dir_type === "none") {
    arrows = "";
  } else {
    throw newSyntaxError('Invalid dir type "' + dir_type + '"');
  }

  return [...other_attrs, { attr, name: "arrows", value: arrows }];
}

/**
 * Parse a set with attributes,
 * for example [label="1.000", shape=solid]
 * @returns {object | null} attr
 */
function parseAttributeList() {
  let i;
  let attr = null;

  // edge styles of dot and vis
  const edgeStyles = {
    dashed: true,
    solid: false,
    dotted: [1, 5],
  };

  /**
   * Define arrow types.
   * vis currently supports types defined in 'arrowTypes'.
   * Details of arrow shapes are described in
   * http://www.graphviz.org/content/arrow-shapes
   */
  const arrowTypes = {
    dot: "circle",
    box: "box",
    crow: "crow",
    curve: "curve",
    icurve: "inv_curve",
    normal: "triangle",
    inv: "inv_triangle",
    diamond: "diamond",
    tee: "bar",
    vee: "vee",
  };

  /**
   * 'attr_list' contains attributes for checking if some of them are affected
   * later. For instance, both of 'arrowhead' and 'dir' (edge style defined
   * in DOT) make changes to 'arrows' attribute in vis.
   */
  let attr_list = [];
  const attr_names = []; // used for checking the case.

  // parse attributes
  while (token === "[") {
    getToken();
    attr ??= {}; // consecutive lists are a single set of attributes
    while (token !== "" && token != "]") {
      if (tokenType != TOKENTYPE.IDENTIFIER) {
        throw newSyntaxError("Attribute name expected");
      }
      const name = identifier;

      getToken();
      if (token != "=") {
        throw newSyntaxError("Equal sign = expected");
      }
      getToken({ allowColon: true, allowHTMLLikeLabel: name === "label" });

      if (tokenType != TOKENTYPE.IDENTIFIER) {
        throw newSyntaxError("Attribute value expected");
      }
      let value = identifier;

      // convert from dot style to vis
      if (name === "style") {
        value = edgeStyles[value];
      }

      if (name === "arrowhead" || name === "arrowtail") {
        value =
          value === "none"
            ? { enabled: false }
            : { enabled: true, type: arrowTypes[value] };
      }

      attr_list.push({ attr: attr, name: name, value: value });
      attr_names.push(name);

      getToken();
      if (token === "," || token === ";") {
        getToken();
      }
    }

    if (token != "]") {
      throw newSyntaxError("Bracket ] expected");
    }
    getToken();
  }

  attr_list = parseArrowAttributes(attr_list);

  // parse 'penwidth'
  let nof_attr_list;
  if (attr_names.includes("penwidth")) {
    const tmp_attr_list = [];

    nof_attr_list = attr_list.length;
    for (i = 0; i < nof_attr_list; i++) {
      // exclude 'width' from attr_list if 'penwidth' exists
      if (attr_list[i].name !== "width") {
        if (attr_list[i].name === "penwidth") {
          attr_list[i].name = "width";
        }
        tmp_attr_list.push(attr_list[i]);
      }
    }
    attr_list = tmp_attr_list;
  }

  nof_attr_list = attr_list.length;
  for (i = 0; i < nof_attr_list; i++) {
    setValue(attr_list[i].attr, attr_list[i].name, attr_list[i].value);
  }

  return attr;
}

/**
 * Create a syntax error with extra information on current token and index.
 * @param {string} message
 * @returns {SyntaxError} err
 */
function newSyntaxError(message) {
  return new SyntaxError(
    message + ', got "' + chop(token, 30) + '" (char ' + index + ")",
  );
}

/**
 * Chop off text after a maximum length
 * @param {string} text
 * @param {number} maxLength
 * @returns {string}
 */
function chop(text, maxLength) {
  return text.length <= maxLength ? text : text.substr(0, 27) + "...";
}

/**
 * Execute a function fn for each pair of elements in two arrays
 * @param {Array | *} array1
 * @param {Array | *} array2
 * @param {Function} fn
 */
function forEach2(array1, array2, fn) {
  if (Array.isArray(array1)) {
    array1.forEach(function (elem1) {
      if (Array.isArray(array2)) {
        array2.forEach(function (elem2) {
          fn(elem1, elem2);
        });
      } else {
        fn(elem1, array2);
      }
    });
  } else {
    if (Array.isArray(array2)) {
      array2.forEach(function (elem2) {
        fn(array1, elem2);
      });
    } else {
      fn(array1, array2);
    }
  }
}

/**
 * Set a nested property on an object
 * When nested objects are missing, they will be created.
 * For example setProp({}, 'font.color', 'red') will return {font: {color: 'red'}}
 * @param {object} object
 * @param {string} path   A dot separated string like 'font.color'
 * @param {*} value       Value for the property
 * @returns {object} Returns the original object, allows for chaining.
 */
function setProp(object, path, value) {
  const names = path.split(".");
  const prop = names.pop();

  // traverse over the nested objects
  let obj = object;
  for (let i = 0; i < names.length; i++) {
    const name = names[i];
    if (!(name in obj)) {
      obj[name] = {};
    }
    obj = obj[name];
  }

  // set the property value
  obj[prop] = value;

  return object;
}

/**
 * Convert an object with DOT attributes to their vis.js equivalents.
 * @param {object} attr     Object with DOT attributes
 * @param {object} mapping
 * @returns {object}         Returns an object with vis.js attributes
 */
function convertAttr(attr, mapping) {
  const converted = {};

  for (const prop in attr) {
    if (attr.hasOwnProperty(prop)) {
      const visProp = mapping[prop];
      if (typeof visProp === "string") {
        setProp(converted, visProp, attr[prop]);
      } else {
        setProp(converted, prop, attr[prop]);
      }
    }
  }

  return converted;
}

/**
 * Replace DOT escapes such as "\N" in a label or tooltip with their values.
 * @param {string} text
 * @param {Record<string, string>} valueByEscapeLetter
 * @returns {string}
 */
function replaceEscapes(text, valueByEscapeLetter) {
  return text.replace(
    /\\(\\|[GNETHL])/g,
    (match, escapeLetter) => valueByEscapeLetter[escapeLetter] ?? match,
  );
}

/**
 * Collect the edges of a graph and of all the subgraphs nested in it. Unlike
 * nodes, edges are only stored in the (sub)graph where they were declared.
 * @param {object} graph
 * @returns {object[]} edges
 */
function collectEdges(graph) {
  return [
    ...(graph.subgraphs ?? []).flatMap(collectEdges),
    ...(graph.edges ?? []),
  ];
}

/**
 * Convert a string containing a graph in DOT language into a map containing
 * with nodes and edges in the format of graph.
 * @param {string} data         Text containing a graph in DOT-notation
 * @returns {object} graphData
 */
export function DOTToGraph(data) {
  // parse the DOT file
  const dotData = parseDOT(data);
  const graphData = {
    nodes: [],
    edges: [],
    options: {},
  };
  const graphName = dotData.id == null ? "" : String(dotData.id);

  // copy the nodes
  if (dotData.nodes) {
    dotData.nodes.forEach(function (dotNode) {
      const graphNode = convertAttr(dotNode.attr, NODE_ATTR_MAPPING);

      // In DOT, the "id" attribute only names the output element. Edges refer to
      // nodes by their name, so the attribute must not replace it.
      graphNode.id = dotNode.id;

      const nodeName = String(dotNode.id);
      const nodeEscapeValues = { G: graphName, N: nodeName, E: "" };
      if (typeof graphNode.label === "string") {
        graphNode.label = replaceEscapes(graphNode.label, nodeEscapeValues);
      } else {
        graphNode.label ??= nodeName;
      }
      if (typeof graphNode.title === "string") {
        nodeEscapeValues.L = String(graphNode.label);
        graphNode.title = replaceEscapes(graphNode.title, nodeEscapeValues);
      }

      if (graphNode.image) {
        graphNode.shape = "image";
      }

      // Without a fillcolor, the node is filled with its color.
      if (graphNode.color && !graphNode.color.background) {
        graphNode.color.background = graphNode.color.border;
      }

      graphData.nodes.push(graphNode);
    });
  }

  // copy the edges
  const dotEdges = collectEdges(dotData);
  if (dotEdges.length > 0) {
    /**
     * Convert an edge in DOT format to an edge with VisGraph format
     * @param {object} dotEdge
     * @returns {object} graphEdge
     */
    const convertEdge = function (dotEdge) {
      const graphEdge = {
        from: dotEdge.from,
        to: dotEdge.to,
      };
      merge(graphEdge, convertAttr(dotEdge.attr, EDGE_ATTR_MAPPING));

      const tailName = String(dotEdge.from);
      const headName = String(dotEdge.to);
      const edgeEscapeValues = {
        G: graphName,
        T: tailName,
        H: headName,
        E: tailName + dotEdge.type + headName,
      };
      if (typeof graphEdge.label === "string") {
        graphEdge.label = replaceEscapes(graphEdge.label, edgeEscapeValues);
      }
      if (typeof graphEdge.title === "string") {
        if (graphEdge.label != null) {
          edgeEscapeValues.L = String(graphEdge.label);
        }
        graphEdge.title = replaceEscapes(graphEdge.title, edgeEscapeValues);
      }

      // Add arrows attribute to default styled arrow.
      // The reason why default style is not added in parseAttributeList() is
      // because only default is cleared before here.
      if (graphEdge.arrows == null && dotEdge.type === "->") {
        graphEdge.arrows = "to";
      }

      return graphEdge;
    };

    // A strict graph has at most one edge between two nodes (in each
    // direction, for a digraph). A later statement for the same edge applies
    // its attributes to the first one instead of adding another edge.
    const strictEdges = dotData.strict ? new Map() : null;
    const strictKey = function (subEdge) {
      const ends = [subEdge.from, subEdge.to];
      if (subEdge.type === "--") {
        ends.sort((a, b) => (String(a) < String(b) ? -1 : 1));
      }
      return JSON.stringify(ends);
    };

    dotEdges.forEach(function (dotEdge) {
      let from, to;
      if (dotEdge.from instanceof Object) {
        from = dotEdge.from.nodes;
      } else {
        from = {
          id: dotEdge.from,
        };
      }

      if (dotEdge.to instanceof Object) {
        to = dotEdge.to.nodes;
      } else {
        to = {
          id: dotEdge.to,
        };
      }

      forEach2(from, to, function (from, to) {
        const subEdge = createEdge(
          graphData,
          from.id,
          to.id,
          dotEdge.type,
          dotEdge.attr,
        );
        if (strictEdges) {
          const key = strictKey(subEdge);
          const first = strictEdges.get(key);
          if (first) {
            first.edge.attr = merge(merge({}, first.edge.attr), subEdge.attr);
            graphData.edges[first.index] = convertEdge(first.edge);
            return;
          }
          strictEdges.set(key, {
            edge: subEdge,
            index: graphData.edges.length,
          });
        }
        const graphEdge = convertEdge(subEdge);
        graphData.edges.push(graphEdge);
      });
    });
  }

  // copy the options
  if (dotData.attr) {
    graphData.options = dotData.attr;
  }

  return graphData;
}

/**
 * Parse a text source containing data in DOT language into a JSON object.
 * The object contains two lists: one with nodes and one with edges.
 *
 * DOT language reference: http://www.graphviz.org/doc/info/lang.html
 *
 * DOT language attributes: http://graphviz.org/content/attrs
 * @param {string} data     Text containing a graph in DOT-notation
 * @returns {object} graph   An object containing two parameters:
 *                          {Object[]} nodes
 *                          {Object[]} edges
 *
 * -------------------------------------------
 * TODO
 * ====
 *
 * For label handling, this is an incomplete implementation. From docs (quote #3015):
 *
 * > the escape sequences "\n", "\l" and "\r" divide the label into lines, centered,
 * > left-justified, and right-justified, respectively.
 *
 * Source: http://www.graphviz.org/content/attrs#kescString
 *
 * > As another aid for readability, dot allows double-quoted strings to span multiple physical
 * > lines using the standard C convention of a backslash immediately preceding a newline
 * > character
 * > In addition, double-quoted strings can be concatenated using a '+' operator.
 * > As HTML strings can contain newline characters, which are used solely for formatting,
 * > the language does not allow escaped newlines or concatenation operators to be used
 * > within them.
 *
 * - Currently, only '\\n' is handled
 * - Note that text explicitly says 'labels'; the dot parser currently handles escape
 *   sequences in **all** strings.
 */
export function parseDOT(data) {
  dot = data;
  return parseGraph();
}
