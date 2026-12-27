import { describe, it } from "vitest";

import { normalizeLanguageCode } from "../lib/network/locale-utils.ts";
import { deepFreeze } from "./helpers/index.ts";

const noLocales = deepFreeze({});
const someLocales = deepFreeze({
  "cs-CZ": {},
  "cs-SK": {},
  cs: {},
  en: {},
});

describe("Locale utils", function () {
  it("normalizeLanguageCode", function ({ expect }): void {
    expect(normalizeLanguageCode(noLocales, "en")).toBe("en");
    expect(normalizeLanguageCode(noLocales, "en-US")).toBe("en");
    expect(normalizeLanguageCode(noLocales, "en_US")).toBe("en");
    expect(normalizeLanguageCode(noLocales, "sk")).toBe("en");
    expect(normalizeLanguageCode(noLocales, "sk-SK")).toBe("en");
    expect(normalizeLanguageCode(noLocales, "sk_SK")).toBe("en");
    expect(normalizeLanguageCode(someLocales, " cs")).toBe("en");
    expect(normalizeLanguageCode(someLocales, "-CZ")).toBe("en");
    expect(normalizeLanguageCode(someLocales, "CS-CZ")).toBe("cs-CZ");
    expect(normalizeLanguageCode(someLocales, "Cs_I-am_an alligator!")).toBe(
      "cs",
    );
    expect(normalizeLanguageCode(someLocales, "Cs_cZ")).toBe("cs-CZ");
    expect(normalizeLanguageCode(someLocales, "I-am_an alligator!")).toBe("en");
    expect(normalizeLanguageCode(someLocales, "cs SK")).toBe("cs-SK");
    expect(normalizeLanguageCode(someLocales, "cs")).toBe("cs");
    expect(normalizeLanguageCode(someLocales, "cs")).toBe("cs");
    expect(normalizeLanguageCode(someLocales, "cs-SK")).toBe("cs-SK");
    expect(normalizeLanguageCode(someLocales, "cs-US")).toBe("cs");
    expect(normalizeLanguageCode(someLocales, "cs-cz")).toBe("cs-CZ");
    expect(normalizeLanguageCode(someLocales, "cs/SK")).toBe("cs-SK");
    expect(normalizeLanguageCode(someLocales, "cs_SK")).toBe("cs-SK");
    expect(normalizeLanguageCode(someLocales, "cs_US")).toBe("cs");
    expect(normalizeLanguageCode(someLocales, "cs_cz")).toBe("cs-CZ");
    expect(normalizeLanguageCode(someLocales, "en")).toBe("en");
    expect(normalizeLanguageCode(someLocales, "en-US")).toBe("en");
    expect(normalizeLanguageCode(someLocales, "en_US")).toBe("en");
    expect(normalizeLanguageCode(someLocales, "sk")).toBe("en");
    expect(normalizeLanguageCode(someLocales, "sk-SK")).toBe("en");
    expect(normalizeLanguageCode(someLocales, "sk_SK")).toBe("en");
  });
});
