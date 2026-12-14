import {languages, projects, sumStars, type Model, type Snapshot} from "./collect.ts";

const esc = (s: unknown) => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]!));
const fmt = (n:number) => new Intl.NumberFormat("en-US").format(n);
const palette = {
 light:{fg:"#24292f",muted:"#57606a",line:"#d0d7de",blue:"#0969da",empty:"#ebedf0",green:["#ebedf0","#9be9a8","#40c463","#30a14e","#216e39"],other:"#8c959f"},
 dark:{fg:"#e6edf3",muted:"#9198a1",line:"#30363d",blue:"#58a6ff",empty:"#21262d",green:["#21262d","#0e4429","#006d32","#26a641","#39d353"],other:"#6e7681"}
};
export type Theme = keyof typeof palette;
const levels = ["NONE","FIRST_QUARTILE","SECOND_QUARTILE","THIRD_QUARTILE","FOURTH_QUARTILE"];
export function render(m:Model,history:Snapshot[],theme:Theme):string {
  const c=palette[theme], a=m.activity, cal=a.contributionCalendar;
  const W=960, H=history.length>1?840:724;
  const parts:string[]=[];
  const t=(x:number,y:number,s:unknown,size=15,color=c.fg,weight=400,anchor="start")=>parts.push('<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+color+'" font-weight="'+weight+'" text-anchor="'+anchor+'">'+esc(s)+'</text>');
  const line=(x1:number,y1:number,x2:number,y2:number)=>parts.push('<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+c.line+'"/>');
  const rect=(x:number,y:number,w:number,h:number,fill:string,rx=0)=>parts.push('<rect x="'+x+'" y="'+y+'" width="'+Math.max(0,w)+'" height="'+h+'" rx="'+rx+'" fill="'+esc(fill)+'"/>');
  const heading=(x:number,y:number,s:string)=>t(x,y,s,17,c.blue,600);
  const label=(x:number,y:number,s:string)=>t(x,y,s,13,c.muted);
  const metric=(x:number,y:number,n:number,s:string)=>{t(x,y,fmt(n),29,c.fg,600);label(x,y+21,s)};
  // Four-column Swiss grid. No card backgrounds, shadows or foreignObject.
  t(24,39,m.login,28,c.blue,700);
  label(24,61,"Joined GitHub "+m.createdAt.slice(0,4));
  t(936,37,"GITHUB / DEVELOPMENT",12,c.muted,600,"end");
  t(936,60,"Updated "+m.date+" UTC",12,c.muted,400,"end");
  line(24,78,936,78);
  heading(24,105,"Overview");
  const metrics:[[number,string],[number,string],[number,string],[number,string]]=[[sumStars(m),"Stars received"],[m.repos.length,"Public original repositories"],[m.followers,"Followers"],[m.repos.reduce((n,r)=>n+r.forkCount,0),"Forks received"]];
  metrics.forEach(([n,s],i)=>metric(24+i*234,146,n,s));
  line(24,186,936,186);
  heading(24,212,"Contributions");
  t(936,212,fmt(cal.totalContributions)+" contributions · rolling year",14,c.muted,400,"end");
  const weeks=cal.weeks, dx=Math.min(16.9,912/weeks.length), cell=Math.min(13.2,dx-2.5), y0=246;
  let lastMonth="",lastLabel=-99;
  weeks.forEach((week,i)=>{
    const day=week.contributionDays[0];
    if(day){const month=day.date.slice(0,7); if(month!==lastMonth){if(i-lastLabel>=3){t(24+i*dx,239,new Intl.DateTimeFormat("en",{month:"short",timeZone:"UTC"}).format(new Date(day.date+"T00:00:00Z")),11,c.muted);lastLabel=i}lastMonth=month;}}
    for(const d of week.contributionDays){
      const y=new Date(d.date+"T00:00:00Z").getUTCDay();
      const color=c.green[Math.max(0,levels.indexOf(d.contributionLevel))];
      parts.push('<rect x="'+(24+i*dx).toFixed(2)+'" y="'+(y0+y*16)+'" width="'+cell.toFixed(2)+'" height="'+cell.toFixed(2)+'" rx="2" fill="'+color+'"><title>'+esc(d.date+": "+d.contributionCount+" contributions")+'</title></rect>');
    }
  });
  label(24,374,"GitHub contribution calendar");
  t(808,374,"Less",11,c.muted); c.green.forEach((color,i)=>rect(838+i*14,364,11,11,color,2));t(936,374,"More",11,c.muted,400,"end");
  const acts=[[a.totalCommitContributions,"Commits"],[a.totalPullRequestContributions,"Pull requests"],[a.totalIssueContributions,"Issues"],[a.totalPullRequestReviewContributions,"PR reviews"]] as const;
  acts.forEach(([n,s],i)=>metric(24+i*234,410,n,s));
  line(24,448,936,448);
  heading(24,476,"Languages");
  t(936,476,"Public original repositories · by bytes",13,c.muted,400,"end");
  const lang=languages(m.repos); let x=24;
  rect(24,493,912,9,c.empty,2);
  for(const l of lang.items){const w=lang.total?912*l.size/lang.total:0;rect(x,493,w,9,l.color&&/^#[0-9a-f]{6}$/i.test(l.color)?l.color:c.other);x+=w}
  lang.items.forEach((l,i)=>{
    const px=24+(i%4)*234, py=527+Math.floor(i/4)*22;
    rect(px,py-10,8,8,l.color&&/^#[0-9a-f]{6}$/i.test(l.color)?l.color:c.other,1);
    t(px+15,py,l.name,13,c.fg);t(px+211,py,(100*l.size/lang.total).toFixed(1)+"%",12,c.muted,400,"end");
  });
  line(24,566,936,566);
  heading(24,594,"Selected projects");
  for(const [i,p] of projects.entries()){
    const r=m.repos.find(r=>r.name===p)!; const px=24+i*468;
    t(px,621,p,20,c.fg,600);
    t(px,643,fmt(r.stargazerCount)+" stars  /  "+fmt(r.forkCount)+" forks",13,c.muted);
    t(px,663,p==="InsightFlare"?"Privacy-friendly analytics on Cloudflare":"A Next.js-based dynamic CMS",13,c.muted);
  }
  line(24,681,936,681);
  const first=history[0], last=history.at(-1);
  if(first&&last&&history.length>1){
    heading(24,707,"Star growth");
    const min=Math.min(...history.map(h=>h.stars)),max=Math.max(...history.map(h=>h.stars));
    const start=Date.parse(first.date),end=Date.parse(last.date);
    const delta=last.stars-first.stars;
    t(936,707,(delta>=0?"+":"")+fmt(delta)+" net stars",14,c.muted,400,"end");
    line(24,778,936,778);
    const points=history.map(h=>[24+912*(Date.parse(h.date)-start)/Math.max(1,end-start), 770-42*(h.stars-min)/Math.max(1,max-min)]);
    parts.push('<polyline points="'+points.map(p=>p.map(n=>n.toFixed(2)).join(",")).join(" ")+'" fill="none" stroke="'+c.blue+'" stroke-width="2" stroke-linejoin="round"/>');
    label(24,798,first.date+" · "+fmt(first.stars));t(936,798,last.date+" · "+fmt(last.stars),13,c.muted,400,"end");
    label(24,824,"Daily snapshots · observed totals");
  }else label(24,705,"Daily star history · tracking since "+m.date);
  t(936,H-19,"SOURCE: GITHUB GRAPHQL API",11,c.muted,500,"end");
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" role="img" aria-labelledby="title desc" font-family="Helvetica Neue, Helvetica, Arial, sans-serif"><title id="title">'+esc(m.login+" development metrics")+'</title><desc id="desc">'+esc(fmt(sumStars(m))+" stars, "+fmt(cal.totalContributions)+" rolling-year contributions. Public repository statistics, contribution calendar, languages and selected projects.")+'</desc>'+parts.join("\n")+'</svg>\n';
}
