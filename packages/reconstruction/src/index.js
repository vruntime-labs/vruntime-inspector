const text = (value) => typeof value === "string" ? value.trim() : "";
const unique = (items) => [...new Set(items.filter(Boolean))];

function pageSignals(page) {
  const url = text(page?.url) || "unknown source";
  const features = [];
  for (const heading of page?.headings ?? []) {
    const label = text(heading?.text);
    if (label) features.push({ label, kind: "content-structure", priority: heading.level === 1 ? "must" : "should", source: url });
  }
  for (const button of page?.buttons ?? []) {
    const label = text(button?.text) || text(button?.type);
    if (label) features.push({ label, kind: "control", priority: "must", source: url });
  }
  for (const form of page?.forms ?? []) {
    features.push({ label: "Form: " + (text(form.method) || "GET") + " " + (text(form.action) || "unknown action"), kind: "form", priority: "must", source: url });
  }
  for (const link of page?.links ?? []) {
    const label = text(link?.text) || text(link?.url);
    if (label) features.push({ label, kind: "navigation", priority: "should", source: url });
  }
  return features;
}

export function createReconstructionPlan(inspection) {
  if (!inspection || typeof inspection !== "object" || !Array.isArray(inspection.pages) || inspection.pages.length === 0) {
    throw new TypeError("inspection must contain at least one inspected page.");
  }
  const target = text(inspection.target) || "Supplied inspection";
  const pages = inspection.pages.map((page, index) => ({
    index: index + 1,
    url: text(page?.url) || "unknown source",
    title: text(page?.title) || "Untitled page",
    description: text(page?.description),
    headings: (page?.headings ?? []).filter(item => text(item?.text)).map(item => ({ level: item.level, text: text(item.text) })),
    controls: (page?.buttons ?? []).filter(item => text(item?.text) || text(item?.type)).map(item => ({ tag: item.tag, text: text(item.text), type: text(item.type) })),
    forms: (page?.forms ?? []).map(item => ({ action: text(item.action), method: text(item.method) || "GET" })),
    links: (page?.links ?? []).map(item => ({ text: text(item.text), url: text(item.url) })),
    images: (page?.images ?? []).map(item => ({ alt: text(item.alt), hasAlt: Boolean(item.hasAlt), src: text(item.src) })),
    technologies: (page?.technicalSignals ?? []).map(item => text(item.name)).filter(Boolean)
  }));
  const rawFeatures = pages.flatMap((page, index) => pageSignals({ ...inspection.pages[index], url: page.url }));
  const seen = new Set();
  const features = rawFeatures.filter(item => {
    const key = item.kind + "|" + item.label.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const limitations = unique([
    ...(inspection.coverage?.limitations ?? []).map(text),
    ...(inspection.assets?.scripts ?? []).flatMap(asset => asset?.limitations ?? []).map(text),
    ...(inspection.assets?.stylesheets ?? []).flatMap(asset => asset?.limitations ?? []).map(text)
  ]);
  const technologySignals = unique([
    ...(inspection.summary?.technicalSignals ?? []).map(text),
    ...pages.flatMap(page => page.technologies)
  ]);
  const unknowns = [
    "Backend implementation, databases, private APIs and business rules are not established by public-page inspection.",
    "Authentication, authorization, payment and account flows require separately authorized evidence or product requirements.",
    "Interactive states and JavaScript-generated behavior remain unknown unless captured by a supported browser-session inspector."
  ];
  const stages = [
    { id: "recon", title: "Validate the investigation", tasks: ["Review the page inventory and confirm the inspection scope.", "Open each cited source and separate observed behavior from assumptions.", "Record missing pages, states and user journeys as explicit unknowns."] },
    { id: "architecture", title: "Design the original architecture", tasks: ["Choose the stack based on requirements and deployment constraints, not the target's presumed stack.", "Define original data models, API contracts and state transitions.", "Document integrations and trust boundaries before implementation."] },
    { id: "design", title: "Create an independent design system", tasks: ["Derive functional layout requirements from the observed page structure.", "Create original tokens, typography, components and responsive rules.", "Use original copy, assets, icons and branding; do not reproduce protected identity."] },
    { id: "build", title: "Implement the core journeys", tasks: ["Build the application shell and navigation.", "Implement must-have controls and forms from the verified feature inventory.", "Add loading, empty, error, success and validation states."] },
    { id: "backend", title: "Connect data and services", tasks: ["Implement only backend behavior supported by authorized requirements.", "Add server-side validation, access control and safe secret handling.", "Keep third-party integrations optional and configure them with the user's own credentials."] },
    { id: "test", title: "Test user journeys", tasks: ["Write acceptance tests for each must-have feature.", "Cover keyboard access, responsive layouts, validation and failure paths.", "Test authorization boundaries and ensure no inspected target code is executed."] },
    { id: "parity", title: "Review functional coverage", tasks: ["Map each verified requirement to an implementation and test.", "Mark partial, missing and intentionally excluded features honestly.", "Do not calculate a parity score from incomplete or inferred evidence."] },
    { id: "release", title: "Prepare an original release", tasks: ["Run tests, accessibility checks and security review.", "Verify original naming, visual identity, copy and assets.", "Deploy only after an explicit release approval."] }
  ];
  return {
    schemaVersion: "1.0",
    generatedAt: new Date().toISOString(),
    target,
    source: { inspectedAt: inspection.inspectedAt ?? null, mode: inspection.mode ?? inspection.coverage?.level ?? "unspecified", pageCount: pages.length },
    pages,
    features,
    technologySignals,
    unknowns,
    limitations,
    stages,
    guardrails: [
      "Use inspection output as evidence, not as permission to copy source code or protected materials.",
      "Reimplement functionality independently; do not copy proprietary code, logos, trademarks, text, images or private APIs.",
      "Treat heuristic technology detections and static route/API strings as unverified signals.",
      "Do not infer missing behavior from the absence of evidence.",
      "Do not execute inspected code or perform active operations without explicit authorization and an appropriate sandbox."
    ]
  };
}

export function renderReconstructionPlan(plan) {
  if (!plan || !Array.isArray(plan.stages) || !Array.isArray(plan.pages) || !Array.isArray(plan.features)) {
    throw new TypeError("plan must be a reconstruction plan.");
  }
  const lines = [
    "# VRuntime Inspector — Reconstruction Plan",
    "",
    "> Clean-room implementation plan generated from inspection evidence. This is not a claim of complete product parity.",
    "",
    "## Investigation",
    "",
    "- **Target:** " + plan.target,
    "- **Inspection mode:** " + plan.source.mode,
    "- **Pages inspected:** " + plan.source.pageCount,
    "- **Generated:** " + plan.generatedAt,
    "",
    "## Page inventory",
    ""
  ];
  for (const page of plan.pages) {
    lines.push("### " + page.index + ". " + page.title, "", "- Source: " + page.url);
    if (page.description) lines.push("- Description: " + page.description);
    if (page.headings.length) lines.push("- Headings: " + page.headings.map(item => item.text).join("; "));
    if (page.controls.length) lines.push("- Controls: " + page.controls.map(item => item.text || item.type).join("; "));
    if (page.forms.length) lines.push("- Forms: " + page.forms.map(item => item.method + " " + item.action).join("; "));
    lines.push("");
  }
  lines.push("## Feature inventory", "");
  if (!plan.features.length) lines.push("No labeled controls, headings or navigation items were extracted.", "");
  for (const feature of plan.features) lines.push("- [" + feature.priority.toUpperCase() + "] **" + feature.kind + ":** " + feature.label + " — " + feature.source);
  lines.push("", "## Technology signals", "");
  lines.push(plan.technologySignals.length ? plan.technologySignals.map(item => "- " + item + " (heuristic; verify before choosing a stack)").join("\n") : "No technology signals were reported.", "");
  lines.push("## Unknowns", "", ...plan.unknowns.map(item => "- " + item), "");
  lines.push("## Coverage limitations", "", ...(plan.limitations.length ? plan.limitations.map(item => "- " + item) : ["- No additional limitations were supplied by the inspection."]), "");
  lines.push("## Delivery workflow", "");
  for (const stage of plan.stages) lines.push("### " + stage.id + " — " + stage.title, "", ...stage.tasks.map(task => "- [ ] " + task), "");
  lines.push("## Clean-room and safety guardrails", "", ...plan.guardrails.map(item => "- " + item), "");
  return lines.join("\n");
}
