"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { runInNewContext } = require("node:vm");
const { checkCatalog, CatalogError } = require("../src/catalog-contract.js");
const sample = require("../examples/catalog.json");

const script = readFileSync(path.join(__dirname, "../examples/labsite-example.js"), "utf8");
const sandbox = {};
runInNewContext(script, sandbox, { contextCodeGeneration: { strings: false, wasm: false } });
const browser = sandbox.LabSiteExample;

test("the checked-in script matches a fresh build from outside the repo root", () => {
  const built = execFileSync(process.execPath, ["../scripts/build-browser.js"], {
    cwd: __dirname, encoding: "utf8",
  });
  assert.equal(script.replace(/\r\n/g, "\n"), built);
});

test("a classic script exposes only the two example functions without a loader or network", () => {
  assert.deepEqual(Object.keys(sandbox), ["LabSiteExample"]);
  assert.deepEqual(Object.keys(browser).sort(), ["checkCatalog", "createCatalog"]);
});

test("each call returns a fresh copy of the complete public JSON fixture", () => {
  const first = browser.createCatalog();
  assert.deepEqual(structuredClone(first), sample);
  first[0].files[0].code[0] = "";
  first[0].falseLeads.push("Changed");
  assert.deepEqual(structuredClone(browser.createCatalog()), sample);
});

test("browser and Node count the same tasks and files without running source lines", () => {
  const catalog = browser.createCatalog();
  assert.deepEqual(structuredClone(browser.checkCatalog(catalog)), checkCatalog(sample));
  const file = catalog[0].files[0];
  file.code.push("", "throw new Error('inert text');");
  catalog[0].files.push({ ...file, fileName: "another.js" });
  catalog.push({ ...catalog[0], id: "another" });
  assert.deepEqual(structuredClone(browser.checkCatalog(catalog)), checkCatalog(catalog));
});

test("browser errors match the Node checker and omit unknown field names and values", () => {
  const nested = browser.createCatalog();
  nested[0].files[0].privateLabel = "CANARY";
  const badLine = browser.createCatalog();
  badLine[0].files[0].code[1] = { privateLabel: "CANARY" };

  for (const data of [null, [], nested, badLine, [...sample, ...sample]]) {
    assert.throws(() => checkCatalog(data), expected => {
      assert.ok(expected instanceof CatalogError);
      assert.throws(() => browser.checkCatalog(data), {
        name: "CatalogError", message: expected.message,
      });
      assert.doesNotMatch(expected.message, /privateLabel|CANARY/);
      return true;
    });
  }
});
