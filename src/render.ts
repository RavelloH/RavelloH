import {icons, type IconName} from "./icons.ts";
import {languages, projects, sumStars, type Model, type Snapshot, type Repo} from "./collect.ts";

const esc=(s:unknown)=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]!));
const fmt=(n:number)=>new Intl.NumberFormat("en-US").format(n);
const palette={
 light:{bg:"#ffffff",fg:"#17212b",muted:"#455565",line:"#c5cdd6",blue:"#0755a3",empty:"#e9edf1",green:["#e9edf1","#9bd9a8","#46a758","#23823b","#17652d"],open:"#1a7f37",merged:"#8250df",closed:"#b42324",other:"#687787"},
 dark:{bg:"#0d1117",fg:"#e6edf3",muted:"#a6b0ba",line:"#303b48",blue:"#58a6ff",empty:"#21262d",green:["#21262d","#0e4429","#006d32","#26a641","#39d353"],open:"#3fb950",merged:"#bc8cff",closed:"#f85149",other:"#89929b"}
};
export type Theme=keyof typeof palette;
const levels=["NONE","FIRST_QUARTILE","SECOND_QUARTILE","THIRD_QUARTILE","FOURTH_QUARTILE"];
export function repoStatus(repos:Repo[]){
  const sum=(key:"openIssues"|"closedIssues"|"openPRs"|"mergedPRs"|"closedPRs")=>repos.reduce((n,r)=>n+r[key].totalCount,0);
  return {issues:[sum("openIssues"),sum("closedIssues")],prs:[sum("openPRs"),sum("mergedPRs"),sum("closedPRs")]};
}
export function activityDetails(m:Model){
 const days=m.activity.contributionCalendar.weeks.flatMap(w=>w.contributionDays).sort((a,b)=>a.date.localeCompare(b.date));
 let streak=0,longest=0,active=0;
 for(const d of days){if(d.contributionCount>0){active++;streak++;longest=Math.max(longest,streak)}else streak=0}
 const current=days.at(-1)?.contributionCount===0?(()=>{let n=0;for(let i=days.length-2;i>=0&&days[i].contributionCount>0;i--)n++;return n})():streak;
 return {active,longest,current,average:days.length?m.activity.contributionCalendar.totalContributions/days.length:0};
}
export function render(m:Model,history:Snapshot[],theme:Theme):string{
 const c=palette[theme],a=m.activity,cal=a.contributionCalendar,u=m.community;
 const W=1200,L=12,R=1188,I=1176,H=history.length>1?1152:1026;
 const parts:string[]=[];
 const t=(x:number,y:number,s:unknown,size=19,color=c.fg,weight=400,anchor="start")=>parts.push('<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+color+'" font-weight="'+weight+'" text-anchor="'+anchor+'">'+esc(s)+'</text>');
 const line=(x1:number,y1:number,x2:number,y2:number)=>parts.push('<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+c.line+'"/>');
 const rect=(x:number,y:number,w:number,h:number,fill:string,rx=0,stroke?:string)=>parts.push('<rect x="'+x+'" y="'+y+'" width="'+Math.max(0,w)+'" height="'+h+'" rx="'+rx+'" fill="'+esc(fill)+'"'+(stroke?' stroke="'+stroke+'"':'')+'/>');
 const icon=(x:number,y:number,name:IconName,color=c.muted,size=19)=>parts.push('<g aria-hidden="true" transform="translate('+x+' '+y+') scale('+size/16+')" fill="'+color+'">'+icons[name]+'</g>');
 const heading=(x:number,y:number,s:string,name:IconName)=>{icon(x,y-18,name,c.blue,21);t(x+30,y,s,21,c.blue,600)};
 const label=(x:number,y:number,s:unknown)=>t(x,y,s,17,c.muted);
 const metric=(x:number,y:number,n:number,s:string,name:IconName)=>{icon(x,y-27,name,c.muted,24);t(x+34,y,fmt(n),35,c.fg,650);label(x,y+22,s)};
 const kv=(x:number,y:number,w:number,s:string,n:string|number,name:IconName)=>{icon(x,y-15,name,c.muted,17);label(x+25,y,s);t(x+w,y,typeof n==="number"?fmt(n):n,18,c.fg,550,"end")};
 const section=(y:number)=>line(L,y,R,y);
 const stats=repoStatus(m.repos);
 const status=(x:number,y:number,w:number,values:number[],names:string[],colors:string[],namesIcons:IconName[])=>{
   const total=values.reduce((n,v)=>n+v,0);rect(x,y,w,10,c.empty,1);
   let pos=x;values.forEach((n,i)=>{const size=total?w*n/total:0; if(size>0)rect(pos,y,size,10,colors[i]);pos+=size});
   values.forEach((n,i)=>{const px=x+i*w/values.length;icon(px,y+19,namesIcons[i],colors[i],18);t(px+26,y+34,names[i],16,c.muted);t(px+26,y+56,fmt(n),23,c.fg,600)});
 };
 rect(0,0,W,H,c.bg);
 t(L,38,m.login,32,c.blue,700);
 icon(L,47,"clock",c.muted,17);label(L+25,63,"Joined GitHub "+m.createdAt.slice(0,4)+"  /  Debug the life.");
 t(R,35,"GITHUB / DEVELOPMENT",14,c.muted,600,"end");
 t(R,62,"Updated "+m.date+" UTC",15,c.muted,400,"end");
 section(80);
 const cols=[L,L+300,L+600,L+900];
 [[sumStars(m),"Stars received"],[m.repos.length,"Public original repositories"],[m.followers,"Followers"],[m.repos.reduce((n,r)=>n+r.forkCount,0),"Forks received"]].forEach(([n,s],i)=>metric(cols[i],126,n as number,s as string,(["star","repo","people","repo-forked"] as const)[i]));
 section(166);
 const groupW=350, groupX=[L,412,812];
 heading(groupX[0],194,"Activity","graph");heading(groupX[1],194,"Community","people");heading(groupX[2],194,"Repositories","repo");
 label(groupX[0],217,"Lifetime · GitHub visible totals");
 label(groupX[1],217,"GitHub visible totals");
 label(groupX[2],217,"Public originals");
 const rows=[
 [["Public PRs opened",u.authoredPRs],["Public issues opened",u.authoredIssues],["Issue comments",u.issueComments],["Discussions started",u.discussions],["Discussion comments",u.discussionComments]],
 [["Following",u.following],["Repositories starred",u.starred],["Repositories watching",u.watching],["Public gists",u.gists],["Contributed repositories",u.contributedTo]],
 [["Releases",m.repos.reduce((n,r)=>n+r.releases.totalCount,0)],["Watchers",m.repos.reduce((n,r)=>n+r.watchers.totalCount,0)],["Disk usage",(m.repos.reduce((n,r)=>n+r.diskUsage,0)/1048576).toFixed(2)+" GiB"],["Issues",stats.issues.reduce((n,v)=>n+v,0)],["Pull requests",stats.prs.reduce((n,v)=>n+v,0)]]
 ] as const;
  const rowIcons:IconName[][]=[["git-pull-request","issue-opened","comment","comment-discussion","comment"],["people","star","eye","gist","repo-push"],["tag","eye","database","issue-opened","git-pull-request"]];
 rows.forEach((group,i)=>group.forEach(([s,n],j)=>kv(groupX[i],246+j*25,groupW,s,n,rowIcons[i][j])));
 section(365);
 heading(L,394,"Issues & pull requests","pulse");
 t(R,394,"Across all owned public original repositories",16,c.muted,400,"end");
 const half=568;
 icon(L,407,"issue-opened",c.muted,19);t(L+27,424,"Issues",19,c.fg,600);icon(620,407,"git-pull-request",c.muted,19);t(647,424,"Pull requests",19,c.fg,600);
 status(L,437,half,stats.issues,["Open","Closed"],[c.open,c.merged],["issue-opened","issue-closed"]);
 status(620,437,half,stats.prs,["Open","Merged","Closed"],[c.open,c.merged,c.closed],["git-pull-request","git-merge","git-pull-request-closed"]);
 section(514);
 heading(L,542,"Contributions","calendar");
 t(R,542,fmt(cal.totalContributions)+" contributions · rolling year",18,c.fg,500,"end");
 const dx=I/cal.weeks.length,cell=Math.min(17.5,dx-3),y0=578;
 let lastMonth="",lastLabel=-99;
 cal.weeks.forEach((week,i)=>{
  const d=week.contributionDays[0];
  if(d){const month=d.date.slice(0,7);if(month!==lastMonth){if(i-lastLabel>=3){t(L+i*dx,568,new Intl.DateTimeFormat("en",{month:"short",timeZone:"UTC"}).format(new Date(d.date+"T00:00:00Z")),15,c.muted);lastLabel=i}lastMonth=month}}
  for(const day of week.contributionDays){const y=new Date(day.date+"T00:00:00Z").getUTCDay();parts.push('<rect x="'+(L+i*dx).toFixed(2)+'" y="'+(y0+y*19)+'" width="'+cell.toFixed(2)+'" height="'+cell.toFixed(2)+'" rx="2" fill="'+c.green[Math.max(0,levels.indexOf(day.contributionLevel))]+'"><title>'+esc(day.date+": "+day.contributionCount+" contributions")+'</title></rect>')}
 });
 const detail=activityDetails(m);
 icon(L,713,"flame",c.muted,17);label(L+25,728,fmt(detail.active)+" active days · "+detail.longest+" day longest streak · "+detail.current+" day current streak · "+detail.average.toFixed(1)+" / day");
 t(1010,728,"Less",14,c.muted);c.green.forEach((color,i)=>rect(1052+i*18,715,15,15,color,2));t(R,728,"More",14,c.muted,400,"end");
 const acts=[[a.totalCommitContributions,"Commits"],[a.totalPullRequestContributions,"Pull requests"],[a.totalIssueContributions,"Issues"],[a.totalPullRequestReviewContributions,"PR reviews"]] as const;
 acts.forEach(([n,s],i)=>{icon(cols[i],739,(["git-commit","git-pull-request","issue-opened","checklist"] as const)[i],c.muted,19);t(cols[i]+27,756,fmt(n),21,c.fg,650);label(cols[i]+120,756,s)});
 section(773);
 // Languages and featured repositories occupy separate full-width rows.
 heading(L,802,"Languages","code");
 t(R,802,"Share of repository code by bytes",15,c.muted,400,"end");
 const lang=languages(m.repos);
 let lx=L;
 rect(L,817,I,11,c.empty,1);
 for(const l of lang.items){const w=lang.total?I*l.size/lang.total:0;rect(lx,817,w,11,l.color&&/^#[0-9a-f]{6}$/i.test(l.color)?l.color:c.other);lx+=w}
 lang.items.forEach((l,i)=>{const px=L+i*I/Math.max(1,lang.items.length);rect(px,845,10,10,l.color&&/^#[0-9a-f]{6}$/i.test(l.color)?l.color:c.other,1,c.line);t(px+17,855,l.name,16,c.fg);t(px+17,875,(100*l.size/lang.total).toFixed(1)+"%",15,c.muted)});
 section(891);
 heading(L,919,"Featured repositories","bookmark");
 projects.forEach((p,i)=>{const r=m.repos.find(r=>r.name===p)!;const x=i===0?L:620;const right=i===0?580:R;icon(x,931,"repo",c.muted,19);t(x+27,948,p,20,c.blue,600);icon(right-185,933,"star",c.muted,16);t(right-161,948,fmt(r.stargazerCount),17,c.fg,500);icon(right-82,933,"repo-forked",c.muted,16);t(right,948,fmt(r.forkCount),17,c.fg,500,"end");label(x+27,970,p==="InsightFlare"?"Privacy-friendly web analytics on Cloudflare":"A Next.js-based dynamic CMS");icon(x+27,980,"issue-opened",c.open,15);t(x+49,994,fmt(r.openIssues.totalCount)+" open / "+fmt(r.closedIssues.totalCount)+" closed",15,c.muted);icon(x+230,980,"git-pull-request",c.muted,15);t(x+251,994,fmt(r.openPRs.totalCount)+" open / "+fmt(r.mergedPRs.totalCount)+" merged / "+fmt(r.closedPRs.totalCount)+" closed",15,c.muted)});
 const first=history[0],last=history.at(-1);
 section(1008);
 if(first&&last&&history.length>1){
   heading(L,1037,"Star growth","graph");
   const min=Math.min(...history.map(h=>h.stars)),max=Math.max(...history.map(h=>h.stars)),start=Date.parse(first.date),end=Date.parse(last.date),delta=last.stars-first.stars;
   t(R,1037,(delta>=0?"+":"")+fmt(delta)+" net stars",18,c.fg,500,"end");
   const points=history.map(h=>[L+I*(Date.parse(h.date)-start)/Math.max(1,end-start),1100-45*(h.stars-min)/Math.max(1,max-min)]);
   line(L,1103,R,1103);parts.push('<polyline points="'+points.map(p=>p.map(n=>n.toFixed(2)).join(",")).join(" ")+'" fill="none" stroke="'+c.blue+'" stroke-width="2" stroke-linejoin="round"/>');
   label(L,1124,first.date+" · "+fmt(first.stars));t(R,1124,last.date+" · "+fmt(last.stars),17,c.muted,400,"end");
   t(R,1143,"SOURCE: GITHUB GRAPHQL API",12,c.muted,500,"end");
 }else {t(L,1021,"Star history · tracking since "+m.date,12,c.muted);t(R,1021,"SOURCE: GITHUB GRAPHQL API",12,c.muted,500,"end")}
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" role="img" aria-labelledby="title desc" font-family="Helvetica Neue, Helvetica, Arial, sans-serif"><title id="title">'+esc(m.login+" development metrics")+'</title><desc id="desc">'+esc(fmt(sumStars(m))+" stars, "+fmt(cal.totalContributions)+" rolling-year contributions. Public repository statistics, issue and pull request states, contribution calendar, languages and featured projects.")+'</desc>'+parts.join("\n")+'</svg>\n';
}
