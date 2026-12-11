import { test } from "node:test";
import assert from "node:assert/strict";
import { FOLLOWUP_MARKER, linkCitations, splitAnswer } from "./citations";

test("splitAnswer separates follow-up questions and strips list markers", () => {
  const text = `Paris is the capital [1].\n${FOLLOWUP_MARKER}\n- What is its population?\n2. **How old is it?**\nWhy?\nok`;
  assert.deepEqual(splitAnswer(text), {
    answer: "Paris is the capital [1].",
    followUps: ["What is its population?", "How old is it?", "Why?"],
  });
});

test("splitAnswer hides a half-streamed marker but keeps a real percent sign", () => {
  assert.equal(splitAnswer("Growth was 5%\n%%FOLL").answer, "Growth was 5%");
  assert.equal(splitAnswer("Growth was 5%").answer, "Growth was 5%");
});

test("linkCitations turns lists, ranges and [Source n] into chips", () => {
  assert.equal(linkCitations("Fact [1, 2].", 3), "Fact[1](#cite-1)[2](#cite-2).");
  assert.equal(linkCitations("Range [2–4]", 4), "Range[2](#cite-2)[3](#cite-3)[4](#cite-4)");
  assert.equal(linkCitations("See [Source 3]", 3), "See[3](#cite-3)");
});

test("linkCitations leaves unknown numbers, links and code alone", () => {
  assert.equal(linkCitations("Missing [9]", 3), "Missing [9]");
  assert.equal(linkCitations("A [1](https://example.com) link", 3), "A [1](https://example.com) link");
  const code = "Use `arr [1]` here\n```\nx = y [2]\n```";
  assert.equal(linkCitations(code, 3), code);
});
