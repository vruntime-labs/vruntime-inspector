#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { analyzeJavaScript } from "../../../packages/inspector-js/src/index.js";
import { parseHar } from "../../../packages/inspector-network/src/index.js";
import { createReconstructionPlan, renderReconstructionPlan } from "../../../packages/reconstruction/src/index.js";

function usage() {
  console.log("VRuntime Inspector 0.1.0\n\nUsage:\n  vri inspect-har <capture.har> [--json]\n  vri analyze-js <file.js> [--json]\n  vri plan-reconstruction <inspection.json> [--json]\n\nThe reconstruction planner uses supplied inspection output. It does not copy target code or execute inspected code.");
}

const [command, file, ...flags] = process.argv.slice(2);
if (!command || command === "help" || command === "--help") usage();
else if (!file) { console.error("A file path is required."); process.exitCode = 2; }
else {
  try {
    const source = await readFile(file, "utf8");
    let result;
    if (command === "inspect-har") result = parseHar(source, { artifact: file });
    else if (command === "analyze-js") result = analyzeJavaScript({ source, filePath: file });
    else if (command === "plan-reconstruction") result = createReconstructionPlan(JSON.parse(source));
    else throw new Error("Unknown command: " + command);

    if (flags.includes("--json")) console.log(JSON.stringify(result, null, 2));
    else if (command === "inspect-har") {
      console.log("HAR: " + file + "\nRequests: " + result.entryCount);
      for (const r of result.requests) console.log(String(r.status ?? "-").padStart(3) + "  " + r.method.padEnd(7) + " " + r.url);
      console.log("Evidence records: " + result.evidence.length + "\nCoverage: " + result.coverage.description);
    } else if (command === "analyze-js") {
      console.log("Source: " + file + "\nLiteral module references: " + result.importCount);
      for (const item of result.imports) console.log(String(item.line).padStart(5) + "  " + item.kind.padEnd(16) + " " + item.specifier);
      console.log("Coverage: " + result.coverage.description);
    } else console.log(renderReconstructionPlan(result));
  } catch (error) { console.error((error.code ?? "ERROR") + ": " + error.message); process.exitCode = 1; }
}
