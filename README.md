# Emergency SOS System -- Project Documentation

## 1. Project overview

**Project name:** Emergency SOS System\
**Frontend:** Next.js / React / JavaScript / CSS\
**Backend:** Next.js API Routes\
**Database:** MySQL\
**Development environment:** Visual Studio Code\
**Runtime:** Node.js\
**Database name:** `emergency_sos`

This document is based on the PowerShell folder listing and MySQL schema
output supplied for the project. Descriptions of API responsibilities
are inferred from endpoint names; the source code must be inspected to
confirm exact HTTP methods, request fields, response formats, and
implementation details.

------------------------------------------------------------------------

## 2. Project folder structure

``` text
emergency-sos-system/
│
├── .next/                       # Next.js generated build/cache files
├── node_modules/                # Installed npm packages
│
├── app/                          # Main Next.js application
│   ├── api/                      # Backend API route handlers
│   │   ├── auth/
│   │   │   ├── login/route.js
│   │   │   ├── logout/route.js
│   │   │   ├── me/route.js
│   │   │   └── register/route.js
│   │   ├── contacts/
│   │   │   ├── route.js
│   │   │   └── [id]/route.js
│   │   ├── location/
│   │   │   ├── share/[token]/route.js
│   │   │   ├── start/route.js
│   │   │   ├── stop/route.js
│   │   │   └── update/route.js
│   │   ├── profile/route.js
│   │   ├── sos/
│   │   │   ├── route.js
│   │   │   ├── alert/route.js
│   │   │   └── history/route.js
│   │   └── test-db/route.js
│   │
│   ├── dashboard/page.js
│   ├── live-location/page.js
│   ├── login/page.js
│   ├── register/page.js
│   ├── track/[token]/page.js
│   ├── favicon.ico
│   ├── globals.css
│   ├── layout.tsx
│   └── page.js
│
├── components/                   # Reusable UI components
├── lib/                          # Shared utilities and application logic
├── public/                       # Public static assets
│
├── .env.local                    # Private environment configuration
├── .gitignore
├── AGENTS.md
├── eslint.config.mjs
├── next-env.d.ts
├── next.config.ts
├── package-lock.json
├── package.json
├── README.md
└── tsconfig.json
```

**Important:** The supplied folder listing did not show the contents of
`components/`, `lib/`, or `public/`. Their individual files are
therefore not listed here.

------------------------------------------------------------------------

## 3. Frontend files

  File                          Purpose
  ----------------------------- --------------------------------------
  `app/page.js`                 Main/home page
  `app/layout.tsx`              Root application layout
  `app/globals.css`             Global CSS styles
  `app/login/page.js`           Login interface
  `app/register/page.js`        Registration interface
  `app/dashboard/page.js`       User dashboard
  `app/live-location/page.js`   Live GPS location interface
  `app/track/[token]/page.js`   Public/shared location tracking page
  `app/favicon.ico`             Browser tab icon

### Dynamic route

`track/[token]/page.js` uses a dynamic route segment. The token in the
URL identifies a location-sharing session, subject to the access and
validation rules implemented by the application.

------------------------------------------------------------------------

## 4. Backend API route inventory

The following responsibilities are inferred from the endpoint names.
Confirm the exact behavior by inspecting each `route.js` file.

  -----------------------------------------------------------------------
  API endpoint                        Expected responsibility
  ----------------------------------- -----------------------------------
  `/api/auth/register`                Register a new user

  `/api/auth/login`                   Authenticate a user

  `/api/auth/logout`                  End the user session

  `/api/auth/me`                      Return the current authenticated
                                      user's details

  `/api/contacts`                     Create/list emergency contacts

  `/api/contacts/[id]`                Manage a particular contact

  `/api/location/start`               Start a location-sharing session

  `/api/location/update`              Update shared GPS coordinates

  `/api/location/stop`                Stop a location-sharing session

  `/api/location/share/[token]`       Retrieve a shared location using a
                                      token

  `/api/profile`                      Retrieve or update profile
                                      information

  `/api/sos`                          General SOS-related operations

  `/api/sos/alert`                    Process an emergency alert

  `/api/sos/history`                  Retrieve emergency/SOS history

  `/api/test-db`                      Test the database connection
  -----------------------------------------------------------------------

The folder listing does not reveal whether each endpoint uses `GET`,
`POST`, `PUT`, `PATCH`, or `DELETE`. Do not assume those methods without
inspecting the source.

------------------------------------------------------------------------

## 5. MySQL database overview

**Database:** `emergency_sos`\
**Tables:** 6\
**Storage engine shown:** InnoDB\
**Character set shown:** `utf8mb4`

The six tables are:

1.  `users`
2.  `emergency_contacts`
3.  `emergency_alerts`
4.  `location_history`
5.  `location_sessions`
6.  `sos_alerts`

### 5.1 Table: `users`

**Purpose:** Stores registered user account information.

  Column            Type           Null   Key   Default / Extra
  ----------------- -------------- ------ ----- -------------------
  `id`              INT            NO     PRI   AUTO_INCREMENT
  `name`            VARCHAR(100)   NO           
  `email`           VARCHAR(150)   NO     UNI   
  `password_hash`   VARCHAR(255)   NO           
  `phone`           VARCHAR(20)    YES          NULL
  `created_at`      TIMESTAMP      YES          CURRENT_TIMESTAMP

**Important constraints:** - `id` is the primary key. - `email` has a
unique index. - `password_hash` stores a password hash, not a plaintext
password.

**Expected application use:** Registration, login, authentication,
dashboard identity, and profile information.

### 5.2 Table: `emergency_contacts`

**Purpose:** Stores emergency contacts associated with a user.

  Column           Type           Null   Key   Default / Extra
  ---------------- -------------- ------ ----- -----------------
  `id`             INT            NO     PRI   AUTO_INCREMENT
  `user_id`        INT            NO     MUL   
  `contact_name`   VARCHAR(100)   NO           
  `phone`          VARCHAR(20)    NO           
  `relationship`   VARCHAR(50)    YES          NULL
  `email`          VARCHAR(255)   YES          NULL

**Foreign key:** `user_id` references `users.id`.

**Expected application use:** Add, display, update, and delete emergency
contacts; use contact details for emergency notifications if
notification functionality is implemented.

**Observed sample data:** The supplied query output showed two records
for `user_id = 1`. One record had a `NULL` email; the other had an email
value. These are sample database records, not required default values.

### 5.3 Table: `emergency_alerts`

**Purpose:** Stores emergency incident information.

  Column             Type            Null   Key   Default / Extra
  ------------------ --------------- ------ ----- -------------------
  `id`               INT             NO     PRI   AUTO_INCREMENT
  `user_id`          INT             NO     MUL   
  `latitude`         DECIMAL(10,7)   YES          NULL
  `longitude`        DECIMAL(10,7)   YES          NULL
  `emergency_type`   VARCHAR(100)    YES          NULL
  `priority`         VARCHAR(30)     YES          NULL
  `description`      TEXT            YES          NULL
  `status`           VARCHAR(30)     YES          `ACTIVE`
  `created_at`       TIMESTAMP       YES          CURRENT_TIMESTAMP

**Foreign key:** `user_id` references `users.id`.

**Expected application use:** Record the emergency category, priority,
description, coordinates, status, and creation time.

### 5.4 Table: `location_history`

**Purpose:** Stores historical GPS coordinates associated with an
emergency alert.

  Column          Type            Null   Key   Default / Extra
  --------------- --------------- ------ ----- -------------------
  `id`            INT             NO     PRI   AUTO_INCREMENT
  `alert_id`      INT             NO     MUL   
  `latitude`      DECIMAL(10,7)   YES          NULL
  `longitude`     DECIMAL(10,7)   YES          NULL
  `recorded_at`   TIMESTAMP       YES          CURRENT_TIMESTAMP

**Foreign key:** `alert_id` references `emergency_alerts.id`.

**Expected application use:** Preserve location updates associated with
an emergency alert over time.

### 5.5 Table: `location_sessions`

**Purpose:** Stores temporary live-location sharing sessions.

  ---------------------------------------------------------------------------------
  Column          Type            Null           Key            Default / Extra
  --------------- --------------- -------------- -------------- -------------------
  `id`            INT             NO             PRI            AUTO_INCREMENT

  `user_id`       INT             NO             MUL            

  `share_token`   CHAR(64)        NO             UNI            

  `latitude`      DECIMAL(10,7)   NO                            

  `longitude`     DECIMAL(10,7)   NO                            

  `status`        VARCHAR(20)     YES                           `ACTIVE`

  `created_at`    TIMESTAMP       YES                           CURRENT_TIMESTAMP

  `updated_at`    TIMESTAMP       YES                           CURRENT_TIMESTAMP
                                                                ON UPDATE
                                                                CURRENT_TIMESTAMP

  `expires_at`    DATETIME        NO                            
  ---------------------------------------------------------------------------------

**Foreign key:** `user_id` references `users.id` with
`ON DELETE CASCADE`.

**Important constraints:** - `share_token` has a unique index. -
`latitude`, `longitude`, and `expires_at` are required. - The
`updated_at` field updates automatically when the row is updated.

**Expected application use:** Start, update, retrieve, and stop
temporary location sharing. The application should validate tokens and
enforce session expiry and access controls.

### 5.6 Table: `sos_alerts`

**Purpose:** Stores SOS trigger records.

  Column         Type            Null   Key   Default / Extra
  -------------- --------------- ------ ----- -------------------
  `id`           INT             NO     PRI   AUTO_INCREMENT
  `user_id`      INT             NO     MUL   
  `latitude`     DECIMAL(10,7)   NO           
  `longitude`    DECIMAL(10,7)   NO           
  `status`       VARCHAR(30)     YES          `ACTIVE`
  `created_at`   TIMESTAMP       YES          CURRENT_TIMESTAMP

**Foreign key:** `user_id` references `users.id` with
`ON DELETE CASCADE`.

**Expected application use:** Record SOS activations with the user's
coordinates and alert status.

------------------------------------------------------------------------

## 6. Database relationship documentation

The supplied MySQL foreign-key output shows five declared relationships:

  ----------------------------------------------------------------------------------------
  Parent table         Parent column  Child table            Child column   Relationship
  -------------------- -------------- ---------------------- -------------- --------------
  `users`              `id`           `emergency_contacts`   `user_id`      One-to-many

  `users`              `id`           `emergency_alerts`     `user_id`      One-to-many

  `users`              `id`           `location_sessions`    `user_id`      One-to-many

  `users`              `id`           `sos_alerts`           `user_id`      One-to-many

  `emergency_alerts`   `id`           `location_history`     `alert_id`     One-to-many
  ----------------------------------------------------------------------------------------

### Relationship diagram

``` text
                         USERS
                       (id: PK)
                           |
          +----------------+----------------+
          |                |                |
          v                v                v
 emergency_contacts  emergency_alerts  location_sessions
    (user_id: FK)       (user_id: FK)      (user_id: FK)
                           |
                           v
                    location_history
                     (alert_id: FK)

                           USERS
                             |
                             v
                         sos_alerts
                        (user_id: FK)
```

**Database observation:** `sos_alerts` does not have a declared foreign
key to `emergency_alerts`. Both tables independently reference `users`.
Do not assume that an SOS record and an emergency alert record are
automatically linked.

------------------------------------------------------------------------

## 7. Environment variables and configuration

The actual contents of `.env.local` were not supplied in the
database/folder output. Therefore, the exact variable names and values
cannot be confirmed here.

Inspect the variable names safely in PowerShell from the project root:

``` powershell
Get-Content .env.local |
Where-Object { $_ -match '^\s*[A-Za-z_][A-Za-z0-9_]*\s*=' } |
ForEach-Object { ($_ -split '=', 2)[0].Trim() }
```

Document the variables found under the appropriate categories:

  -----------------------------------------------------------------------
  Category                            Purpose
  ----------------------------------- -----------------------------------
  MySQL host                          Database server address

  MySQL port                          Database server port

  MySQL user                          Database username

  MySQL password                      Database password

  MySQL database                      Database name (`emergency_sos`)

  Email configuration                 Email service credentials/settings,
                                      if used

  SMS configuration                   SMS provider credentials/settings,
                                      if used

  Application URL                     Base URL of the Next.js application

  Session secret                      Secret used by the
                                      authentication/session
                                      implementation
  -----------------------------------------------------------------------

**Security:** Never commit `.env.local` or share actual passwords, API
keys, email credentials, SMS credentials, or session secrets. Keep
`.env.local` excluded from version control.

------------------------------------------------------------------------

## 8. Root configuration files

  -----------------------------------------------------------------------
  File                                Purpose
  ----------------------------------- -----------------------------------
  `package.json`                      Project metadata, scripts, and
                                      declared npm dependencies

  `package-lock.json`                 Locked dependency versions

  `next.config.ts`                    Next.js configuration

  `tsconfig.json`                     TypeScript compiler configuration

  `eslint.config.mjs`                 ESLint code-quality configuration

  `next-env.d.ts`                     Next.js TypeScript declarations

  `.env.local`                        Local private environment variables

  `.gitignore`                        Files and folders excluded from Git

  `AGENTS.md`                         Project-specific agent/development
                                      instructions

  `README.md`                         Project overview and setup
                                      documentation
  -----------------------------------------------------------------------

### Other directories

-   `.next/`: Generated Next.js build and development cache. It is
    normally regenerated and should not be manually edited.
-   `node_modules/`: Installed npm packages. It is generated from
    package configuration and should not be manually edited.
-   `components/`: Reusable frontend components. Individual filenames
    were not included in the supplied listing.
-   `lib/`: Shared application logic, utilities, or database helpers.
    Individual filenames were not included in the supplied listing.
-   `public/`: Static assets served by the application. Individual
    filenames were not included in the supplied listing.

------------------------------------------------------------------------

## 9. Application module mapping

This table maps the visible frontend routes and API route names to the
database tables they are expected to use. It is a functional mapping
based on names, not confirmation of the actual SQL queries in the source
files.

  --------------------------------------------------------------------------------------------------
  Module            Frontend                  Backend API                     Expected database
                                                                              tables
  ----------------- ------------------------- ------------------------------- ----------------------
  Registration      `register/page.js`        `/api/auth/register`            `users`

  Login             `login/page.js`           `/api/auth/login`               `users`

  Dashboard         `dashboard/page.js`       `/api/auth/me`, `/api/profile`  `users`

  Emergency         Dashboard                 `/api/contacts`                 `emergency_contacts`
  contacts                                                                    

  SOS alert         Dashboard                 `/api/sos/alert`, `/api/sos`    `sos_alerts`,
                                                                              `emergency_alerts`

  Live GPS          `live-location/page.js`   `/api/location/start`,          `location_sessions`
                                              `/update`, `/stop`              

  Shared tracking   `track/[token]/page.js`   `/api/location/share/[token]`   `location_sessions`

  Location history  Dashboard or SOS history  `/api/sos/history`              `emergency_alerts`,
                    interface                                                 `location_history`

  Profile           Dashboard                 `/api/profile`                  `users`
  --------------------------------------------------------------------------------------------------

------------------------------------------------------------------------

## 10. Run the project

Open PowerShell and run:

``` powershell
cd C:\Users\ELCOT\Desktop\emergency-sos-system
npm install
npm run dev
```

Open the application in a browser:

``` text
http://localhost:3000
```

To test the database, use the project's `/api/test-db` route if it is
implemented and configured.

------------------------------------------------------------------------

## 11. Useful MySQL commands

Select the database:

``` sql
USE emergency_sos;
```

List all tables:

``` sql
SHOW TABLES;
```

Describe each table:

``` sql
DESC users;
DESC emergency_contacts;
DESC emergency_alerts;
DESC location_history;
DESC location_sessions;
DESC sos_alerts;
```

Retrieve all table column definitions:

``` sql
SELECT
    TABLE_NAME,
    COLUMN_NAME,
    COLUMN_TYPE,
    IS_NULLABLE,
    COLUMN_KEY,
    COLUMN_DEFAULT,
    EXTRA
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = 'emergency_sos'
ORDER BY TABLE_NAME, ORDINAL_POSITION;
```

List declared foreign keys:

``` sql
SELECT
    TABLE_NAME,
    COLUMN_NAME,
    CONSTRAINT_NAME,
    REFERENCED_TABLE_NAME,
    REFERENCED_COLUMN_NAME
FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = 'emergency_sos'
  AND REFERENCED_TABLE_NAME IS NOT NULL;
```

------------------------------------------------------------------------

## 12. Further information needed to complete source-level documentation

The supplied folder tree and MySQL output are sufficient to document the
visible structure and database schema. The following information is
still needed to document every implementation detail accurately:

1.  Contents of `components/` and its subfolders.
2.  Contents of `lib/` and its subfolders.
3.  Contents of `public/`.
4.  `package.json` to list exact dependencies and scripts.
5.  Environment variable names from `.env.local` (names only, not
    values).
6.  Source code of each API `route.js` to document HTTP methods, input
    validation, SQL operations, and response JSON.
7.  Source code of each page and component to document UI behavior and
    frontend state.

Do not share secret values when providing configuration information.

------------------------------------------------------------------------

## 13. Documentation status

### Documented from supplied output

-   [x] Project root folder structure
-   [x] Visible `app/` folder structure
-   [x] Frontend page filenames
-   [x] Backend API route filenames
-   [x] Six MySQL table schemas
-   [x] Primary keys and unique indexes shown
-   [x] Five declared foreign-key relationships
-   [x] Expected frontend/backend/database module mapping
-   [x] Application startup commands

### Still to inspect

-   [ ] Individual files inside `components/`
-   [ ] Individual files inside `lib/`
-   [ ] Individual files inside `public/`
-   [ ] Exact npm dependencies and scripts
-   [ ] Exact environment variable names
-   [ ] API request and response formats
-   [ ] Actual SQL queries and application logic

------------------------------------------------------------------------

**Documentation note:** This document distinguishes information directly
visible in the supplied folder and MySQL output from expected
functionality inferred from filenames. Inspecting the actual source code
is necessary before treating inferred behavior as confirmed
implementation.
