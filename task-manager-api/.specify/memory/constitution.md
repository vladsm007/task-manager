<!--
Sync Impact Report
- Version change: 0.0.0 -> 1.0.0
- Modified principles: none (initial constitution)
- Added sections:
  - I. Clean Code
  - II. Mandatory Testing and 80% Coverage
  - III. Green CI Before Merge
  - IV. Endpoint Input Validation
  - Engineering Constraints
  - Development Workflow
- Removed sections: none
- Follow-up TODOs: none
-->
# Task Manager API Constitution

## Core Principles

### I. Clean Code

The codebase MUST be maintainable, readable, and directly aligned with the project's established
architecture. Every change MUST use clear naming, small functions, explicit boundaries, and existing
project patterns. Duplication and unnecessary abstractions MUST be avoided. Lint and formatting checks
MUST pass without suppressions or bypasses introduced to hide violations.

### II. Mandatory Testing and 80% Coverage

Automated tests are mandatory for every behavior introduced or changed. Unit and integration tests
MUST cover success paths, validation failures, authorization failures, and relevant edge cases.
The complete test suite MUST maintain at least 80% line coverage. A change MUST NOT reduce overall
line coverage below this threshold.

### III. Green CI Before Merge

No pull request or merge MUST proceed with failing CI. The required checks MUST include lint,
formatting, the complete test suite with coverage enforcement, and a successful build. Branch
protection MUST require these checks, and contributors MUST rerun or repair the pipeline when a
failure is related to their change.

### IV. Endpoint Input Validation

All API endpoints MUST validate request input before invoking business logic or persistence.
Validation MUST cover required fields, data types, formats, lengths, allowed enum values, query
parameters, path parameters, and authentication credentials. Invalid input MUST produce a consistent,
safe JSON error response without leaking internal details or sensitive values.

## Engineering Constraints

Security and data integrity MUST take precedence over convenience. Passwords and secrets MUST be
stored securely and never returned by API responses. Authorization MUST be enforced on every protected
operation, and users MUST only access their own resources.

## Development Workflow

Implementation MUST follow specification, test, implementation, and verification stages. Pull requests
MUST include the relevant tests and document any intentional exception to a principle. Reviewers MUST
verify clean-code standards, validation coverage, test evidence, coverage thresholds, and CI status.
Deployments MUST use the validated code path that passed the required CI checks.

## Governance

This constitution supersedes local or conflicting engineering practices. Amendments MUST be proposed
through a documented change, approved by the project maintainer, and include a migration or compliance
plan when existing behavior is affected. Semantic versioning applies: MAJOR for incompatible
governance or principle removals/redefinitions, MINOR for new or materially expanded principles, and
PATCH for clarifications or wording refinements. Compliance is reviewed for every pull request and
before release.

**Version**: 1.0.0 | **Ratified**: 2026-12-09 | **Last Amended**: 2026-12-09
