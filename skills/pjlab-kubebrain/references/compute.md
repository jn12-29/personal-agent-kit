# Compute and images

## Choose the execution context

Use the development workspace when it already meets the workload's needs. Use `rlaunch` when a new interactive allocation or command-scoped run is needed; use [rjob.md](rjob.md) for queueable, unattended experiments that need a lifecycle independent of the submitting terminal. A validated command can go directly to `rjob`; an interactive trial is useful only when runtime behavior is still unknown. For an existing running job, enter its container to debug the actual runtime instead of allocating another worker. Release idle debugging workers.

## `rlaunch`

Confirm unfamiliar flags with `rlaunch --help`. A command-scoped request has this shape:

```bash
rlaunch \
  --gpu=<count> --cpu=<cores> --memory=<MiB> \
  --charged-group=<workload-group> \
  --private-machine=<placement-mode> \
  -- bash -c 'set -eo pipefail; <commands>'
```

Use `-- bash` for an interactive shell. Add namespace, image, entrypoint, or mount options only when required by the current setup. See [storage.md](storage.md) for image-mode volumes.

Choose CPU and memory for the workload and GPU count for device capacity/parallelism. Apply the target pool's supported request sizes and CPU/memory tiers from the external environment record.

Check placement without starting a worker when scheduling is in question:

```bash
rlaunch <same-resource-options> --predict-only
```

Read the predicted placement result as well as the exit status. Set `--max-wait-duration=<duration>` when an interactive allocation needs a bounded wait.

After allocation, check the required runtime inside the worker: hostname, visible devices, framework/CUDA availability, and the paths or routes the command uses. A workspace probe or successful prediction does not establish worker runtime behavior. For GPU-cap accounting, `rlaunch` workers appear as `workspace.brainpp.cn/processes`; select those belonging to the current `KUBEBRAIN_WORKSPACE_NAME`.

For native GPU workloads, compare the allocated GPU architecture, driver, image CUDA runtime, project Python, and installed wheel support before treating capacity as usable. Preserve `CUDA_VISIBLE_DEVICES`; framework indices refer to the job-visible devices. Use the project's interpreter for dependency checks, not the workspace's default Python.

If the experiment renders images, check its actual renderer separately. CUDA computation can work while graphics libraries/device exposure are missing and rendering uses the CPU. Separate the Vulkan loader (`libvulkan.so.1`), vendor driver libraries, and ICD selection when diagnosing this case. Check `NVIDIA_DRIVER_CAPABILITIES` at container creation and the application's rendering probe; use the project's established environment setup instead of changing system libraries.

## Quotas and scheduling

Separate syntax errors, an invalid/workspace-only charged group, an invalid resource combination, quota exhaustion, placement failure, and application startup failure. Change the part implicated by the error.

Kubebrain resource-group quotas can be queried through the quota API. Use the target tenant and namespace from the external environment record and query only the required fields:

```bash
brainctl get --raw "/kapis/quota.brainpp.cn/v1alpha1/tenants/<tenant>/projects/<namespace>/quotagroups" \
  | python3 -c '
import json, sys
for item in json.load(sys.stdin)["data"]["data"]:
    group = item["quotagroup"]
    print(json.dumps({key: group.get(key) for key in
        ("name", "totalQuota", "usedQuota", "usableQuota", "quotaLabels")}))
'
```

Use `usableQuota` for reported headroom: reservations can make it differ from total minus used. Quota headroom and visible node inventory do not prove schedulable capacity. Use `brainctl get --raw /apis` to discover API groups.

Distinguish live utilization from resource requests already reserved by other workloads. Low CPU utilization does not release those reservations. A single replica needs its requested GPUs, CPU and memory on the same node; use the actual PodGroup conditions to identify which resource or placement constraint prevents scheduling, rather than treating an aggregate GPU count as sufficient.

## Image discovery and checks

Start with project submission configuration or images used by successful jobs in the intended namespace. Extract image names without printing job commands/environment variables:

```bash
brainctl get rjobs.rjob.brainpp.cn \
  -n <namespace> -o go-template \
  --template='{{range .items}}{{range $task := .spec.taskSpecs}}{{range $task.template.spec.containers}}{{.image}}{{"\n"}}{{end}}{{end}}{{end}}' \
  | sort -u
```

`spec.taskSpecs` is a map; an array-oriented JSONPath query can fail and dump whole job objects. Another user's project image is a candidate, not a default. An anonymous registry `401` does not imply job pull failure: the platform may inject image pull secrets.

An image check can establish current platform acceptance without allocating a worker:

```bash
rlaunch --image=<registry/repository:tag> --image-check=true \
  <resource-options> --predict-only -- bash -c 'true'
```

Only a started worker/job establishes runtime suitability for the required Python ABI, CUDA, native libraries, and project dependencies. Reuse that result while those inputs remain unchanged.

## Image publishing

When publishing is requested, determine the registry project, supported builder or workspace-snapshot mechanism, and push authentication. A Docker executable, image API permission, or visible user-created image alone does not establish a working build/push path.

Relevant discovery commands:

```bash
brainctl get imageprojects.registry.brainpp.cn -n <namespace> -o name
brainctl get images.registry.brainpp.cn -n <namespace> -o name
brainctl get repositories.registry.brainpp.cn -n <namespace> -o name
command -v docker podman buildah nerdctl skopeo crane regctl
docker info
```

Some deployments expose `imagevolumesnapshots.workspace.brainpp.cn`; inspect access before relying on it. Publish only within the user's authorization and exclude credentials and unrelated workspace contents from the build context.
