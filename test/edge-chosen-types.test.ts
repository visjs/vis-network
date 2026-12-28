import { describe, expectTypeOf, it } from "vitest";

import type {
  ChosenEdgeValues,
  ChosenLabelValues,
  EdgeOptions,
  IdType,
} from "../types/network/Network.d.ts";

describe("EdgeOptions.chosen types", function () {
  it("accepts booleans and functions", function () {
    expectTypeOf<true>().toExtend<EdgeOptions["chosen"]>();
    expectTypeOf<{ edge: false; label: true }>().toExtend<
      EdgeOptions["chosen"]
    >();
    expectTypeOf<{
      edge: (values: ChosenEdgeValues) => void;
    }>().toExtend<EdgeOptions["chosen"]>();
  });

  it("infers the arguments of the functions", function () {
    const options: EdgeOptions = {
      chosen: {
        edge(values, id, selected, hovering) {
          expectTypeOf(values).toEqualTypeOf<ChosenEdgeValues>();
          expectTypeOf(id).toEqualTypeOf<IdType>();
          expectTypeOf(selected).toEqualTypeOf<boolean>();
          expectTypeOf(hovering).toEqualTypeOf<boolean>();
          values.width = 4;
          values.dashes = [5, 5];
          values.toArrow = true;
        },
        label(values) {
          expectTypeOf(values).toEqualTypeOf<ChosenLabelValues>();
          values.size = 20;
        },
      },
    };
    expectTypeOf(options).toExtend<EdgeOptions>();
  });
});
