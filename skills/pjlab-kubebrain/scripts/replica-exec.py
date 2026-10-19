#!/usr/bin/env python3
"""Run a diagnostic command through the KubeBrain replica exec API."""

import argparse
import json
import sys
import time

from brainpp.rjob.client import RJobClient
from kubernetes.stream import ws_client


def forward_output(session):
    sys.stdout.write(session.read_stdout())
    sys.stdout.flush()
    sys.stderr.write(session.read_stderr())
    sys.stderr.flush()
    status = session.read_channel(ws_client.ERROR_CHANNEL)
    # Separate channel reads leave the SDK's duplicate merged buffer intact.
    # Clear only that buffer; read_all() would also discard unread channels.
    session._all.seek(0)
    session._all.truncate(0)
    return status


def remote_exit_code(status_data):
    if not status_data:
        print("Replica stream closed without a remote exit status.", file=sys.stderr)
        return 1
    status = json.loads(status_data)
    if status["status"] == "Success":
        return 0
    for cause in status.get("details", {}).get("causes", []):
        if cause["reason"] == "ExitCode":
            return int(cause["message"])
    print(status.get("message", "Remote exec failed."), file=sys.stderr)
    return 1


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--namespace")
    parser.add_argument("--container", required=True)
    parser.add_argument(
        "--timeout",
        type=float,
        default=30,
        help="Maximum stream duration in seconds, even while output continues",
    )
    parser.add_argument("replica")
    parser.add_argument("command", nargs=argparse.REMAINDER)
    args = parser.parse_args()
    if not args.command:
        parser.error("A remote command is required")
    client = RJobClient(namespace=args.namespace)
    configuration = client.api.api_client.configuration
    url = (
        configuration.host.rstrip("/")
        + f"/apis/rjob.brainpp.cn/v1alpha1/namespaces/{client.namespace}"
        + f"/replicas/{args.replica}/exec"
    )
    query = [("command", part) for part in args.command]
    query += [
        ("container", args.container),
        ("stdin", "false"),
        ("stdout", "true"),
        ("stderr", "true"),
        ("tty", "false"),
    ]
    session = ws_client.websocket_call(
        configuration,
        "GET",
        url,
        headers={"authorization": configuration.get_basic_auth_token()},
        query_params=query,
        _preload_content=False,
        _request_timeout=args.timeout,
    )
    deadline = time.monotonic() + args.timeout
    status_data = ""
    try:
        while session.is_open():
            remaining = deadline - time.monotonic()
            if remaining <= 0:
                print(
                    "Replica stream duration exceeded; the remote command may still be running.",
                    file=sys.stderr,
                )
                return 124
            session.update(timeout=min(1, remaining))
            status_data += forward_output(session)
        status_data += forward_output(session)
    finally:
        session.close()
    return remote_exit_code(status_data)


if __name__ == "__main__":
    sys.exit(main())
