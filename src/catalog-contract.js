"use strict";

// Only data that the client needs before a submission belongs in this shape.
const textFields = [
  "id", "title", "category", "difficulty", "language", "story", "hint", "deepHint",
];
const taskKeys = new Set([...textFields, "interviewBrief", "falseLeads", "files"]);
const fileKeys = new Set(["fileName", "language", "code"]);

class CatalogError extends Error {
  constructor(path, reason) {
    // Paths contain schema labels and array indices only. Do not echo data from a build.
    super(path + ": " + reason);
    this.name = "CatalogError";
  }
}

function record(value, allowed, path) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new CatalogError(path, "expected an object");
  }
  if (Object.keys(value).some(key => !allowed.has(key))) {
    throw new CatalogError(path, "unexpected field");
  }
}

function text(value, path) {
  if (typeof value !== "string" || !value.trim()) {
    throw new CatalogError(path, "expected a non-empty string");
  }
}

function list(value, path, allowEmpty = false) {
  if (!Array.isArray(value) || (!allowEmpty && !value.length)) {
    throw new CatalogError(path, allowEmpty ? "expected an array" : "expected a non-empty array");
  }
}

function unique(seen, value, path) {
  if (seen.has(value)) throw new CatalogError(path, "duplicate identifier");
  seen.add(value);
}

/** Check the parsed JSON that would be sent to a browser. Returns counts, never records. */
function checkCatalog(tasks) {
  list(tasks, "$");
  const ids = new Set();
  let fileCount = 0;
  for (const [index, task] of tasks.entries()) {
    const path = "$[" + index + "]";
    record(task, taskKeys, path);
    for (const key of textFields) text(task[key], path + "." + key);
    unique(ids, task.id, path + ".id");
    if (Object.hasOwn(task, "interviewBrief")) text(task.interviewBrief, path + ".interviewBrief");

    list(task.falseLeads, path + ".falseLeads", true);
    for (const [i, lead] of task.falseLeads.entries()) {
      text(lead, path + ".falseLeads[" + i + "]");
    }

    list(task.files, path + ".files");
    const names = new Set();
    for (const [i, file] of task.files.entries()) {
      const filePath = path + ".files[" + i + "]";
      record(file, fileKeys, filePath);
      text(file.fileName, filePath + ".fileName");
      unique(names, file.fileName, filePath + ".fileName");
      text(file.language, filePath + ".language");
      list(file.code, filePath + ".code");
      for (const [line, value] of file.code.entries()) {
        // Blank lines are significant in a code review.
        if (typeof value !== "string") {
          throw new CatalogError(filePath + ".code[" + line + "]", "expected a string");
        }
      }
      fileCount += 1;
    }
  }
  return { tasks: ids.size, files: fileCount };
}

module.exports = { checkCatalog, CatalogError };
