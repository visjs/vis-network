import { expect } from "chai";

import { Groups } from "../lib/network/modules/Groups.js";

describe("Groups", function () {
  it("useDefaultGroups: false cycles through the custom groups for unknown groups", function () {
    const groups = new Groups();
    const first = {
      color: { background: "red", border: "darkred" },
      borderWidth: 3,
    };
    const second = {
      color: { background: "green", border: "darkgreen" },
      borderWidth: 5,
    };

    groups.setOptions({
      useDefaultGroups: false,
      first,
      second,
    });

    // The documented option must take effect: unknown groups are allocated
    // the custom groups in turn instead of the default color cycle.
    expect(groups.get("unknown1")).to.deep.equal(first);
    expect(groups.get("unknown2")).to.deep.equal(second);
    expect(groups.get("unknown3")).to.deep.equal(first);
  });

  it("useDefaultGroups can be turned back on", function () {
    const groups = new Groups();

    groups.setOptions({
      useDefaultGroups: false,
      custom: { color: { background: "red", border: "darkred" } },
    });
    expect(groups.get("unknown1").color.background).to.equal("red");

    groups.setOptions({ useDefaultGroups: true });
    // Back to the default cycle, starting with the default blue group.
    expect(groups.get("unknown2").color.background).to.equal("#97C2FC");
  });
});
