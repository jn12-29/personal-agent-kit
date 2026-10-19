---
name: pjlab-kubebrain
description: Inspect and use PJLab/Kubebrain workspaces, rlaunch workers, and rjob jobs. Use for cluster resource selection, scheduling, images, networking, mounts, and runtime diagnosis; verify deployment-specific settings in the target environment.
---

# PJLab / Kubebrain

Requires shell access to the target environment. Distinguish the persistent development workspace, an allocated `rlaunch` worker, and an `rjob` job: their images, mounts, environment variables, and network routes may differ.

Project instructions define experiment entrypoints, settings, and checkpoint behavior. Use this skill for cluster mechanics; apply `run-experiments` when executing or monitoring experiments.

## Working method

1. Use the user's parameters and established project configuration. For skill or environment validation, limit the workload to the operations being tested. Inspect only relevant live state; reuse prior results unless inputs changed or a failure contradicts them.
2. Check command-specific local help for unfamiliar or changed CLI behavior. Use external environment notes for known client restrictions.
3. Read the relevant reference below. Diagnose failures in the execution context where they occur.

For a general environment report, run from this skill's directory:

```bash
bash scripts/inspect-env.sh
```

The script reports the current shell only; it allocates no compute and does not test connectivity or worker/job mounts.

## Local context

Keep deployment and project information outside this skill, in the source repository's Git-ignored `.local/pjlab-kubebrain/` folder. Resolve installed skill symlinks when locating the source repository:

- `environment.md`: user/site resource policy, identity, quota groups, placement labels, images, networking, access permissions, and observed client restrictions. Read it before choosing resources or using deployment-specific options.
- `projects/<project>.md`: prepared environments and artifact IDs, project paths, runtime setup, and validation results. Read the relevant project record before preparing dependencies or reusing artifacts.

Use the task's project instructions to locate any additional project-owned records. If a required setting or authorization is missing, resolve it before the operation. These records describe their stated scope; live quota, capacity, and job progress come from relevant live queries.

When recording new information, keep reusable CLI/API methods here, environment facts and user policy in `environment.md`, project artifacts and validation in the project record, and per-run state in the experiment task report. Reuse established findings unless a change or failure invalidates them.

## Execution constraints

- Preserve user-supplied charged groups, namespaces, placement options, and resource requests unless evidence requires a change. Workspace quota groups do not necessarily permit workloads.
- Reuse prepared images, environments, and uploaded dependency archives. Do not recompress or re-upload unchanged dependencies for each task; see [storage.md](references/storage.md#reuse-environment-archives).
- Apply user/site GPU caps across concurrent work. Before launching or submitting, count active `rlaunch` worker GPUs and all relevant queued, starting, or running `rjob` requests, including replicas, plus the new request.
- Use `bash -c` when the inherited environment suffices; follow the environment record for initialization restrictions.

## References

Read only what the task needs:

- [compute.md](references/compute.md): `rlaunch`, resources, quota queries, scheduling, and image discovery/publishing.
- [rjob.md](references/rjob.md): submission, replica/terminal access, logs, recovery, and cleanup.
- [network.md](references/network.md): proxies, `no_proxy`, and connectivity diagnosis.
- [storage.md](references/storage.md): mounts, persistent outputs, and reusable environment archives.
