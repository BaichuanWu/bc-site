# Design

`src/lib/wqb-alpha-meta.ts` holds pure helpers over the published metadata and
`src/lib/wqb-platform.ts` those over the platform settings. Only display text
and colours stay in the dashboard, keyed by published names.

Submission stays hidden for cancelled Alphas, as before: the published values
say they are not submitted, not that they may be submitted.

While metadata is missing, state-dependent actions are not offered.
