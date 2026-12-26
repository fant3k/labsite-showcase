#!/usr/bin/env node
"use strict";

const { readFileSync } = require("node:fs");
const { CatalogError, checkCatalog } = require("./src/catalog-contract.js");

function main(args) {
  if (args.length !== 1 || args[0] === "--help") {
    console.error("Usage: node check.js <catalog.json | ->");
    return args.length === 1 ? 0 : 2;
  }
  let catalog;
  try {
    const bytes = readFileSync(args[0] === "-" ? 0 : args[0]);
    const json = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    catalog = JSON.parse(json);
  } catch {
    // Parser exceptions may contain a slice of the input.
    console.error("Cannot read a UTF-8 JSON catalog.");
    return 2;
  }

  try {
    const { tasks, files } = checkCatalog(catalog);
    console.log("Catalog OK | tasks: " + tasks + " | files: " + files);
    return 0;
  } catch (error) {
    if (!(error instanceof CatalogError)) throw error;
    console.error(error.message);
    return 1;
  }
}

process.exitCode = main(process.argv.slice(2));
