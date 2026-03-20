# ci-benchmark-repo-2

OptiBot test repository — TypeScript project with complex types and multi-job workflow.

## Workflow

Workflow (`ci.yml`) with three jobs:
- **test-and-build**: checkout, setup-node (with cache), install, lint, typecheck, build, test
- **type-analysis**: deep type analysis (`needs: test-and-build`)
- **performance-check**: CI metrics summary (`needs: [test-and-build, type-analysis]`)

## Intentional Inefficiencies

| # | Inefficiency | Details |
|---|-------------|---------|
| 1 | No concurrency cancellation | Overlapping CI runs waste resources |
| 2 | Broad triggers | push to main/develop + PR to main, no path filters |
| 3 | Unnecessary needs chain | type-analysis and performance-check could run in parallel with test-and-build |

Note: dependency caching IS configured via `actions/setup-node` with `cache: npm`.

## Expected OptiBot Behavior

| Strategy | Detection | Static Analysis | Experiment | Expected Result |
|----------|-----------|----------------|------------|----------------|
| Add dependency cache | NOT detected | — | — | Already cached |
| Concurrency cancellation | Detected | Sufficient (skip) | Skipped | Auto-pass |
| Trigger narrowing | Detected | Needs experiment | 1 CI run | Pass if CI succeeds |
| Parallelize CI | Detected | Needs experiment | 1 CI run | Fails (YAML anchors bug) |

## Expected Final State

- 3 discoveries (no cache detection)
- 1 optimization PR (concurrency or triggers)
- Parallelize discovery = failed

