# Build with the repository root as the context.
ARG PLAYWRIGHT_VERSION=1.66.1

FROM maven:3.9-eclipse-temurin-21 AS api
WORKDIR /build
COPY golden-crust-api/pom.xml ./
COPY golden-crust-api/src/main ./src/main
RUN --mount=type=cache,target=/root/.m2 mvn -B -ntp -DskipTests package

FROM eclipse-temurin:21-jre-noble AS jre

FROM mcr.microsoft.com/playwright:v${PLAYWRIGHT_VERSION}-noble
ARG PLAYWRIGHT_VERSION
WORKDIR /workspace/golden-crust-e2e
COPY golden-crust-e2e/package.json golden-crust-e2e/package-lock.json ./
RUN npm ci && test "$(node -p "require('@playwright/test/package.json').version")" = "$PLAYWRIGHT_VERSION"

WORKDIR /workspace/golden-crust-ui
COPY golden-crust-ui/package.json golden-crust-ui/package-lock.json ./
RUN npm ci

COPY --from=jre /opt/java/openjdk /opt/java/openjdk
ENV JAVA_HOME=/opt/java/openjdk
ENV PATH="${JAVA_HOME}/bin:${PATH}"
COPY --from=api /build/target/*.jar /workspace/golden-crust-api/app.jar
COPY golden-crust-ui/ ./

WORKDIR /workspace/golden-crust-e2e
COPY golden-crust-e2e/ ./
ENV E2E_API_JAR=app.jar E2E_ARTIFACTS=docker-results
RUN java -version && npm run typecheck
ENTRYPOINT ["./node_modules/.bin/playwright", "test"]
