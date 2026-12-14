export const projects = ["InsightFlare", "NeutralPress"] as const;
export type Counts = { totalCount: number };
export type Repo = { name: string; stargazerCount: number; forkCount: number; openIssues: Counts; closedIssues: Counts; openPRs: Counts; mergedPRs: Counts; closedPRs: Counts; releases: Counts; watchers: Counts; diskUsage: number; languages: { totalSize: number; edges: { size: number; node: { name: string; color: string | null } }[] } };
export type Day = { date: string; contributionCount: number; contributionLevel: string };
export type Calendar = { totalContributions: number; weeks: { contributionDays: Day[] }[] };
export type Activity = { totalCommitContributions: number; totalIssueContributions: number; totalPullRequestContributions: number; totalPullRequestReviewContributions: number; contributionCalendar: Calendar };
export type Community = { following: number; starred: number; watching: number; gists: number; contributedTo: number; issueComments: number; discussions: number; discussionComments: number; authoredIssues: number; authoredPRs: number };
export type Model = { date: string; login: string; createdAt: string; followers: number; repos: Repo[]; activity: Activity; community: Community };
export type Snapshot = { date: string; stars: number; projects: Record<string, number> };

const query = `query($login:String!, $cursor:String, $from:DateTime!, $to:DateTime!, $includeActivity:Boolean!) {
  user(login:$login) {
    login createdAt followers { totalCount }
    following @include(if:$includeActivity) { totalCount }
    starredRepositories @include(if:$includeActivity) { totalCount }
    watching @include(if:$includeActivity) { totalCount }
    gists(privacy:PUBLIC) @include(if:$includeActivity) { totalCount }
    repositoriesContributedTo(first:1,includeUserRepositories:false) @include(if:$includeActivity) { totalCount }
    issueComments @include(if:$includeActivity) { totalCount }
    repositoryDiscussions(first:1) @include(if:$includeActivity) { totalCount }
    repositoryDiscussionComments(first:1) @include(if:$includeActivity) { totalCount }
    contributionsCollection(from:$from,to:$to) @include(if:$includeActivity) {
      totalCommitContributions totalIssueContributions totalPullRequestContributions totalPullRequestReviewContributions
      contributionCalendar { totalContributions weeks { contributionDays { date contributionCount contributionLevel } } }
    }
    repositories(first:50,after:$cursor,ownerAffiliations:[OWNER],privacy:PUBLIC,isFork:false) {
      pageInfo { hasNextPage endCursor }
      nodes {
        name stargazerCount forkCount diskUsage
        openIssues:issues(states:OPEN) { totalCount }
        closedIssues:issues(states:CLOSED) { totalCount }
        openPRs:pullRequests(states:OPEN) { totalCount }
        mergedPRs:pullRequests(states:MERGED) { totalCount }
        closedPRs:pullRequests(states:CLOSED) { totalCount }
        releases { totalCount } watchers { totalCount }
        languages(first:20,orderBy:{field:SIZE,direction:DESC}) { totalSize edges { size node { name color } } }
      }
    }
  }
  authoredIssues:search(query:"is:issue is:public author:RavelloH",type:ISSUE,first:1) @include(if:$includeActivity) { issueCount }
  authoredPRs:search(query:"is:pr is:public author:RavelloH",type:ISSUE,first:1) @include(if:$includeActivity) { issueCount }
}`;

export async function collect(token: string, now = new Date()): Promise<Model> {
  const date = now.toISOString().slice(0,10);
  const from = new Date(date + "T00:00:00Z");
  from.setUTCDate(from.getUTCDate()-364);
  let cursor: string | null = null;
  let activity: Activity | undefined;
  let user: any;
  let community: Community | undefined;
  const repos: Repo[] = [];
  const seen = new Set<string>();
  do {
    const response = await fetch("https://api.github.com/graphql", {
      method:"POST", headers:{Authorization:"Bearer "+token,"Content-Type":"application/json","User-Agent":"RavelloH-profile-metrics"},
      body:JSON.stringify({query,variables:{login:"RavelloH",cursor,from:from.toISOString(),to:now.toISOString(),includeActivity:cursor===null}}),
      signal:AbortSignal.timeout(45_000)
    });
    if (!response.ok) throw new Error("GitHub HTTP "+response.status);
    const body = await response.json();
    if (body.errors?.length || !body.data?.user) throw new Error(JSON.stringify(body.errors ?? "Missing user"));
    user = body.data.user;
    if (!activity) {
      activity = user.contributionsCollection;
      community = { following:user.following.totalCount, starred:user.starredRepositories.totalCount, watching:user.watching.totalCount, gists:user.gists.totalCount, contributedTo:user.repositoriesContributedTo.totalCount, issueComments:user.issueComments.totalCount, discussions:user.repositoryDiscussions.totalCount, discussionComments:user.repositoryDiscussionComments.totalCount, authoredIssues:body.data.authoredIssues.issueCount, authoredPRs:body.data.authoredPRs.issueCount };
    }
    for (const repo of user.repositories.nodes) {
      if (!repo || seen.has(repo.name)) throw new Error("Invalid or duplicate repository");
      seen.add(repo.name); repos.push(repo);
    }
    const page = user.repositories.pageInfo;
    if (page.hasNextPage && (!page.endCursor || page.endCursor===cursor)) throw new Error("Invalid pagination cursor");
    cursor = page.hasNextPage ? page.endCursor : null;
  } while(cursor);
  if (!community || !activity?.contributionCalendar.weeks.length || projects.some(p=>!seen.has(p))) throw new Error("Missing required profile data");
  return {date,login:user.login,createdAt:user.createdAt,followers:user.followers.totalCount,repos,activity,community};
}

export const sumStars = (m: Model) => m.repos.reduce((n,r)=>n+r.stargazerCount,0);
export function snapshot(m: Model): Snapshot {
  return {date:m.date,stars:sumStars(m),projects:Object.fromEntries(projects.map(p=>[p,m.repos.find(r=>r.name===p)!.stargazerCount]))};
}
export function mergeHistory(history: Snapshot[], next: Snapshot): Snapshot[] {
  return [...history.filter(h=>h.date!==next.date),next].sort((a,b)=>a.date.localeCompare(b.date));
}
export function languages(repos: Repo[]) {
  const sizes = new Map<string,{name:string;size:number;color:string|null}>();
  let total=0;
  for(const repo of repos) {
    total+=repo.languages.totalSize;
    for(const edge of repo.languages.edges) {
      const l=edge.node; const old=sizes.get(l.name);
      sizes.set(l.name,{name:l.name,size:(old?.size??0)+edge.size,color:l.color});
    }
  }
  const top=[...sizes.values()].sort((a,b)=>b.size-a.size || a.name.localeCompare(b.name)).slice(0,6);
  const rest=Math.max(0,total-top.reduce((n,l)=>n+l.size,0));
  if(rest) top.push({name:"Other",size:rest,color:null});
  return {total,items:top};
}
