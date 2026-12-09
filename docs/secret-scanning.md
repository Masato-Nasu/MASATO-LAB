# Secret scanning and credential response

The Secret history scan workflow runs Gitleaks (pinned OCI digest, read-only repository mount, network disabled during scanning) on the full history available to the Git checkout. No scanner report, match, path or secret is published in Actions logs; only the result is printed. The workflow uses no deployment credentials and does not deploy or rewrite history.

A clean result is not proof of safety. The scan does not cover unreachable objects, other repositories, Cloudflare Secrets, KV/R2/D1 contents, or browser storage. Encoded, split, binary and unknown credential formats may be missed. A failed scanner run is not a clean result.

If candidates are detected, run the same scanner locally with redaction in a private environment and review each candidate. Revoke and rotate confirmed credentials at the provider immediately; review access and billing history, then remove the source references. Deleting a file or rewriting Git history does not revoke a credential. Never put real keys or private URLs into a public issue, commit or chat. Coordinate history rewriting separately; this workflow makes no destructive change.

The scan is an independent CI check, not a production-deploy prerequisite yet. Review the initial result and false positives before enforcing it as a required check. Use the same process for each separately maintained app repository.
