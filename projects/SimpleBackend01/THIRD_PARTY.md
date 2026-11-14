# Third-party software of SimpleBackend01 / SimpleBackend01의 서드파티

These libraries are used by the sample server only. They are downloaded by Gradle, not copied into this
repository, and none of them is part of vfunc.js layers 1–3 or of the npm package. Versions are the ones
Spring Boot manages (see `build.gradle`; Dependabot keeps them current).

이 라이브러리는 샘플 서버에서만 씁니다. Gradle이 내려받으며 저장소에 복사하지 않고, vfunc.js layer1~3과 npm 패키지에는 들어가지 않습니다. 버전은 Spring Boot가 관리하는 값입니다(`build.gradle`, Dependabot이 갱신).

| Library | Use | License |
|---|---|---|
| Spring Boot, Spring Framework, Spring Security | web server, security | Apache-2.0 |
| MyBatis, MyBatis-Spring-Boot-Starter | database access | Apache-2.0 |
| OWASP Java HTML Sanitizer | cleans the HTML of the posts | Apache-2.0 |
| Jackson | JSON | Apache-2.0 |
| HikariCP | connection pool | Apache-2.0 |
| Hibernate Validator | request validation | Apache-2.0 |
| H2 Database | embedded database (default profile) | MPL-2.0 or EPL-1.0 |
| JUnit 5 (tests only) | tests | EPL-2.0 |
| Logback, SLF4J | logging | EPL-1.0 / LGPL-2.1 (Logback), MIT (SLF4J) |

H2, JUnit and Logback are weak-copyleft: they are used as unmodified libraries, run beside our code, and are not mixed into it (decision D-052, `CLAUDE.md` rule 23). / H2, JUnit, Logback은 약한 카피레프트이며 수정 없이 라이브러리로만 쓰고 우리 코드와 섞지 않습니다.
