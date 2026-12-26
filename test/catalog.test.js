"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const path = require("node:path");
const { checkCatalog, CatalogError } = require("../src/catalog-contract.js");
const sample = require("../examples/catalog.json");
const fresh = () => structuredClone(sample);

test("a standalone catalog and optional fields are valid", () => {
  const tasks = fresh();
  assert.deepEqual(checkCatalog(tasks), { tasks: 1, files: 1 });
  tasks[0].interviewBrief = "Explain your reasoning.";
  tasks[0].files[0].code.push("", "const answer = 42;");
  tasks[0].falseLeads.push("A distractor");
  tasks.push({ ...tasks[0], id: "another" });
  assert.deepEqual(checkCatalog(tasks), { tasks: 2, files: 2 });
});

for (const [name, change, expected] of [
  ["blank task ID", t => { t.id = "  "; }, "$[0].id"],
  ["missing title", t => { delete t.title; }, "$[0].title"],
  ["unexpected task key", t => { t.extra = true; }, "$[0]"],
  ["optional field of the wrong type", t => { t.interviewBrief = null; }, "$[0].interviewBrief"],
  ["missing files", t => { t.files = []; }, "$[0].files"],
  ["malformed file", t => { t.files.push(null); }, "$[0].files[1]"],
  ["nested metadata", t => { t.files[0].metadata = {}; }, "$[0].files[0]"],
  ["object inside a line", t => { t.files[0].code[1] = {}; }, "$[0].files[0].code[1]"],
  ["empty source", t => { t.files[0].code = []; }, "$[0].files[0].code"],
  ["missing file name", t => { delete t.files[0].fileName; }, "$[0].files[0].fileName"],
  ["malformed distractor", t => { t.falseLeads = [3]; }, "$[0].falseLeads[0]"],
  ["repeated file name", t => { t.files.push(t.files[0]); }, "$[0].files[1].fileName"],
]) {
  test("rejects " + name + " at the expected location", () => {
    const tasks = fresh();
    change(tasks[0]);
    assert.throws(() => checkCatalog(tasks), error =>
      error instanceof CatalogError && error.message.startsWith(expected + ": "));
  });
}

test("invalid roots and repeated task IDs are rejected", () => {
  for (const bad of [null, {}, [], [false], [["title"]]]) {
    assert.throws(() => checkCatalog(bad), CatalogError);
  }
  assert.throws(() => checkCatalog([...fresh(), ...fresh()]), /duplicate identifier/);
});

function cli(input, args = ["-"]) {
  const result = spawnSync(process.execPath, [path.join(__dirname, "..", "check.js"), ...args],
    { input, encoding: "utf8", timeout: 5000 });
  assert.ifError(result.error);
  return result;
}

test("the CLI accepts files and stdin without modifying either", () => {
  const result = cli("", [path.join(__dirname, "../examples/catalog.json")]);
  assert.equal(result.status, 0);
  assert.match(result.stdout, /tasks: 1 .*files: 1/);
  assert.equal(cli(JSON.stringify(sample)).stdout, result.stdout);
});

test("rejection locates a nested field without printing the key or value", () => {
  const tasks = fresh();
  tasks[0].files[0].privateLabel = "CANARY";
  const result = cli(JSON.stringify(tasks));
  assert.equal(result.status, 1);
  assert.equal(result.stdout, "");
  assert.equal(result.stderr.trim(), "$[0].files[0]: unexpected field");
});

test("invalid input and usage are distinct from a contract failure", () => {
  for (const input of ['{"value":"CANARY"', "not JSON", Buffer.from([255])]) {
    const result = cli(input);
    assert.equal(result.status, 2);
    assert.equal(result.stderr.trim(), "Cannot read a UTF-8 JSON catalog.");
  }
  assert.equal(cli("", []).status, 2);
  assert.equal(cli("", ["--help"]).status, 0);
  assert.equal(cli("", [path.join(__dirname, "missing.json")]).status, 2);
});
