import {test} from "node:test";
import assert from "node:assert/strict";
import {languages,mergeHistory,snapshot,type Model} from "./collect.ts";
import {render} from "./render.ts";
const model:Model={date:"2026-12-14",login:"A<&",createdAt:"2020-01-01",followers:84,repos:[
{name:"InsightFlare",stargazerCount:8,forkCount:2,languages:{totalSize:100,edges:[{size:90,node:{name:"TypeScript",color:"#3178c6"}}]}},
{name:"NeutralPress",stargazerCount:4,forkCount:1,languages:{totalSize:100,edges:[{size:50,node:{name:"TypeScript",color:"#3178c6"}}]}}
],activity:{totalCommitContributions:10,totalIssueContributions:1,totalPullRequestContributions:2,totalPullRequestReviewContributions:0,contributionCalendar:{totalContributions:13,weeks:[{contributionDays:[{date:"2026-12-14",contributionCount:13,contributionLevel:"FOURTH_QUARTILE"}]}]}}};
test("language bytes include unclassified remainder",()=>{assert.equal(languages(model.repos).total,200);assert.equal(languages(model.repos).items[0].size,140);assert.equal(languages(model.repos).items[1].size,60)});
test("daily snapshots replace existing dates",()=>{const s=snapshot(model);assert.equal(s.stars,12);assert.deepEqual(mergeHistory([s],{...s,stars:15}),[{...s,stars:15}])});
test("both SVGs are deterministic, escaped, and self-contained",()=>{for(const theme of ["light","dark"] as const){const a=render(model,[snapshot(model)],theme);assert.equal(a,render(model,[snapshot(model)],theme));assert.match(a,/A&lt;&amp;/);assert.match(a,/InsightFlare/);assert.match(a,/NeutralPress/);assert.doesNotMatch(a,/foreignObject|<script|NaN|Infinity/)}assert.notEqual(render(model,[],"light"),render(model,[],"dark"))});
test("history chart appears only with multiple real samples",()=>{const s=snapshot(model);assert.doesNotMatch(render(model,[s],"dark"),/<polyline/);assert.match(render(model,[{...s,date:"2026-12-13",stars:10},s],"dark"),/<polyline/);});
