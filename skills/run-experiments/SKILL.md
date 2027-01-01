---
name: run-experiments
description: Run, monitor, recover, and verify training, evaluation, benchmarks, and other experiments. Use for execution and result collection, not planning alone.
---

# Run Experiments

- Confirm the objective, constraints, configuration, inputs, command, outputs, and success condition. Discuss scientifically meaningful changes before applying them: changing settings can change what the experiment tests.
- Launch persistently when needed and check early health. Record the command, code and working-tree state, configuration, job/PID, GPU mapping, logs, and outputs so a resumed session can continue the same experiment.
- Freshly inspect GPU utilization, memory, and processes before each launch or retry. Use the specified devices, otherwise the least occupied suitable ones; wait for resources when necessary.
- Follow long-running experiments through to verified completion, conclusive failure, or a requested stop using the active harness's durable tracking or background-execution mechanism (for example, a durable Goal in Codex, or a background task / wakeup schedule in Antigravity). Do not stop tracking or yield without an active wait/wakeup while queueing, running, or recovering; preserve progress, log position, artifacts, and the next inspection time across interruptions.
- Predict the next useful inspection from the current phase, remaining work, measured throughput, and requested cadence. Stable hours-long work warrants hour-scale waits. If timing is unknown and status unchanged, progressively lengthen waits: uncertainty does not imply imminent progress. Re-estimate after inspections; shorten for approaching results or anomalies.
- Cover each chosen interval with one harness-native asynchronous wait or timer (such as a single framework wait, background command timeout notification, or one-shot schedule). Returning control to the model consumes inference tokens even without a status query, so never fragment a long wait into short wakeups, and never emulate waiting with shell sleep loops, manual polling, or repeated model turns. If the required wait is unsupported, report the limitation.
- Diagnose failures before retrying and preserve evidence and partial outputs. Stop a running experiment only on user request or an explicit safety/resource constraint.
- Verify terminal status and usable artifacts and metrics; process exit alone does not establish a successful experiment. Report the configuration, timing, results, paths, and unresolved issues.
