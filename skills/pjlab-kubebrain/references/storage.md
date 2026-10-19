# Storage and mounts

## Check the relevant path

A path name does not establish sharing or persistence. Inspect the filesystem in each execution context that must use it:

```bash
findmnt -T <path> -o TARGET,FSTYPE,OPTIONS
df -hT <path>
```

Use `du -xh --max-depth=1 <path>` when capacity usage needs diagnosis. Before downloading a large model/dataset, check project-configured locations and existing shared copies.

When workspace-to-worker sharing is unknown, compare the same project path in both contexts. If mount information is insufficient, check an existing file or use a temporary task-local marker and remove it afterward. Reuse the result while the mount setup remains unchanged. Persistence of `$HOME`, `/tmp`, or container paths depends on their backing storage and lifecycle.

## Launch mounts

Reuse mount sources from the current project/site configuration. The installed CLIs document supported schemes, for example:

```bash
--mount=<storage-scheme>://<source>:<target>
```

For an image-mode `rlaunch` worker, workspace paths can be mapped explicitly; check support in the installed client:

```bash
rlaunch --image=<image> --volume /data:/data <resource-options> -- <command>
```

An explicit image does not imply that workspace code, tools, or virtual environments are available. `rjob --folder` uploads a directory; it does not establish identical workspace and container absolute paths. Resolve the runtime working directory and output mounts accordingly.

## Reuse environment archives

Before preparing dependencies, look for an existing environment or archive record in the project and external context records. Record the local archive path, uploaded artifact ID and namespace, restore prefixes, base image, and installed Python/native package versions when preparing an archive.

Reuse the uploaded artifact ID across task submissions; do not compress or upload the environment again. If the remote artifact is no longer available, upload the existing local archive. Rebuild only when dependency or native-wheel changes, installation-prefix changes, or an incompatible runtime invalidate the archived environment. Training source, configuration, seed, budget, and output-directory changes alone do not require rebuilding it. Do not tie dependency archives to job names or project commits.

Keep code delivery separate: exclude environments and their archives from `--folder`, and pass the existing artifact ID to the job's restore step. Restore virtual environments at their recorded absolute prefixes. A fresh container may still need to download and extract the archive; this does not require recompressing it in the workspace. Reuse an already-restored environment when a verified persistent mount or prepared image supplies it.
