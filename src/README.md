# Profile metrics

Dependency-free TypeScript, rendered as native, self-contained SVGs. Node.js 24 or newer is required.

```sh
node --test src/metrics.test.ts
GH_TOKEN="$(gh auth token)" node src/generate.ts
```

In PowerShell, set `$env:GH_TOKEN = gh auth token` before generation.

- Repository totals and languages cover owned, public, non-fork repositories. Languages measure repository bytes, not individual authorship. Only the top 20 languages per repository are fetched; unclassified bytes are included in Other.
- The rolling-year contribution calendar and counts are GitHub's reported aggregates, which may include private contribution counts depending on account visibility and token permissions. No private repository names or contents are collected.
- Issue/PR state counts cover all owned public non-fork repositories. Authored public issue/PR totals use GitHub search; community totals use GitHub-visible counts and can vary with token permissions. Open PR counts include drafts. The current streak tolerates an unfinished day with no activity.
- Star history starts with the first observed daily snapshot. It is not a reconstructed historical series. Updates on the same UTC day replace that day's snapshot.
- Generation completes collection before writing output. An API error fails the workflow without committing any new image.
- GitHub Pages is retained to keep the previous public metrics URL working; the README itself uses repository-relative static images.
- `METRICS_TOKEN` is the existing GitHub API secret. The workflow's built-in token is used separately to commit generated assets.

Source files: `collect.ts` (data and aggregation), `render.ts` (grid, theme and charts), `generate.ts` (entry point), and `metrics.test.ts` (tests).
