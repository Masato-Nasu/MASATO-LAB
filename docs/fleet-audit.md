# Public repository fleet audit

The inventory is an explicit snapshot of the 87 public repositories owned by Masato-Nasu, as of 2026-12-10. Twelve parallel groups keep clones separate. Weekly runs on main and manual dispatch scan fetched Git refs with the same pinned Gitleaks image as the main repository, then inspect npm lockfiles with npm audit (no installation or lifecycle scripts). Other lockfile types, packages without npm lockfiles, unfetched refs, binary or novel secret formats, and private/cloud data are not covered. npm advisory counts can overlap across lockfiles. An empty result is not a security guarantee.

The job logs contain only repository names and result counts, never match text, secret values, source or secret finding paths. A candidate is not proof of a live secret. Review privately and revoke confirmed credentials before cleanup. Audit errors are not clean results. High/critical advisories fail the group; investigate compatibility before updating. No source repository is modified by the scanner. The inventory must be updated when repositories are added or removed. Public standard GitHub runners are intended; avoid private paid runners or other paid services.

This is an independent audit, not a production deployment gate. No dependency updates or credential rotations are performed automatically.

The diagnostic summary additionally includes Gitleaks rule IDs and counts, and structured npm package names, advisory IDs, severity and proposed fix versions. No raw reports are retained or uploaded. A fix suggestion must be reviewed and tested; it is not an automatic upgrade.
