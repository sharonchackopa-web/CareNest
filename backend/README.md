# Backend testing

Run the backend checks from this directory:

```powershell
npm test
node --check server.js
```

`npm test` uses Node's built-in test runner, so no additional test framework is needed. The tests call the real appointment controller and authentication middleware with small mock request and response objects. They cover malformed appointment IDs, invalid dates, missing bearer tokens, and role restrictions. These checks do not need MongoDB, SMTP, or a running API server.

The tests are focused unit checks. They do not cover successful database writes, email delivery, Google sign-in, or full frontend-to-backend flows. Those require a test database and configured external services; keep test credentials separate from production credentials. Add tests for those behaviors as the integration environment becomes available.
