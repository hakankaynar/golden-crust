# Golden Crust API

Spring Boot 4.2, Java 21 and Maven. Run commands from `golden-crust-api` unless indicated otherwise.

## Manage members

Spring Security reads the UTF-8 file `users.properties` from the working directory once at startup. Its in-memory user store handles authentication. The file is ignored by Git and stays outside the JAR. The API requires the file to start.

On a fresh checkout, create it in PowerShell if it is missing.

```powershell
if (!(Test-Path users.properties)) { Copy-Item users.properties.example users.properties }
```

To register a member or change a password, run the following command in an interactive terminal.

```powershell
mvn -q compile exec:java
```

Enter the password at the hidden prompt (up to 72 UTF-8 bytes). Copy the complete BCrypt hash into `users.properties` after the username and equals sign. For example, replace the placeholder below with the full output, including the leading dollar sign.

```properties
alex=<hash>
```

Use one unique username per line. Usernames are case-insensitive. Remove a line to revoke access. **Restart the API after edits** to reload the accounts and invalidate current sessions. Restarting also clears H2.

Keep the original demo passwords for local testing only. They appeared in the earlier HTML and should be replaced before sharing the application.

## Run locally

In the backend terminal, run

```powershell
mvn spring-boot:run
```

In another terminal, from the repository root, run

```powershell
cd golden-crust-ui
npm ci
npm run dev
```

Open the URL printed by Vite. The development proxy forwards `/api` to the backend on `127.0.0.1:8080`. Serve both paths under one origin if you deploy the built UI.

## Authentication

| Request | Behavior |
| --- | --- |
| `GET /api/session` | Returns the authenticated username as JSON or 401. Also initializes the CSRF cookie for the login form. |
| `POST /api/login` | Accepts form-encoded `username` and `password`. Returns 204 with a session cookie on success or 401 for invalid credentials. |
| `POST /api/logout` | Invalidates the session and returns 204 for a signed-in member. |

The browser manages the HttpOnly session cookie. For POST requests, send the current `XSRF-TOKEN` cookie value in the `X-XSRF-TOKEN` header. Missing or invalid tokens return 403. Check the session after login to obtain a fresh token. Spring Security requires authentication by default for all application endpoints.

Spring Data JPA and in-memory H2 are ready for the next phase. Under Vite, places and rankings currently live only in the page and disappear on reload or logout. The planned API will let every member rank places and restrict place changes and deletion to the creator.

## Verify

Run `mvn verify` to run the tests and package the executable JAR. Tests use temporary credentials and do not require a local member file.
