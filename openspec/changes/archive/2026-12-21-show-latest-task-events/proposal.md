# Show latest task events

## Why
The system task detail page requests `/sys/tasks/{id}/events` without paging
parameters. The backend default is the oldest 20 events, so long tasks look
stalled: task 27666 showed events only up to 16:08 while 640 events existed and
the task was still running, and the progress bar was derived from the 20th
event.

## What Changes
- Load the newest page of events (newest first from the API, shown oldest to
  newest) when the detail page opens or refreshes.
- Derive initial progress from the newest loaded event.
- Add a "load older events" control that fetches the next older page by event
  id cursor and merges it into the existing timeline, showing how many older
  events remain.

## Compatibility
Frontend only. Uses the existing backend `limit`, `sort` and `query`
parameters of `/sys/tasks/{id}/events`; no backend or API contract change and no
backend consumer is affected. Live SSE event merging is unchanged.
