#!/usr/bin/env node
/*
 * check-courses.js — validate a college course data file (data/courses/<subject>.json).
 *
 *   node scripts/check-courses.js data/courses/physics.json
 *
 * `npm run build` runs it first; exit code 1 (errors) stops the build. Checks: unique course ids;
 * every school, group, year, topic key and source id a course uses exists; topics and topicsSome
 * don't overlap; every note's source is one of that course's sources; codes look like "PHY 2048" or
 * "PHYS 2350" (lab codes too, with an optional L); `checked` is a real date; both languages present.
 */
"use strict";
const fs = require("node:fs");

const file = process.argv[2];
if (!file) { console.error("Usage: node scripts/check-courses.js <data.json>"); process.exit(2); }

let D;
try { D = JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { console.error(`check-courses: ${file}: ${e.message}`); process.exit(1); }
const errors = [];
const err = (m) => errors.push(m);
const CODE = /^[A-Z]{3,4} \d{3,4}$/;
const LAB = /^[A-Z]{3,4} \d{3,4}L?$/;

function realDate(s) {
  if (!/^\d{4}-\d\d-\d\d$/.test(s || "")) return false;
  const d = new Date(s + "T12:00:00Z");
  return !isNaN(d) && d.toISOString().slice(0, 10) === s;
}
function bi(o, where) {
  if (!o || typeof o !== "object") return err(`${where}: missing text`);
  for (const l of ["en", "es"]) if (typeof o[l] !== "string" || !o[l].trim()) err(`${where}: missing ${l === "en" ? "English" : "Spanish"}`);
}
const keys = (k) => new Set(Object.keys(D[k] || {}));

for (const k of ["subject", "checked", "schools", "groups", "tracks", "topics", "years", "sources", "courses"]) if (!D[k]) err(`missing top-level "${k}"`);
if (!realDate(D.checked)) err(`checked: not a valid date "${D.checked}" (YYYY-MM-DD)`);

const schools = keys("schools"), groups = keys("groups"), tracks = keys("tracks"), topics = keys("topics"),
  years = keys("years"), sources = keys("sources"), resources = keys("resources");
for (const [k, s] of Object.entries(D.schools || {})) if (!s.short || !s.name) err(`school ${k}: short and name required`);
for (const [k, g] of Object.entries(D.groups || {})) {
  bi(g, `group ${k}`);
  if (!tracks.has(g.track)) err(`group ${k}: unknown track "${g.track}"`);
  if (!Number.isInteger(g.order)) err(`group ${k}: order must be an integer`);
}
for (const [k, t] of Object.entries(D.tracks || {})) { bi(t, `track ${k}`); bi(t.who, `track ${k}.who`); }
for (const [k, t] of Object.entries(D.topics || {})) {
  bi(t, `topic ${k}`);
  if (t.resource !== undefined && !resources.has(t.resource)) err(`topic ${k}: unknown resource "${t.resource}"`);
}
for (const [k, r] of Object.entries(D.resources || {})) bi(r, `resource ${k}`);
for (const [k, y] of Object.entries(D.years || {})) bi(y, `year ${k}`);
for (const [k, s] of Object.entries(D.sources || {})) {
  if (!s.url || !s.label) err(`source ${k}: url and label required`);
  else if (!s.internal && !/^https:\/\//.test(s.url)) err(`source ${k}: url must be https:// (or mark it internal)`);
}

const ids = new Set();
for (const [i, c] of (D.courses || []).entries()) {
  const w = `course ${c.id || "#" + i}`;
  if (!c.id) err(`${w}: missing id`);
  else if (ids.has(c.id)) err(`${w}: duplicate id`);
  ids.add(c.id);
  if (!schools.has(c.school)) err(`${w}: unknown school "${c.school}"`);
  if (!groups.has(c.group)) err(`${w}: unknown group "${c.group}"`);
  if (!years.has(c.year)) err(`${w}: unknown year "${c.year}"`);
  if (!CODE.test(c.code || "")) err(`${w}: code "${c.code}" doesn't match ${CODE}`);
  if (!c.title || !String(c.title).trim()) err(`${w}: missing title`);
  if (!Number.isInteger(c.credits) || c.credits < 1) err(`${w}: credits must be a positive integer`);
  if (c.lab !== null && c.lab !== "included") {
    if (!c.lab || typeof c.lab !== "object") err(`${w}: lab must be null, "included" or { code, credits }`);
    else {
      if (!LAB.test(c.lab.code || "")) err(`${w}: lab code "${c.lab.code}" doesn't match ${LAB}`);
      if (!Number.isInteger(c.lab.credits) || c.lab.credits < 1) err(`${w}: lab credits must be a positive integer`);
    }
  }
  bi(c.prereq, `${w}.prereq`);
  const t = c.topics || [], some = c.topicsSome || [];
  if (!Array.isArray(t) || !t.length) err(`${w}: topics must be a non-empty list`);
  for (const k of [...t, ...some]) if (!topics.has(k)) err(`${w}: unknown topic "${k}"`);
  for (const k of some) if (t.includes(k)) err(`${w}: topic "${k}" is in both topics and topicsSome`);
  if (new Set(t).size !== t.length || new Set(some).size !== some.length) err(`${w}: repeated topic`);
  const srcs = c.sources || [];
  if (!srcs.length) err(`${w}: no sources`);
  for (const s of srcs) if (!sources.has(s)) err(`${w}: unknown source "${s}"`);
  if (!srcs.some((s) => D.sources && D.sources[s] && !D.sources[s].internal)) err(`${w}: needs at least one public (non-internal) source`);
  for (const [j, n] of (c.notes || []).entries()) {
    bi(n, `${w}.notes[${j}]`);
    if (!srcs.includes(n.source)) err(`${w}.notes[${j}]: source "${n.source}" isn't in the course's sources`);
  }
  if (!["verified", "older-description"].includes(c.status)) err(`${w}: unknown status "${c.status}"`);
}

if (errors.length) {
  console.error(`check-courses: ${file}: ${errors.length} error${errors.length === 1 ? "" : "s"}\n  - ${errors.join("\n  - ")}`);
  process.exit(1);
}
console.log(`check-courses: ${file}: ok (${ids.size} courses, checked ${D.checked})`);
