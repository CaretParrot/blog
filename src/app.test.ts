import { page } from "vitest/browser";
import { test, expect, describe } from "vitest";
import { render } from "lit";

test("dummy", () => {
    expect(true);
});

describe("Main page tests", () => {
    test("test", () => {
        render(page, document.body);
    });
});
