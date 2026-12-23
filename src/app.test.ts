import { page } from "vitest/browser";
import { test, expect, describe, beforeEach } from "vitest";
import { html, css, render } from "lit";

test("dummy", () => {
    expect(true);
});

describe("Main page tests", () => {
    test("test", () => {
        render(page, document.body);
    });
});
