import assert from "node:assert/strict";
import test from "node:test";
import {compareSubjects} from "../src/admissions/equivalence.ts";
const s={name:"Algorithmique",description:"Graphes parcours algorithmes",credits:5,hours:30};
test("identical subject matches",()=>assert.equal(compareSubjects([s],[s]).coverage,1));
test("no evidence does not invent equivalence",()=>assert.equal(compareSubjects([], [s]).coverage,0));
test("single source cannot satisfy two targets",()=>assert.equal(compareSubjects([s],[s,s]).coverage,.5));
test("no target data yields null",()=>assert.equal(compareSubjects([s],[]).coverage,null));
