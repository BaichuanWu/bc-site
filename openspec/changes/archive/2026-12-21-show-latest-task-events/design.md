# Design

## Paging
A pure helper module `src/lib/task-event-pages.ts` builds the events URL:
`limit=200&sort=-id`, plus `query={"id":{"lt":<oldestEventId>}}` for older
pages. Cursor paging by event id stays stable while new events arrive through
SSE; offset paging would shift. API items arrive newest first and are reversed
into chronological order before entering the task store. The response `total`
is the number of events matching the cursor, so `total - items.length` is the
remaining older count.

## Page state
The detail page keeps `olderRemaining` and a loading flag. "Load older events"
fetches the page before the oldest loaded event id and merges it through the
existing `setInitialState` path, which de-duplicates and sorts events. Refresh
resets to the newest page. Workflow run views receive the same merged events.

## Size
200 events per page keeps the initial payload bounded for long tasks (the PC
refresh emits about 1.5k events) while covering most short tasks in one page.

## Animation
Timeline entry animation delay is capped at 10 steps so the newest entries of
a 200-event page are not delayed by several seconds.
