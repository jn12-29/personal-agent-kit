#!/usr/bin/env bash
set -o pipefail

section() {
  printf '\n===== %s =====\n' "$1"
}

run() {
  printf '\n$ %s\n' "$*"
  "$@" 2>&1 || true
}

show_env() {
  local name
  for name in "$@"; do
    if [[ -v $name ]]; then
      printf '%s=%s\n' "$name" "${!name}"
    fi
  done
}

section "identity and cluster"
run hostname
run pwd
run id
show_env KUBEBRAIN_CLUSTER_ENTRY KUBEBRAIN_NAMESPACE KUBEBRAIN_WORKSPACE_NAME \
  KUBEBRAIN_PROCESS_NAME KUBEBRAIN_RESOURCE_TYPE KUBEBRAIN_QUOTA_GROUP

section "compute"
run nproc
run free -h
show_env CUDA_VISIBLE_DEVICES NVIDIA_VISIBLE_DEVICES NVIDIA_DRIVER_CAPABILITIES
run nvidia-smi

section "proxies"
show_env http_proxy https_proxy all_proxy no_proxy HTTP_PROXY HTTPS_PROXY ALL_PROXY NO_PROXY \
  | sed -E 's#([[:alpha:]][[:alnum:]+.-]*://)[^/]*@#\1***@#g'

section "storage"
# Omit backing sources and mount options from the reusable report.
run findmnt -o TARGET,FSTYPE
run df -h --output=target,fstype,size,used,avail,pcent

section "tools"
for cmd in rlaunch rjob brainctl git python python3 uv conda nvcc docker; do
  if command -v "$cmd" >/dev/null 2>&1; then
    printf '%-10s %s\n' "$cmd" "$(command -v "$cmd")"
  else
    printf '%-10s %s\n' "$cmd" '<not found>'
  fi
done

section "versions"
run python3 --version
run git --version
