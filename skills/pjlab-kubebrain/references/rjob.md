# Scheduler-managed jobs with `rjob`

Use command-specific `--help` for the operation being performed. The examples below show command structure; use the external environment record for launch settings and known client restrictions.

## Submit

Resolve the command, namespace, resources/replicas, image, job-visible code/data paths, and persistent output directory. Reuse the project's established launcher and configuration. Do not assume a workspace `.venv` or interpreter works inside a different image: its path, Python ABI, and native libraries must match the job runtime.

```bash
PROJECT_DIR="<absolute-project-path>"
JOB_SHOW_NAME="<unique-show-name>"
NAMESPACE="<namespace>"

rjob submit \
  --name "$JOB_SHOW_NAME" --namespace "$NAMESPACE" \
  --folder "$PROJECT_DIR" \
  --image="<registry/repository:tag>" \
  --charged-group="<workload-group>" --private-machine="<placement-mode>" \
  -P 1 --gpu="<count>" --cpu="<cores>" --memory="<MiB>" \
  --mount="<source:target>" \
  -- bash -c 'set -eo pipefail; cd <job-visible-project-path>; <experiment-command>'
```

`--folder` packages/uploads code; omit it when code is already available through a verified mount. Include only required mounts. `rjob` image, upload, and lifecycle behavior differ from `rlaunch`; translate a validated command deliberately rather than copying its flags wholesale.

Resolve code delivery explicitly: `--folder` uploads the selected directory's current contents. Check the client's ignore rules in the external environment record and maintain the project's `.rjobignore` accordingly. Exclude local environments, caches, datasets, outputs, and credentials that the job does not need. Uploaded code represents the submission contents; code read from a shared mount can change during a run, so avoid editing that running experiment's code. Keep submission options alongside the project launcher instead of creating another training entrypoint.

Put multi-step environment restoration, experiment execution, and result export in a project-owned entry file and reference that file from the submission command. Keep long program bodies out of inline `python -c` or shell arguments.

Pass required task-specific environment variables through `--env KEY=value` or initialize them in the entry command; do not infer the container environment from the submit shell. Keep the scheduler's device visibility settings.

Apply the GPU cap in `SKILL.md`, including every replica and queued request, before submission.

## Preview side effects

Use `--dry-run true` for a new manifest or `--predict-only true` for placement diagnosis when needed. Reuse established application/runtime checks instead of repeating them for every submission.

Preview can still have upload or replacement side effects; check the external client notes before using those options. Preserve an existing project-owned `.rjobignore`. Informational output may precede YAML. A generated manifest establishes neither placement nor image/runtime suitability.

## Runtime and monitoring

Keep the experiment in the job entry command; use a separate terminal for inspection. A training process started only from a terminal needs its own lifetime management. Record the command/source revision and job identity; write logs, metrics, and checkpoints to job-visible persistent storage. Use unbuffered logging when needed. A job may restore a prepared environment during bootstrap; keep dependency installation or rebuilding outside formal runs unless requested. Configure restarts/self-healing only for restart-safe commands within the user's authorized scope.

`--name` sets the show name; the service can generate a different metadata name with a suffix. Record the submitted metadata name or resolve it by the unique show name:

```bash
rjob list --name "$JOB_SHOW_NAME" --namespace "$NAMESPACE"
RJOB_NAME="<metadata-name-from-submit-or-list>"
rjob get "$RJOB_NAME" --namespace "$NAMESPACE"
rjob events "$RJOB_NAME" --namespace "$NAMESPACE"
rjob logs job "$RJOB_NAME" --tail-lines 100 --namespace "$NAMESPACE"
```

During queuing, inspect state and scheduling events; replica logs may not exist yet. Once running, check application progress and advancing outputs/checkpoints. An allocated GPU slot does not establish GPU utilization, and process exit alone does not establish experiment success.

When a job stays queued despite predicted capacity, inspect the actual replica's affinity and resource requests, then the PodGroup's scheduling conditions. A successful `rlaunch` prediction does not validate the effective `rjob` placement constraints. Node-label values are case-sensitive; copy the actual value rather than normalizing its spelling. Use the exact label from the external environment record.

For a specific replica, resolve it through the job metadata name:

```bash
brainctl get replicas.rjob.brainpp.cn -n "$NAMESPACE" \
  -l "rjob.brainpp.cn/rjob-name=$RJOB_NAME" \
  -o custom-columns=NAME:.metadata.name,PHASE:.status.phase,NODE:.status.nodeName,IP:.status.podIP
REPLICA_NAME="<exact-replica-name>"
rjob events "$REPLICA_NAME" --replica --namespace "$NAMESPACE"
rjob logs replica "$REPLICA_NAME" --tail-lines 100 --namespace "$NAMESPACE"
```

For a placement mismatch:

```bash
brainctl get replicas.rjob.brainpp.cn "$REPLICA_NAME" -n "$NAMESPACE" \
  -o 'jsonpath={.spec.affinity}{"\n"}{.spec.containers[*].resources.requests}{"\n"}'
brainctl get podgroups.scheduling.volcano.sh "$RJOB_NAME" -n "$NAMESPACE" \
  -o 'jsonpath={.status.conditions}{"\n"}'
brainctl get node "$NODE_NAME" -o 'jsonpath={.metadata.labels.GPUType}{"\n"}'
```

Check replica state/events before treating a log-client failure as an application failure. Consult the external environment record for known log API/client restrictions.

When checking priority or preemption, read the job's actual priority, task type and preemptible setting separately, then check replica events and restart history. A running job with no restarts can still suffer performance interference. For a slowdown, compare phase timings at equal workload, inspect per-device activity using physical GPU UUIDs, and compare compute processes, clocks and power with the launch baseline. Container PIDs and host PIDs reported by GPU tools may differ. Separate measured slowdown, suspected contention and confirmed process ownership. Prefer selected status fields over full job dumps containing command bodies and environment variables.

Use `rjob logs` for a tail snapshot. For a live stream, use the platform log viewer or `brainctl logs -n "$NAMESPACE" -f <pod-name> --tail=100` when Pod access is available. Ending a log viewer does not stop the job. For archival export, inspect `rjob download-logs --help` and its side effects before use.

## Enter a running job

A scheduler-managed job can also be inspected interactively. Resolve its replica and use the platform terminal. For automated diagnostic commands through the replica exec API, run the bundled helper from this skill's directory:

```bash
python scripts/replica-exec.py --namespace "$NAMESPACE" --container t0 \
  "$REPLICA_NAME" python -c 'import os; print(os.getcwd())'
```

Run it with the Python interpreter that provides the installed `rjob` SDK and Kubernetes streaming client; it uses mounted credentials without printing them. Pass the actual container name from the replica spec. It forwards stdout and stderr, releases streamed output buffers, and returns the remote command's exit code from the exec status channel. A missing status or an exec failure without a command exit code returns `1`. `--timeout` limits total stream duration, including time with active output, and returns `124` when exceeded; closing the connection does not establish that the remote command stopped. Keep training in the job entry command.

Replica-terminal permissions and direct Pod access are separate; consult the external environment record for established access checks.

When the corresponding Pod is visible and the identity has Pod exec access:

```bash
brainctl get pods -n "$NAMESPACE"
brainctl exec -n "$NAMESPACE" -it <pod-name> -- bash
```

Select the Pod for the intended job/replica; add `-c <container-name>` for a specific container. This starts a separate shell in the existing allocation and requires no new worker. The exec route does not require `sshd`. For SSH access, `rjob submit --enable-sshd` is a separate option that requires an image containing `sshd` and site-provided connection/authentication details.

## Stop, recover, and delete

Inspect the exact job and namespace before changing it. To halt execution, use `stop`; for a healthy run, consider its latest checkpoint and graceful shutdown behavior:

```bash
rjob stop "$RJOB_NAME" --namespace "$NAMESPACE"
rjob get "$RJOB_NAME" --namespace "$NAMESPACE"
```

Export required outputs before ending a container when they are not on persistent storage; allow an existing final-export wrapper to finish. A requested signal stop can appear as `Failed`, so record the stop reason separately from completed application results. Verify terminal state and resource release. Diagnose the failure before resubmission and resume from the intended checkpoint when available; avoid overwriting another run's outputs.

Delete only when removing that exact job object is intended:

```bash
rjob delete "$RJOB_NAME" --namespace "$NAMESPACE"
```

Preserve needed logs and job identity first. Avoid broad matching or `--force-all`; deleting a job does not authorize deleting its shared-storage results.
