# Workflow contract

A workflow defines an ordered list of applicable stages. A stage run has its own state and timestamps. Each entry in the ordered workflow depends on the preceding applicable entry. A stage with an unfinished predecessor cannot start. Reopening work invalidates downstream stages that have been acted on. P0 records human-managed progress and status. Future approval decisions must bind to a specific artifact version. Future orchestration must queue only approved actions and validated inputs.
