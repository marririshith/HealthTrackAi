# Local authentication

Use the project virtual environment and ODBC Driver 18 for SQL Server.
The default connection uses Windows Authentication on `localhost\SQLEXPRESS`
with database `healthcare`. Set `HEALTHTRACK_ODBC` to override the connection.
The default trusts the local server certificate for development.

From the repository root, run the following in the activated environment.

```powershell
python -m pip install -r backend/requirements.txt
python -m backend.database
python -m unittest backend.test_auth backend.test_backend
python -m flask --app backend.app run
```

The database command creates missing tables. Integration tests create and
remove randomly named accounts. Restart any existing Flask instance to load
new routes. Use relative URLs through the existing Vite proxy.

| Method and path | JSON body | Success |
| --- | --- | --- |
| POST /api/auth/signup | `email`, `password` | 201, account created |
| POST /api/auth/login | `email`, `password` | 200, sets session cookie |
| GET /api/auth/me | None | 200, signed-in user |
| POST /api/auth/profile | `email`, `profile` | 200, updated user |
| POST /api/auth/logout | `{}` | 200, invalidates session |

Send POST requests as `application/json`. Signup requires 8–128 printable
characters with at least 8 after trimming surrounding whitespace. Passwords
are stored as scrypt hashes. Email addresses are normalized to lowercase.
Signup and login are separate. User responses have the shape
`{"user":{"email":"person@example.com"}}`. Errors use `{"error":"..."}`.

Duplicate signup returns 409. Login returns 404 for unregistered emails,
which reveals whether an account exists. Incorrect passwords and missing or expired
sessions return 401. Five consecutive incorrect passwords trigger a 15-minute
account cooldown (429). Sessions expire after eight hours. Cookies use HttpOnly,
SameSite Strict and Secure on HTTPS. Use HTTPS and a verified SQL certificate
outside local development.

Login and session responses include the account's profile in `user.profile`.
Send a profile with name, age, gender, height (cm), weight (kg) and optional
activity, or null to delete the profile. The session determines the owner.
The email must match the session to prevent writes from stale tabs.
Prediction endpoints remain public.
Email verification and password recovery are outside this phase.
