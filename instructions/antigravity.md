## Antigravity Execution Constraints

- Split large `write_file`, `edit_file`, and inline shell commands into small incremental operations, keeping each tool call under ~100 lines of generated content.
- Avoid batching multiple large edits in a single response.
- Continue working automatically until the entire task is complete.
