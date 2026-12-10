---
'@yamblog/next': major
'@yamblog/react': major
---

Depend on `@yamblog/core` 3, which requires `zod` 4 as a peer dependency. The APIs of these packages are unchanged; the major bump is because installing them now needs zod 4 (and `@yamblog/core` 3) in your app. Upgrade `zod`, `@yamblog/core` and this package together.
