import {test} from "node:test";
import assert from "node:assert/strict";
import {languages,mergeHistory,snapshot,type Model,type Repo} from "./collect.ts";
import {render,repoStatus,activityDetails} from "./render.ts";
const count=(totalCount:number)=>({totalCount});
const repo=(name:string,stars:number,ts:number):Repo=>({name,stargazerCount:stars,forkCount:1,diskUsage:1024,openIssues:count(2),closedIssues:count(8),openPRs:count(3),mergedPRs:count(10),closedPRs:count(4),releases:count(2),watchers:count(1),languages:{totalSize:100,edges:[{size:ts,node:{name:"TypeScript",color:"#3178c6"}}]}});
const model:Model={date:"2026-12-14",login:"A<&",createdAt:"2020-01-01",followers:84,repos:[repo("InsightFlare",8,90),repo("NeutralPress",4,50)],community:{following:6,starred:126,watching:71,gists:14,contributedTo:34,issueComments:169,discussions:12,discussionComments:11,authoredIssues:55,authoredPRs:207},activity:{totalCommitContributions:10,totalIssueContributions:1,totalPullRequestContributions:2,totalPullRequestReviewContributions:0,contributionCalendar:{totalContributions:13,weeks:[{contributionDays:[{date:"2026-12-14",contributionCount:13,contributionLevel:"FOURTH_QUARTILE"}]}]}}};
test("language bytes include unclassified remainder",()=>{assert.equal(languages(model.repos).total,200);assert.equal(languages(model.repos).items[0].size,140);assert.equal(languages(model.repos).items[1].size,60)});
test("daily snapshots replace existing dates",()=>{const s=snapshot(model);assert.equal(s.stars,12);assert.deepEqual(mergeHistory([s],{...s,stars:15}),[{...s,stars:15}])});
test("both SVGs are deterministic, escaped, and self-contained",()=>{for(const theme of ["light","dark"] as const){const a=render(model,[snapshot(model)],theme);assert.equal(a,render(model,[snapshot(model)],theme));assert.match(a,/A&lt;&amp;/);assert.match(a,/InsightFlare/);assert.match(a,/NeutralPress/);assert.match(a,/width="1200"/);assert.match(a,/Issues &amp; pull requests/);assert.doesNotMatch(a,/foreignObject|<script|NaN|Infinity/)}assert.notEqual(render(model,[],"light"),render(model,[],"dark"));assert.match(render(model,[],"light"),/fill="#ffffff"/);assert.match(render(model,[],"dark"),/fill="#0d1117"/)});
test("history chart appears only with multiple real samples",()=>{const s=snapshot(model);assert.doesNotMatch(render(model,[s],"dark"),/<polyline/);assert.match(render(model,[{...s,date:"2026-12-13",stars:10},s],"dark"),/<polyline/);});
test("repository issue and pull request states aggregate independently",()=>{assert.deepEqual(repoStatus(model.repos),{issues:[4,16],prs:[6,20,8]});assert.deepEqual(repoStatus([]),{issues:[0,0],prs:[0,0,0]})});
test("active days and streaks come from contribution dates",()=>{assert.deepEqual(activityDetails(model),{active:1,longest:1,current:1,average:13})});
test("native icons and full-width independent language and project sections",()=>{
 for(const theme of ["light","dark"] as const){
  const svg=render(model,[snapshot(model)],theme);
  assert.ok((svg.match(/aria-hidden="true"/g)||[]).length>=40);
  assert.doesNotMatch(svg,/undefined|null</g);
  const language=svg.match(/<text x="42" y="(\d+)"[^>]*>Languages<\/text>/);
  const projects=svg.match(/<text x="42" y="(\d+)"[^>]*>Featured repositories<\/text>/);
  assert.ok(language&&projects&&Number(projects[1])>Number(language[1]));
 }
});
