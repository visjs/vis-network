import { DataSet, isDataViewLike } from "vis-data/esnext";

/**
 * Network components use id. The original view determines membership and
 * delivers changes. Its backing DataSet determines the key for each write.
 */
export default class NetworkData {
  nodes = null;
  edges = null;

  /** Replace one source, keeping listeners on the original view. */
  set(kind, data, listeners) {
    if (!data || Array.isArray(data)) {
      data = new DataSet(data);
    } else if (
      typeof data.idProp !== "string" ||
      !isDataViewLike(data.idProp, data)
    ) {
      throw new TypeError("Array or DataSet expected");
    }

    this.detach(kind, listeners);
    this[kind] = data;
    for (const [event, callback] of Object.entries(listeners)) {
      data.on(event, callback);
    }
    return data.getIds();
  }

  detach(kind, listeners) {
    for (const [event, callback] of Object.entries(listeners)) {
      this[kind]?.off(event, callback);
    }
  }

  /**
   * The network builds options using id. If an option also serves as the
   * source key (e.g. a numeric value), keep its original identity on edit.
   */
  withId(kind, id, fields) {
    const key = this[kind].idProp;
    const item = { ...fields, id };
    if (key !== "id" && key in fields) item[key] = id;
    return item;
  }

  /** Node and Edge parse options in place. Give them their own copy. */
  get(kind, id, changes) {
    const view = this[kind];
    const item = changes ?? view.get(id);
    if (item == null) return item;
    const options = this.withId(kind, id, item);
    if (changes && view !== view.getDataSet()) {
      // A view can omit fields from get() while forwarding the original
      // change event. Apply only visible changes, leaving moved nodes in place.
      const visible = view.get(id);
      if (visible == null) return null;
      omitHidden(options, changes, visible);
    }
    return options;
  }

  /** Do not seed an editor with defaults for fields hidden by a view. */
  editData(kind, id, fields) {
    const options = this.withId(kind, id, fields);
    const view = this[kind];
    const source = view.getDataSet();
    if (view !== source) {
      const visible = view.get(id);
      if (visible) omitHidden(options, source.get(id), visible);
    }
    return options;
  }

  /** stream() tracks current membership even during DataView.setData(). */
  forEach(kind, callback) {
    this[kind]?.stream().forEach(callback);
  }

  add(kind, item) {
    const target = this[kind].getDataSet();
    target.add(toSource(target.idProp, item));
  }

  update(kind, items, selectedId) {
    const target = this[kind].getDataSet();
    target.update(toSource(target.idProp, items, selectedId));
  }

  remove(kind, items) {
    const target = this[kind].getDataSet();
    target.remove(toSource(target.idProp, items));
  }
}

function omitHidden(options, source, visible) {
  if (source === visible || source == null) return;
  for (const key of Object.keys(source)) {
    if (key !== "id" && !(key in visible)) delete options[key];
  }
}

// In a projected view the source key can be missing and id can be unrelated.
// A single edit knows its selected record. A batch carries its own ids.
function toSource(key, item, selectedId) {
  // DataSet.add fills in the caller's id for a new edge.
  if (key === "id" || item == null || typeof item !== "object") return item;
  if (Array.isArray(item)) return item.map((entry) => toSource(key, entry));
  const { id, ...data } = item;
  const value = item[key] ?? selectedId ?? id;
  if (value != null) data[key] = value;
  return data;
}
