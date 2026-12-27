import { bridgeObject, deepExtend, mergeOptions } from "vis-util/esnext";

interface LabelScaling {
  enabled: boolean;
  min: number;
  max: number;
  maxVisible: number;
  drawThreshold: number;
}

interface Scaling {
  min: number;
  max: number;
  label: LabelScaling;
  customScalingFunction: (
    min: number,
    max: number,
    total: number,
    value: number,
  ) => number;
}

type NewScaling = {
  [Key in Exclude<keyof Scaling, "label">]?: Scaling[Key] | null;
} & { label?: Partial<LabelScaling> | boolean | null };

/**
 * Merge new scaling options into the current ones.
 *
 * The label can be a boolean or have only some of its properties. The others keep their current
 * values, therefore it can't be merged with deepExtend.
 * @param scaling - The current options, these will be changed.
 * @param newScaling - The options to set.
 * @param globalScaling - The options of all nodes or edges. If the new label is an object without
 * enabled, it is taken from here. Without them the label gets enabled.
 * @param allowDeletion - If true, null sets an option back to the global one.
 */
export function mergeScaling(
  scaling: Scaling,
  newScaling: NewScaling,
  globalScaling?: Scaling,
  allowDeletion = false,
): void {
  const { label, ...rest } = newScaling;
  deepExtend(scaling, rest, false, allowDeletion);

  if (label === null && allowDeletion && globalScaling) {
    scaling.label = bridgeObject(globalScaling.label);
  } else {
    mergeOptions(scaling, { label }, "label", globalScaling);
  }
}
