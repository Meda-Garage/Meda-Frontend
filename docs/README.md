# Meda Garage documentation

This folder holds the product and technical documents for Meda Garage.
Read them in order. Each document depends on the ones before it.

| #   | File                                                                 | What it covers                                                            |
| --- | -------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| 1   | [01-problem-solution-statement.md](01-problem-solution-statement.md) | Problem, users, solution, scope, success criteria                         |
| 2   | [02-srs-requirements.md](02-srs-requirements.md)                     | Functional (FR) and non-functional (NFR) requirements, edge cases (SC)    |
| 3   | [03-use-cases.md](03-use-cases.md)                                   | Use cases UC-01 to UC-17 (Phase 1 only)                                   |
| 4   | [04-database.md](04-database.md)                                     | Entities, constraints, state machines, indexes, retention                 |
| 5   | [05-api-spec.md](05-api-spec.md)                                     | REST endpoints, errors, rate limits                                       |
| 6   | [06-frontend-ui.md](06-frontend-ui.md)                               | Web app: roles, routes, screens, tokens, numbers, folders, functions, tests |
| 7   | [07-folder-structure.md](07-folder-structure.md)                     | Backend repository and file layout                                        |
| 8   | [08-function-spec.md](08-function-spec.md)                           | Function-level rules for high-risk code                                   |
| 9   | [09-test-plan.md](09-test-plan.md)                                   | Test strategy, test cases, coverage                                       |
| 10  | [10-cross-check-report.md](10-cross-check-report.md)                 | Review of all documents: mismatches, security, gaps, decisions still open |

## Rules for changing these documents

- IDs (`FR-###`, `NFR-##`, `SC-##`, `UC-##`, `F-##`, `T-…`, `D-##`, `DB-##`) are never renumbered. To drop one, strike it through and write why.
- A change to one document must update every other document it affects in the same pull request. Use the traceability rule in doc 2, section 10 and the cross-document check in doc 10.
- Open decisions use `D-##` numbers. The full list of open decisions is in doc 10, section 10.9.
- File names use the pattern `NN-short-name.md` (two-digit number, lowercase, dashes, no spaces).
