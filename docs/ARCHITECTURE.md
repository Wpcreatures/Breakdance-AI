# Architecture Notes

The product keeps the valuable conversion logic server-side.

Pipeline:

```txt
Compact DSL
-> parser
-> normalized DSL tree
-> Breakdance JSON generator
-> validator
-> preview/export payload
```

The browser never imports `@breakdance-ai/private-engine`.
