#!/usr/bin/env node
/*
 * check-courses.js — validate college course data files (data/courses/<subject>.json).
 *
 *   node scripts/check-courses.js data/courses/physics.json [data/courses/calculus.json ...]
 *
 * `npm run build` runs it first on every college data file; exit code 1 (errors) stops the build.
 * Each file is checked against the other data files in its folder too (the "known" subject pages):
 * no course id may appear in two files, and a group's `related` link ({ page, group, en, es }) must
 * name a known subject page (another file's `subject`) and a group in that file. Per file: unique course ids;
 * every school, group, year, topic key and source id a course uses exists; topics and topicsSome
 * don't overlap; every note's source is one of that course's sources; codes look like "PHY 2048" or
 * "PHYS 2350" (lab codes too, with an optional L); `checked` is a real date; both languages present;
 * a course's optional `variant` is a key of `variants` (each with en/es); `topicsFrom`, when present,
 * is catalog, course-map or syllabus.
 */
"use strict";
const fs = require("node:fs");

const path = require("node:path");

const files = process.argv.slice(2);
if (!files.length) { console.error("Usage: node scripts/check-courses.js <data.json> [<data.json> ...]"); process.exit(2); }

// every data file: the ones given, plus the other *.json files in their folders (for the cross-file checks)
const load = (f) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch (e) { return e; } };
const ALL = new Map();
for (const f of files) ALL.set(path.resolve(f), load(f));
for (const dir of new Set(files.map((f) => path.dirname(path.resolve(f)))))
  for (const n of fs.readdirSync(dir).filter((n) => n.endsWith(".json")).sort()) if (!ALL.has(path.join(dir, n))) ALL.set(path.join(dir, n), load(path.join(dir, n)));
const bySubject = new Map([...ALL].filter(([, d]) => !(d instanceof Error) && d && d.subject).map(([f, d]) => [d.subject, { file: f, D: d }]));
const TOPICS_FROM = ["catalog", "course-map", "syllabus"];
let failed = false;

for (const file of files) {
  const D = ALL.get(path.resolve(file));
  if (D instanceof Error) { console.error(`check-courses: ${file}: ${D.message}`); failed = true; continue; }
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
    if (g.related !== undefined) {
      const r = g.related || {};
      bi(r, `group ${k}.related`);
      const target = bySubject.get(r.page);
      if (!target || r.page === D.subject) err(`group ${k}.related: page "${r.page}" isn't a known college subject page (${[...bySubject.keys()].filter((s) => s !== D.subject).join(", ") || "none"})`);
      else if (!target.D.groups || !target.D.groups[r.group]) err(`group ${k}.related: group "${r.group}" doesn't exist in ${path.relative(process.cwd(), target.file)}`);
    }
  }
  for (const [k, v] of Object.entries(D.variants || {})) bi(v, `variant ${k}`);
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
    if (c.variant !== undefined && !(D.variants && Object.prototype.hasOwnProperty.call(D.variants, c.variant))) err(`${w}: unknown variant "${c.variant}"`);
    if (c.topicsFrom !== undefined && !TOPICS_FROM.includes(c.topicsFrom)) err(`${w}: topicsFrom "${c.topicsFrom}" must be one of ${TOPICS_FROM.join(", ")}`);
    if (c.id) for (const [f, other] of ALL) {
      if (f === path.resolve(file) || other instanceof Error || !other || !Array.isArray(other.courses)) continue;
      if (other.courses.some((o) => o.id === c.id)) err(`${w}: id also used in ${path.relative(process.cwd(), f)} (course ids must be unique across all data files)`);
    }
    if (!["verified", "older-description"].includes(c.status)) err(`${w}: unknown status "${c.status}"`);
  }

  if (errors.length) {
    console.error(`check-courses: ${file}: ${errors.length} error${errors.length === 1 ? "" : "s"}\n  - ${errors.join("\n  - ")}`);
    failed = true;
    continue;
  }
  console.log(`check-courses: ${file}: ok (${ids.size} courses, checked ${D.checked})`);
}
if (failed) process.exit(1);
