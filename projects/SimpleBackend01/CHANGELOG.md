# Changelog — SimpleBackend01

This sample has its own version (not published to npm). It runs against the `dist/` files of the repository.

## [Unreleased]

## [0.8.0] - 2026-11-29

The first version. Uses vfunc 1.3.0 and vfunc-class 0.8.0.

### Added
- the back end of SimpleFrontend01 (Java 17, Spring Boot, MyBatis, an embedded H2 database in MySQL mode or MySQL). All 67 calls; an HttpOnly, SameSite=Strict cookie session; every call declared with its access level in one table (a path that is not in it is 404, a call that is not allowed is 401 or 403 before any controller runs); a CSRF guard for the cookie session; sign-in with locks, bcrypt and the same answer for a wrong id and a wrong password; one-time codes stored as keyed hashes; HTML of posts cleaned on the server with an allow list; the application refuses to start without a secret, with a demo account outside the demo profile, or with the demo profile on a public address. The 49 browser tests of SimpleFrontend01 run against the mock server and against this server. The Java build and test tools are allowed in this folder only (`CLAUDE.md` rule 15); H2 and JUnit are weak-copyleft libraries used beside the code, not in it (rule 23).
