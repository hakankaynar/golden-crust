# Golden Crust end-to-end tests

Playwright Test exercises the welcome page in Chromium, Firefox, and WebKit. Each test gets a fresh browser context. The tests submit the real login form and check the Spring Security session using the same cookies as the page.

Choose either execution mode. Run the commands below from `golden-crust-e2e`.

| Mode | Run all browsers | HTML report |
| --- | --- | --- |
| Docker | `docker compose run --rm --build e2e` | `docker-results/playwright-report/index.html` |
| Developer machine | `npm test` | `playwright-report/index.html` |

## 1. Docker

Use Docker with Linux containers, BuildKit and Docker Compose v2 or newer. On Windows, start Docker Desktop in Linux container mode. The host needs no Java, Maven, Node.js or Playwright installation.

```powershell
docker compose run --rm --build e2e
```

With npm available, `npm run test:docker` runs the same command. To run a single browser, append the Playwright option after the service name.

```powershell
docker compose run --rm --build e2e --project=firefox
```

The build downloads dependencies and packages Spring Boot. One image contains the JAR, Java 21, Vite, Playwright and all three browsers. At runtime the servers communicate over the container's loopback interface. Compose disables external networking and publishes no ports. The command returns the test exit code and removes the container.

Compose mounts `docker-results/` from the host. Open the HTML report there or run `npm run report:docker` if the local dependencies are installed. Failed runs also save traces and screenshots under `docker-results/test-results/`.

When upgrading Playwright, keep `PLAYWRIGHT_VERSION` in the Dockerfile equal to the locked `@playwright/test` version. The build checks this match.

## 2. Developer machine

Install Java 21, Maven, and Node.js with npm. Make sure `java`, `mvn`, and `npm` are on your PATH. For the first run, install dependencies in both npm projects.

```powershell
npm ci --prefix ../golden-crust-ui
npm ci
npm run install:browsers
npm test
```

The first run needs network access for Maven dependencies and the browser downloads. Rerun `npm run install:browsers` when updating Playwright.

### Local servers

Playwright starts and stops both applications. Leave ports 15173 and 18080 free. Regular development servers can keep using their usual ports.

| Process | Test URL | Configuration |
| --- | --- | --- |
| Vite | http://127.0.0.1:15173 | Forwards `/api` to the test backend via `GOLDEN_CRUST_API_URL`. |
| Spring Boot | http://127.0.0.1:18080 | Uses the disposable account in `fixtures/members.properties`. |

The test server loads only the fixture. No local `users.properties` is required. Keep the fixture and the matching test password out of real member accounts.

### Run and debug locally

Run these commands from `golden-crust-e2e`.

| Command | Purpose |
| --- | --- |
| `npm test` | Run all four authentication scenarios in all three browsers. |
| `npm test -- --project=firefox` | Run a single browser project. |
| `npm run test:headed -- --project=chromium` | Watch Chromium run the tests. |
| `npm run typecheck` | Check the Playwright configuration and tests with TypeScript. |
| `npm run report` | Open the last HTML report, including screenshots and traces for failures. |

The suite checks anonymous access, rejection and retry after an incorrect password, login across a reload, and logout across a reload. Only third-party font requests are blocked. All authentication requests go through Vite to Spring Boot.
