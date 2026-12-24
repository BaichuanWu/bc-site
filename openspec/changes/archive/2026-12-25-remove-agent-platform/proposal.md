# Remove the Agent platform pages

## Why
The Agent, LLM, Conversation, Workflow and Research pages are no longer used
(user decision, 2026-12-25).

## What Changes
- Remove the pages under `/dashboard/agent`, `/agent-execution`,
  `/conversation`, `/workflow`, `/workflow-instances` and `/research`, their
  navigation entries, tab titles, components, hooks, helpers and test.
- The task detail page no longer renders the workflow node panel; the generic
  event timeline still shows every event.
- Remove what only those pages used: the create/edit/delete half of `useCrud`,
  the Markdown editor, command, tabs, delete-dialog and remote-select
  components, and four packages.

## Compatibility
Matches the bc-core change `remove-agent-platform`, which removes the routes
these pages called. WQB and system task pages are unchanged.
