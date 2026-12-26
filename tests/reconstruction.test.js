import test from "node:test";
import assert from "node:assert/strict";
import { createReconstructionPlan, renderReconstructionPlan } from "../packages/reconstruction/src/index.js";

const inspection = {
  target: "https://sample.example/",
  inspectedAt: "2026-12-26T00:00:00.000Z",
  mode: "deep-static",
  pages: [{
    url: "https://sample.example/",
    title: "Sample product",
    description: "A workspace",
    headings: [{ level: 1, text: "Workspace" }],
    buttons: [{ tag: "button", text: "Create project", type: "button" }],
    forms: [{ action: "https://sample.example/search", method: "GET" }],
    links: [{ text: "Pricing", url: "https://sample.example/pricing" }],
    images: [{ alt: "Project canvas", hasAlt: true, src: "https://sample.example/canvas.png" }],
    technicalSignals: [{ name: "React (possible)" }]
  }],
  summary: { technicalSignals: ["React (possible)"] },
  coverage: { limitations: ["JavaScript runtime behavior was not observed."] }
};

test("creates a clean-room plan from inspected pages", () => {
  const plan = createReconstructionPlan(inspection);
  assert.equal(plan.pages.length, 1);
  assert.ok(plan.features.some(item => item.label === "Create project" && item.priority === "must"));
  assert.equal(plan.technologySignals.length, 1);
  assert.ok(plan.guardrails.some(item => item.includes("proprietary code")));
});

test("deduplicates repeated features across pages", () => {
  const plan = createReconstructionPlan({ ...inspection, pages: [...inspection.pages, { ...inspection.pages[0], url: "https://sample.example/other" }] });
  assert.equal(plan.features.filter(item => item.label === "Create project").length, 1);
});

test("renders workflow tasks, unknowns and evidence provenance", () => {
  const markdown = renderReconstructionPlan(createReconstructionPlan(inspection));
  assert.match(markdown, /Page inventory/);
  assert.match(markdown, /sample\.example/);
  assert.match(markdown, /Backend implementation/);
  assert.match(markdown, /Clean-room and safety guardrails/);
  assert.match(markdown, /\[ \] Write acceptance tests/);
});

test("rejects missing page inventory", () => {
  assert.throws(() => createReconstructionPlan({ pages: [] }), /at least one inspected page/);
});
