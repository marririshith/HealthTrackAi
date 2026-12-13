# HealthTrack AI

HealthTrack AI is a web application where users can create a health profile, view their body mass index (BMI), and explore how two machine learning models rank conditions based on selected symptoms.

**For educational use only.** The models cover 25 symptoms and 13 conditions. The three results are model scores within that limited set. They cannot confirm a diagnosis or measure a person's individual risk.

## How the application works

1. **Create an account and sign in.** Flask stores a password hash in SQL Server. After login, the browser receives a session cookie that expires after eight hours.
2. **Set up a profile.** Enter a name, age, gender, weight in kilograms and height in centimetres. Activity level is optional. Users can edit or delete their saved profile.
3. **View the dashboard.** React calculates BMI from height and weight and displays a body illustration. The app only shows adult BMI categories for users aged 20 or older.
4. **Select at least two different symptoms** and choose Logistic Regression or Random Forest. Click **Predict** to see the three highest-ranked conditions. Switch models and click **Predict** again to compare the same symptoms.

The prediction request contains only the symptom names and model choice. Age, BMI and other profile fields do not influence the ranking. Symptom guidance comes from predefined messages in the frontend. SQL Server stores accounts, sessions and profiles. The app does not save a prediction history.

## Run locally on Windows

These instructions use PowerShell. The **project root** is the folder containing this README and the `frontend`, `backend` and `ml` folders. Open that folder in VS Code and select **Terminal → New Terminal**.

### 1. Check the prerequisites

| Software | Purpose |
| --- | --- |
| Python 3.12 with pip and the Python launcher | Flask, model loading and training |
| Node.js with npm (the build was checked with Node 20.17) | React development server and build |
| SQL Server Express or another SQL Server instance | Account, session and profile storage |
| Microsoft ODBC Driver 18 for SQL Server | Connects Python to SQL Server |
| SQL Server Management Studio (SSMS) or another SQL client | Creates the database |

Check the installed tools in PowerShell.

```powershell
py -3.12 --version
node --version
npm.cmd --version
Get-OdbcDriver -Name "ODBC Driver 18 for SQL Server"
Get-Service -Name 'MSSQL$SQLEXPRESS'
```

The last command checks the default local Express instance. If you use a different instance, use its name in step 2. Make sure the SQL Server service is running. SSMS is a client and requires a running database engine.

### 2. Create the SQL Server database

Open SSMS, connect to `localhost\SQLEXPRESS` using **Windows Authentication**, and open **New Query**. Run this SQL once using an account with permission to create databases.

```sql
USE master;
GO
IF DB_ID(N'healthcare') IS NULL
    CREATE DATABASE [healthcare];
GO
```

The default connection in [backend/database.py](backend/database.py) uses this instance and database with your Windows account. If these settings match, continue to step 3.

**For a different server or database**, set `HEALTHTRACK_ODBC` in the PowerShell window you will use for Flask. For example, this connects to the default SQL Server instance on the local machine.

```powershell
$env:HEALTHTRACK_ODBC = 'DRIVER={ODBC Driver 18 for SQL Server};SERVER=localhost;DATABASE=healthcare;Trusted_Connection=yes;Encrypt=yes;TrustServerCertificate=yes'
```

Replace the server and database names as needed. Set this variable again in each new backend terminal. The certificate trust setting is intended for local development. Keep credentials out of source control.

### 3. Install dependencies and initialize the tables

Run these commands from the project root. Skip the first command if you already have a working Python 3.12 environment named `.venv`.

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
.\.venv\Scripts\python.exe -m backend.database
npm.cmd --prefix frontend ci
```

The commands use the virtual environment's Python directly, so activation is optional. The database command runs [schema.sql](backend/schema.sql) and creates any missing tables named `HealthTrackUsers`, `HealthTrackSessions` and `HealthTrackProfiles`. Your account needs permission to create tables on first setup and read and write application data afterward.

Look for **HealthTrack authentication tables ready.** Both trained models are included in the repository. You can start the app without retraining.

### 4. Start the application

Keep **two PowerShell terminals** open, both starting in the project root. After the first setup, repeat this step whenever you want to run the app. Make sure SQL Server is running and reapply any custom connection setting in terminal 1.

**Terminal 1 — Flask backend**

```powershell
.\.venv\Scripts\python.exe -m flask --app backend.app run
```

Open [the health endpoint](http://127.0.0.1:5000/api/health). A successful startup returns `{"model_loaded":true,"status":"ok"}`. This checks model loading. Signing in checks database access.

**Terminal 2 — React frontend**

```powershell
npm.cmd --prefix frontend run dev
```

Open [http://localhost:5173](http://localhost:5173) or the **Local** address printed by Vite. Use this address for the application. Vite forwards requests beginning with `/api` to Flask at `127.0.0.1:5000`.

Press **Ctrl+C** in each terminal to stop the servers.

### 5. Try a complete walkthrough

1. Click **Sign up** and use a demo email address and a password of 8–128 printable characters. Sign in separately after registration.
2. Create a sample profile, save it and continue to the dashboard.
3. Expand **Select symptoms for prediction**. Choose **Cough** and **Headache**, select **Logistic Regression**, then click **Predict**.
4. Check that three ranked results appear. Their percentages may total less than 100% because the other ten conditions are omitted.
5. Choose **Random Forest** and click **Predict** again. Changing a symptom or model clears the previous results.
6. Sign out and sign back in to check that the profile was saved.

## Code walkthrough

| File | Responsibility |
| --- | --- |
| [main.jsx](frontend/src/main.jsx) and [App.jsx](frontend/src/App.jsx) | Start React, check the session and coordinate login, profile setup and dashboard screens |
| [HealthDashboard.jsx](frontend/src/components/HealthDashboard.jsx) and [bmi.js](frontend/src/utils/bmi.js) | Display profile details and calculate BMI |
| [SymptomSelector.jsx](frontend/src/components/SymptomSelector.jsx) and [api.js](frontend/src/services/api.js) | Validate selections, send the prediction request and check the response |
| [app.py](backend/app.py) | Register Flask routes and load the predictor at startup |
| [auth.py](backend/auth.py) and [profiles.py](backend/profiles.py) | Handle authentication, sessions and profile validation and storage |
| [predictor.py](backend/predictor.py) | Encode symptoms in training order and rank the selected model's scores |
| [PredictionResults.jsx](frontend/src/components/PredictionResults.jsx) | Show the three highest scores as percentages and bars |

## Test the API directly

With Flask running, open a third PowerShell terminal. The prediction endpoint is public and can be tested without signing in.

```powershell
$body = @{
    symptoms = @('cough', 'headache')
    model = 'logistic_regression'
} | ConvertTo-Json

$result = Invoke-RestMethod -Method Post -Uri 'http://127.0.0.1:5000/api/predict' -ContentType 'application/json' -Body $body
$result.predictions | Format-Table condition, confidence
```

Use `random_forest` for the second model. [GET /api/symptoms](http://127.0.0.1:5000/api/symptoms) lists accepted names. The server rejects unknown names, repeated selections that leave fewer than two distinct symptoms, and combinations for which the chosen model learned no useful signal.

See [authentication API details](backend/AUTH.md) and the [Postman collection](backend/HealthTrack.postman_collection.json) for more examples.

## Model training (optional)

[train_model.py](ml/train_model.py) selects 25 symptom columns and 13 condition labels, checks the data and removes duplicate patterns. It tunes Logistic Regression and adjusts its scores using held-out predictions. [train_forest.py](ml/train_forest.py) trains a Random Forest with 200 trees. Both scripts evaluate predictions by leaving out one distinct training pattern at a time.

The training scripts read `ml/dataset/Training.csv`. The Logistic Regression script also checks for overlap with `Testing.csv` and reports a separate replay on that file. These checks do not establish clinical accuracy.

To regenerate the models, stop Flask and run both commands from the project root. **These commands overwrite the saved model files.**

```powershell
.\.venv\Scripts\python.exe -m ml.train_model
.\.venv\Scripts\python.exe -m ml.train_forest
```

The outputs are `backend/model.pkl`, `backend/random_forest.pkl` and `backend/symptoms.json`. If you change the symptom list, also update `frontend/src/symptoms.json` and the guidance messages. Restart Flask to load the new files.

## Tests and frontend build

Run the following from the project root after installing dependencies.

```powershell
# Prediction API and model checks
.\.venv\Scripts\python.exe -m unittest backend.test_backend

# Authentication integration tests use SQL Server and create temporary accounts
.\.venv\Scripts\python.exe -m unittest backend.test_auth

# Browser tests require Google Chrome and a free port 5187
npm.cmd --prefix frontend test

# Create the frontend build in frontend/dist
npm.cmd --prefix frontend run build
```

Use a development database for authentication tests. The Playwright tests start their own Vite server and simulate account API responses. The frontend build still requires a backend to serve API requests.

## Troubleshooting

| Problem | What to check |
| --- | --- |
| Database initialization fails | Check the SQL Server service, instance name, ODBC Driver 18 and Windows account permissions. Confirm that `healthcare` exists on the same instance. |
| The health endpoint works but login fails | Run the database initialization command using the same connection settings as Flask. Check the Flask terminal for database errors. |
| The browser shows a connection error | Keep both servers running. Confirm Flask is listening on port 5000 and open the URL printed by Vite. |
| Flask reports a missing package or model mismatch | Use the project's virtual environment, install the pinned requirements and check that both model files and the backend symptom list are present. |
| Login is temporarily blocked | Five consecutive incorrect passwords trigger a 15-minute cooldown. |
| The prediction is rejected | Choose a model and at least two different supported symptoms. Read the validation message shown below the selector. |
