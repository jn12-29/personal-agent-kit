# Network and proxies

Diagnose the actual endpoint inside the workspace, worker, or job where it fails. GPU/CPU allocation alone does not determine Internet access.

## Inspect and test

The bundled `scripts/inspect-env.sh` reports proxy variables with URL credentials masked. Check lowercase and uppercase variants; different tools read different names.

For a failing request:

```bash
type -a curl
curl --version
getent hosts <target-host>
curl -I -L --max-time 20 <target-URL>
```

A linker/symbol error before the request is a client/library problem. Compare installed clients and their linked libraries before changing networking. For route diagnosis, add `-v` to a request against the same target; avoid sharing authentication headers in diagnostic output.

## Configure the appropriate route

Use the proxy endpoint or setup command from the external environment record. Clear existing HTTP(S) proxy variables first only if they conflict with that setup, and preserve the site's internal `no_proxy` entries.

For an internal endpoint incorrectly routed through the proxy, append a task-local bypass when direct routing is appropriate:

```bash
task_no_proxy="${no_proxy:-${NO_PROXY:-}}"
export no_proxy="${task_no_proxy:+$task_no_proxy,}<host-or-domain>"
export NO_PROXY="$no_proxy"
```

Re-test the failing endpoint in the same context; a successful workspace request does not establish worker/job connectivity.

If dependency downloads are blocked inside a job, use an existing compatible offline environment or prepare it once in an accessible context. Deliver it through an authorized mount or artifact service; see [storage.md](storage.md#reuse-environment-archives) for reuse and rebuild conditions.
