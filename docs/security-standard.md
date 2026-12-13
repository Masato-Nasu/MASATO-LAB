# MASATO LAB SECURITY STANDARD v1.0

Scope: new applications and material changes to existing applications. Existing releases are not declared compliant merely by this document.

## Required before release
- Do not commit provider credentials, signing keys, private content, local environment files or production database exports. Scan reachable Git history and review findings privately; rotate confirmed exposed credentials.
- BYOK: memory by default; optional session storage only with explicit user choice. Never persist keys in localStorage, caches, exports or logs. Existing persistent keys must migrate safely without deleting user content.
- Restrict external requests to known HTTPS destinations. Reject unexpected redirects and origins where appropriate. Keep API authorization and server-side limits distinct; CORS alone is not authentication.
- Validate content type, structure, length, and authorization before processing untrusted input. Use streamed request size bounds; use parameterized SQL and atomic operations for state transitions.
- Render untrusted text as text, not executable HTML. Validate link schemes. Use per-app Content Security Policy (CSP); avoid inline JavaScript and eval. Test actual app requirements before enforcing policies.
- PWA caches may contain only necessary public assets, never secrets, private responses or user messages. Change version on behavior changes; remove only caches owned by the application.
- Pin deployment source revisions and dependencies. Run lockfile audit, build and regression tests in credential-free jobs. Critical/high findings block new deployment unless a documented exception is justified. Report incomplete scans and lower severities separately.
- Production changes preserve existing account, domain and database bindings. No schema migration, key rotation, deletion, new paid service or new database without an explicit rollout plan. Backups and rollback are required for stateful migrations.
- Use least-privilege credentials, isolated deployment jobs and read-only public checks. Do not treat automated tests as proof of complete security.

## Current implementation
Existing weekly public-repository audit covers the explicit inventory and npm lockfiles; pnpm/yarn/other dependencies and cloud configuration require separate review. The OMIKUJI pilot uses an enforced same-origin script policy and permits inline styles plus local data/blob images needed for the original ritual. Cross-origin embedding is blocked. The offline shell retains the policy and does not cache authorization-bearing requests. No telemetry endpoint is added.

## Release checklist
1. Confirm target, existing behavior and data retention.
2. Review threats and necessary privileges.
3. Implement and run regression checks, dependency audit and build.
4. Verify on staging or equivalent isolated environment.
5. Deploy the reviewed exact revision and check production assets and relevant read-only endpoints.
6. Record remaining risks and manual device tests. Never claim tests that were not run.

ELEVATOR uses a same-origin script/image/worker policy with dynamic styles permitted for the photographed control panel. Its versioned offline shell requires the matching live policy before installation and retains it in the offline response. Existing journey state is untouched. Mobile interaction, audio and offline navigation require manual device verification.

SANA TIME externalizes the existing inline script and stylesheet without changing the clock geometry, timing, links, or speech logic. The app uses a same-origin script and stylesheet policy and disables app network connections and forms. The browser's speech synthesis provider is browser-managed; this CSP does not establish offline speech availability. Manual voice and autoplay checks remain necessary.

The shared OpenAI transport explicitly rejects redirects and omits ambient credentials, referrers and HTTP cache use for model discovery and generation. The public supplementary model catalog never receives API keys or prompts. Network failures are not automatically retried as paid generation requests. These protections apply to consumers of the updated shared modules, not independently deployed copies.

Cloudflare server transports use manual redirect mode on legacy compatibility dates, refusing 3xx responses without returning provider redirect headers or bodies. Browser transports keep redirect:error. The production-staged GRAMMAR STUDIO Worker is tested in a local Cloudflare runtime without provider credentials before Pages deployment.

PHI CODE uses a same-origin resource policy, local-only camera permission and an additional document-level connect-src 'none' policy. Its service worker may fetch same-origin public app assets, checks the shell policy before caching, and leaves existing sessions uninterrupted while the new worker waits to activate. These restrictions do not isolate PHI CODE from every other application sharing its origin, nor prevent all possible outbound navigation; device camera, clipboard and offline tests remain necessary.

SANA ENCYCLOPAEDIA limits executable and image resources to the same origin, denies device permissions, and validates sequential page numbers, unique entry IDs and reference arrays before rendering. Its local catalog request rejects redirects and omits ambient credentials. The existing artwork and page turning, links and print layout are preserved; browser and mobile checks remain necessary. The policy is not a cross-app origin isolation boundary.

Automatic AI succession excludes candidates with mismatched model IDs, malformed capability records, missing or ambiguous unit prices, and extra price dimensions not covered by the profile ceiling. A known over-ceiling quote still requires explicit consent. Supplementary metadata is not an authoritative provider billing guarantee; endpoint compatibility, actual pricing, and per-account spending limits require separate verification. Existing approved models and provider credentials are unchanged.

The shared OpenAI text-generation transport defaults to a 4096-token output limit when no application limit is supplied, including successor models. Explicit positive integer output limits and legacy Chat Completions limits are preserved. This is a per-request output bound, not an account spending limit; input tokens, repeated generation, and provider prices still affect actual charges.

Shared browser AI requests using requestAI or fetchWithModelConsent reject an identical in-flight request for the same authorization, operation scope and serialized body. Only a temporary SHA-256 digest is retained in memory; it is released when fetch resolves or fails. This is a same-tab concurrency guard, not persistent idempotency, cross-device deduplication, a protection for separate Worker requests, or a guarantee against charges after a connection failure. Different inputs and subsequent intentional requests remain available. Streamed or non-string request bodies are not covered.
