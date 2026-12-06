# Features

Each folder owns one business domain. A feature may contain:

```
feature/
  components/   UI specific to this domain
  actions.ts    Server Actions ("use server") — validate input with Zod
  queries.ts    Server-side data reads (import "server-only")
  schema.ts     Zod schemas shared by client forms and server actions
  types.ts
  index.ts      Public surface — import from "@/features/<name>"
```

Rules:
- Features may import from `components/`, `lib/`, `config/`, `hooks/`, `types/`.
- Features should not import each other's internals — only their `index.ts`.
- Anything reading cookies / the session must render inside `<Suspense>`
  (Cache Components).

Domains: branding, projects, products, services, inquiries, quotations,
contracts, clients. Empty folders are placeholders for later stages.
