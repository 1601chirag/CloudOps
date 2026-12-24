# CloudOps

CloudOps helps small engineering teams track their infrastructure services,
incidents and deployments in one place.

During an outage, a team needs two answers quickly: what is affected, and what
changed? CloudOps connects the two. Its server checks your services on a schedule.
When one stops responding, it opens an incident and marks the service Down. When
the service answers again, the incident is resolved. Each account has its own
private workspace.

![CloudOps dashboard](docs/screenshots/dashboard.jpg)

## Quick start

The only thing you need to install is [Node.js](https://nodejs.org) 22.12 or
newer. These commands are the same in the macOS Terminal, Windows PowerShell and
Command Prompt.

```bash
git clone https://github.com/1601chirag/CloudOps.git
cd CloudOps
npm run setup
npm run demo
```

Without Git, select **Code > Download ZIP** at the top of this page, unzip it, open a
terminal in the unzipped folder and run the last two commands.

Open **http://localhost:5173** and sign in:

| Email | Password |
| --- | --- |
| `demo@cloudops.example` | `cloudops-demo` |

`npm run setup` installs the packages and creates the environment file.
`npm run demo` starts a temporary MongoDB with sample data, the API and the web
app. The first run downloads MongoDB, so it can take a few minutes. Press
`Ctrl+C` to stop. All data, including accounts you create, is reset each time.

### Try the monitoring

The demo account already watches CloudOps itself. To see an outage being caught:

1. Create your own account. It starts empty, because accounts do not share data.
2. Add a service with the web address `http://localhost:9999`, checked every 30 seconds.
   Nothing runs there, so the checks fail.
3. Open the service and wait, or select **Check now** twice. After the second failure
   an incident opens and the service turns Down.
4. Edit the service, change the address to `http://localhost:5001/api/health`, and
   select **Check now**. The incident is resolved and the service recovers.

## Features

- **Accounts:** registration, sign-in and a private workspace for each account
- **Live monitoring:** scheduled checks from the server, response times, 24-hour uptime, and incidents that open and resolve by themselves
- **Dashboard:** live totals, incident and deployment charts, service health and recent activity
- **Services:** create, edit, delete, search, filter and change status
- **Incidents:** report against a service, set severity, investigate, resolve and reopen
- **Deployments:** record a release, mark its result, and report an incident from a failed one
- **Activity log:** who did what, and when

### Business rules

- Two failed checks in a row open one Critical incident. The next successful check resolves it.
- An outage that you resolve by hand is not reported again until the service has recovered.
- An account can only see and change its own records. Anything else returns 404.
- A service's health is the worse of the status a person set and the impact of its active incidents.

  | Active incident severity | Service becomes |
  | --- | --- |
  | Critical | Down |
  | High or Medium | Degraded |
  | Low | Unchanged |

- A service cannot be marked healthy while an active incident says otherwise.
- A service with an active incident or a running deployment cannot be deleted.
- Only one deployment can run per service and environment, and a finished one is final.

## Screenshots

The dashboard is shown at the top of this page.

### Sign in

![Sign-in page with a button that shows the password](docs/screenshots/sign-in.jpg)

### Services

![List of services with status, environment, region and last check](docs/screenshots/services.jpg)

### Live monitoring

The gap in the chart is a real outage, caused on purpose. The incident opened and
closed by itself.

![Response times and recent checks of a monitored service](docs/screenshots/service-details.jpg)

### Incidents

![List of incidents with severity and status](docs/screenshots/incidents.jpg)

![Dialog for reporting an incident](docs/screenshots/report-incident.jpg)

### Deployments

![Deployment history](docs/screenshots/deployments.jpg)

### Activity log

![Activity log showing the changes made by the monitor during the outage](docs/screenshots/activity.jpg)

### On a phone

<img src="docs/screenshots/mobile.jpg" alt="The dashboard on a phone" width="300">

### Backend

Part of the output from running the Postman collection against the API, including
requests that must be refused:

![API requests with their status codes and response times](docs/screenshots/api-requests.jpg)

Records in MongoDB, including the incident that the monitor opened:

![Document counts and one incident stored in MongoDB](docs/screenshots/database.jpg)

The privacy, monitoring and resolution time tests, with the total for all tests:

![Test results, 95 passed](docs/screenshots/tests.jpg)

## Technologies

| Part | Tools |
| --- | --- |
| Frontend | React 19, Vite, Tailwind CSS, React Router, Axios, Recharts, Lucide |
| Backend | Node.js, Express 5, Mongoose, Zod, JSON Web Tokens, bcrypt |
| Database | MongoDB |
| Testing | Vitest, Supertest, mongodb-memory-server, Postman |

## Run it with your own MongoDB

Use this to keep your data between runs. You need MongoDB on port 27017, either
the [Community Edition](https://www.mongodb.com/docs/manual/installation/) or
any other server. After `npm run setup`:

```bash
npm run seed
npm start
```

`npm run seed` adds the demo account with sample data and is optional. Any other
account starts empty.

To use MongoDB Atlas or another address, change `MONGODB_URI` in `server/.env`.

| Variable | Purpose | Default |
| --- | --- | --- |
| `MONGODB_URI` | Database address | `mongodb://127.0.0.1:27017/cloudops` |
| `JWT_SECRET` | Signs sessions; at least 32 characters | Generated during setup |
| `JWT_EXPIRES_IN` | Session length | `1d` |
| `PORT` | API port; the web app expects 5001 | `5001` |
| `CLIENT_ORIGIN` | Web address allowed to call the API | `http://localhost:5173` |
| `ALLOW_PRIVATE_MONITORS` | Allow monitoring of local and private addresses | `true`, or `false` when `NODE_ENV` is `production` |

### If something goes wrong

| Problem | Solution |
| --- | --- |
| `CloudOps needs Node.js 22.12 or newer` | Install the current version from [nodejs.org](https://nodejs.org), then open a new terminal |
| `Port 5001 is already in use` (or 5173) | Close the program using that port, then try again |
| PowerShell says running scripts is disabled | Use Command Prompt, or type `npm.cmd` instead of `npm` |
| The temporary MongoDB does not start on Windows | Install the [Visual C++ Redistributable](https://learn.microsoft.com/cpp/windows/latest-supported-vc-redist) |
| `Could not connect to MongoDB` | Start MongoDB and check `MONGODB_URI`, or use `npm run demo` |
| npm warns about skipped install scripts | Ignore it; the project does not need them |

## Architecture

```mermaid
flowchart LR
  Browser[React app] -->|JSON and JWT| Routes
  subgraph API [Express API]
    Routes --> Middleware[Auth and validation] --> Controllers --> Services[Business rules] --> Models[Mongoose models]
  end
  Models --> MongoDB[(MongoDB)]
  Monitor[Monitor, every 5 seconds] -->|due checks| Sites[Your services]
  Monitor -->|results and incidents| Services
```

The monitor runs inside the API process. It finds services that are due, claims
each one so that no check runs twice at once, requests its address, stores the
result and applies the same incident rules as the rest of the app. The web app
asks for fresh data every 5 seconds while its tab is visible.

```text
client/src/
  pages/         one file per screen
  layouts/       frames for public and private pages
  components/    reusable interface parts
  context/       session and notifications
  hooks/         data loading, forms and URL filters
  services/      every API call
server/
  routes/        URLs and the middleware each one needs
  middleware/    authentication, validation, error handling
  validators/    what a valid request looks like
  controllers/   HTTP in, HTTP out
  services/      business rules
  models/        database schemas and indexes
  utils/         shared helpers, including the web address check
  scripts/       sample data and demo mode
  tests/
```

### Data model

```mermaid
erDiagram
  USER ||--o{ SERVICE : owns
  USER ||--o{ INCIDENT : owns
  USER ||--o{ DEPLOYMENT : owns
  USER ||--o{ ACTIVITY : owns
  SERVICE ||--o{ INCIDENT : has
  SERVICE ||--o{ DEPLOYMENT : has
  SERVICE ||--o{ HEALTH_CHECK : has
```

MongoDB deletes health checks by itself after seven days.

### API

Everything under `/api` needs an `Authorization: Bearer <token>` header, except
health, registration and login.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Server and database state |
| POST | `/auth/register`, `/auth/login` | Create an account, sign in |
| GET | `/auth/me` | Current user |
| GET, POST | `/services`, `/incidents`, `/deployments` | List, create |
| GET, PATCH, DELETE | `/services/:id`, `/incidents/:id` | Read, update, delete |
| GET, POST | `/services/:id/checks` | Check history, check now |
| GET, PATCH | `/deployments/:id` | Read, set the result |
| GET | `/dashboard` | Totals, chart data and recent activity |
| GET | `/activities` | Activity history |

Import the [Postman collection](docs/CloudOps.postman_collection.json) to try them.

### Main decisions

| Decision | Reason |
| --- | --- |
| Health is calculated on the server | Every screen shows the same status, and the rules cannot be bypassed |
| A unique index limits running deployments | Two requests at the same moment cannot both succeed |
| Every query includes the owner | One account cannot reach the records of another, even with a known ID |
| In production, the monitor refuses private addresses | Users cannot make the server reach its internal network |
| Dashboard figures come from MongoDB aggregation | They always match the stored records |
| Filters are stored in the URL | A filtered view survives a refresh and can be shared |

## Testing

```bash
npm test
```

95 automated tests call the real Express API against a temporary MongoDB. They
cover authentication, privacy between accounts, services, monitoring, incidents,
deployments, dashboard figures, validation, invalid IDs, simultaneous requests
and database outages.

The main workflows were also checked by hand in the browser, on desktop and at
phone width. Bugs found and fixed along the way:

| Bug | Fix |
| --- | --- |
| After signing in, users reached the dashboard instead of the page they asked for | The sign-in and registration links now carry the destination |
| The phone menu stayed open when the current page was tapped | It closes on any tap |
| Row actions were out of view on medium screens | The actions column stays pinned |
| After switching accounts, the previous person's page opened with "Service not found" | A different account now starts at the dashboard |
| On phones, list pages scrolled sideways | The hidden column heading now stays inside the table |
| In production, the monitor refused every public address | One blocked range was too wide; tests now cover public addresses |
| Equal values hid one line in the incident chart | Bars are shown side by side |

### Known limitations

- Workspaces are personal. There are no shared teams or roles.
- Monitoring runs only while the API is running, and checks web addresses only.
- There is no limit on how many services one account can monitor.
- There is no email verification or password reset.
- The session token is kept in `localStorage`, and signing out cannot cancel it on the server before it expires.
- If two people edit the same record, the last save wins.
- The frontend has no automated tests.

## AI development experience

### Code0

| Task | How Code0 helped | What I verified | Outcome |
| --- | --- | --- | --- |
| Understanding the monitoring flow | Listed the files and functions that run from a failed health check to the new service status | Compared the steps with `monitoringService.js`, then monitored an address that was not running. One failure changed nothing; the second opened a Critical incident and set the service to Down | The explanation was correct. No code was changed |
| Average resolution time in the dashboard API | Wrote the MongoDB query in `dashboardService.js`. Asked again in a new chat, it reviewed the change, ran the existing tests and pointed out that none of them covered the new value | The demo account returned 51,840,000 ms (14h 24m), the average expected from its 11 resolved incidents. A new account returned `null`. All 92 existing tests passed | `GET /api/dashboard` returns `incidents.averageResolutionMs` for the signed-in account |
| Tests for the average resolution time | Its Test Writer agent drafted three tests: the correct average, nothing resolved, and incidents of another account | Removed the `owner` filter on purpose. The test for another account failed, with 6 hours instead of 2. After restoring the filter, all tests passed | 95 tests, up from 92. Code0 also pointed out that no test would notice if the `Resolved` filter were removed. Results are not affected, because only resolved incidents have a resolution date |
| Average resolution time on the dashboard | Added the duration formatter and an optional summary area in the chart panel, checked the formatter with sample values and said that it had not looked at the page in a browser | The demo account shows 14h 24m, the same as the API value. A new account shows "None yet", then "Under 1 minute" after an incident was reported and resolved straight away. The production build succeeds | The Incident trend panel shows the average time to resolve |

**Activity 1: understanding the monitoring flow**

![The question asked in Code0 and the start of its answer](docs/screenshots/code0-1-prompt.png)

![Code0 listing the functions from a failed check to the new service status](docs/screenshots/code0-1-answer.png)

**Activity 2: average resolution time in the API**

![Code0 reviewing the change it had made in an earlier chat](docs/screenshots/code0-2-review.png)

<img src="docs/screenshots/code0-2-response.png" alt="The API response with the new averageResolutionMs value" width="600">

**Activity 3: tests for the average**

![Code0 summarising the three tests and the gap it noticed](docs/screenshots/code0-3-tests.png)

<img src="docs/screenshots/code0-3-failure.png" alt="The test failing after the owner filter was removed on purpose" width="700">

**Activity 4: the average on the dashboard**

![Code0 adding the duration formatter and the summary area](docs/screenshots/code0-4-change.png)

The result is in the dashboard screenshot at the top of this page.

Code0 used Claude Code as its chat provider.

### Other tools

Claude Code was used to plan, write and test much of the application.
