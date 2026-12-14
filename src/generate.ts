import {readFile, writeFile, rename, mkdir} from "node:fs/promises";
import {collect, mergeHistory, snapshot, type Snapshot} from "./collect.ts";
import {render} from "./render.ts";

const token=process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
if(!token) throw new Error("GH_TOKEN or GITHUB_TOKEN required");
const model=await collect(token);
const path="data/history.json";
let history:Snapshot[]=[];
try{history=JSON.parse(await readFile(path,"utf8"))}catch(e){if((e as NodeJS.ErrnoException).code!=="ENOENT")throw e}
history=mergeHistory(history,snapshot(model));
const files = [
  ["github-metrics.svg",render(model,history,"light")],
  ["github-metrics-dark.svg",render(model,history,"dark")],
  [path,JSON.stringify(history,null,2)+"\n"]
] as const;
await mkdir("data",{recursive:true});
for(const [name,content] of files) await writeFile(name+".tmp",content);
for(const [name] of files) await rename(name+".tmp",name);
console.log(JSON.stringify({date:model.date,publicOriginalRepositories:model.repos.length,...snapshot(model),contributions:model.activity.contributionCalendar.totalContributions}));
