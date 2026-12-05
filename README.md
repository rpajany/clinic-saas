# Clinic Management SaaS

Multi-tenant, multi-branch clinic management platform.
**Current version: V9 - Prescriptions and printing**

Stack: Next.js (App Router) - JavaScript/JSX - MongoDB + Mongoose - JWT with `jose` - `.env` configuration.

## Quick start (local development)

1. Install Node.js 18.18 or newer and MongoDB (or use Docker below, or a free MongoDB Atlas cluster).
2. Install packages: `npm install`
3. Create your settings file: `cp .env.example .env`
   Set `MONGODB_URI`, a long random `JWT_SECRET`, and the `SUPER_ADMIN_*` values.
4. Check your settings (optional): `npm run check:env`
5. Create the platform owner (Super Admin): `npm run seed:super-admin`
6. Start the app: `npm run dev` and open http://localhost:3000
7. Register a clinic at `/register`, or sign in as the Super Admin at `/login`.
8. Test the system: http://localhost:3000/api/health

## Accounts and roles

| Role | Belongs to | What they can do |
|---|---|---|
| Super admin | The platform (no clinic) | Manages clinics, plans, subscriptions and license keys |
| Clinic admin | One clinic | Everything inside their clinic |
| Branch manager | One clinic | Day-to-day work for their branches |
| Doctor | One clinic | Patients, consultations, prescriptions |
| Receptionist | One clinic | Patients, appointments, basic billing |
| Accountant | One clinic | Billing, expenses, reports |

The full list is in `src/lib/auth/permissions.js`. Use `can(user.role, "patients:create")` to check access.
A person who registers a clinic becomes its Clinic admin and adds everyone else from the **Staff** page (V6).

## Super Admin and subscriptions (V3)

Sign in as the Super Admin (created with `npm run seed:super-admin`). The menu shows:
- **Clinics** - every registered clinic. Open one to suspend/activate it, assign or extend its plan, cancel the subscription, issue license keys and see its users.
- **Plans** - create and edit plans. The four standard plans are created automatically with prices at 0, so set your real prices first.

How it works:
- Every new clinic gets a free trial (14 days by default, editable on the Trial plan).
- A clinic's current subscription is its newest one. "Expired" is worked out from the end date, so no scheduled job is needed.
- When a subscription is expired or cancelled, clinic users can sign in but see a red banner and every API call returns 402 until it is renewed.
- Plan limits (branches, users) are enforced with `assertWithinLimit(user, "branches", count)` from `src/lib/subscription/limits.js`. V4 and V6 will call it.
- License keys expire with the subscription and carry the plan limits. Activating a key on a local install is built in V14.

## Clinic profile, branches and settings (V4)

Clinic admins manage their clinic from the menu:
- **Clinic profile** - name, contact details, registration/tax numbers and address.
- **Branches** - add, edit, make main, and switch branches on or off. The plan's branch limit applies to active branches. The main branch cannot be switched off; make another branch main first. Branches are never deleted, so history stays intact.
- **Settings** - time zone, currency, working days and hours, appointment slot length, invoice prefix and default tax. Appointments (V7) and billing (V10) will use these values.
- **Branch switcher** - shown in the top bar when a user has more than one branch. Staff only see the branches assigned to them; clinic admins see all active branches. Use `scopeToCurrentBranch(user, filter)` for data that belongs to the branch being worked in.

New clinics start with `DEFAULT_TIMEZONE` and `DEFAULT_CURRENCY` from your `.env`.

## Prescriptions and printing (V9)

- **Writing:** on the consultation screen click **Prescribe** (your draft is saved first), add the medicines and click **Save draft** or **Issue prescription**. Typing a medicine name offers suggestions (your clinic's most used first).
- **Allergy reminder:** if a medicine matches one of the patient's recorded allergies, by name or by drug group (for example penicillin and amoxicillin), a warning appears while you type and you must confirm when issuing. It only knows the patient's recorded allergies and a short list of drug groups, so it is a reminder, not a safety check.
- **Issue, lock, cancel:** issuing gives the prescription its number (RX-000001 ...) and locks it. Nobody can edit an issued prescription. To correct a mistake, cancel it (the reason is printed on it) and issue a new one.
- **Identical reprints:** the clinic, doctor and patient details are saved with the prescription when it is issued, so printing it again later gives exactly the same page.
- **Printing:** **Print** opens a clean page and the browser print dialog (use this for names in Tamil, Arabic or other scripts). **Download PDF** gives a file (A4 or A5) that you can attach or keep. The PDF uses a built-in font that draws Latin letters only; other scripts show as "?" there.
- **Settings:** paper size (A4 or A5), whether to print the clinic details at the top or leave the space empty for pre-printed letterhead paper, and an optional footer line.
- **Who can see what:** only the doctor who wrote it can change or cancel it. Drafts are private. Issued prescriptions can be read by doctors, branch managers and clinic admins; reception and accounts have no access.

## Consultations and the medical record (V8)

- **Starting a consultation:** in the **Queue**, a doctor clicks **Call in** for a waiting patient, then **Start consultation**. The consultation screen has vital signs, complaint, history, examination, a specialty form, diagnosis, plan, advice and follow-up. Save draft whenever you like; it also saves itself every 45 seconds.
- **Finalize:** locks the record and completes the visit. After that nothing can be edited. The doctor can only add dated notes (**Add a note to this record**), which are added at the end and never replace anything.
- **Who can see what:** only the doctor of the visit can write in it. A draft is visible only to that doctor. Finalized records can be read by doctors, branch managers and clinic admins (so any doctor can see a patient's history), but not by receptionists or accountants.
- **Templates** (menu): the standard specialty forms are added automatically. The clinic admin can edit them, add new ones and switch them off. A consultation keeps its own copy of the template it used, so old records never change.
- **Medical record:** the patient page lists every visit with diagnoses and recent vital signs. **Consultations** (menu) searches all records.
- **Follow-up:** put a follow-up date on the consultation; after finalizing, **Book follow-up** opens the booking screen with the patient, doctor and date filled in.
- The clinic owner who also treats patients needs a separate account with the **Doctor** role (a second email), because consultations belong to doctor accounts.
- Prescriptions are written from the consultation screen (V9).

## Appointments and queue (V7)

- **Appointments** (menu): the calendar for the branch chosen in the top bar. **Book appointment** shows the doctor's free times for the chosen day. Times come from the doctor's weekly schedule (V6), minus time off, minus booked slots, minus times already past. A doctor needs the branch assigned, a schedule and "accepting appointments" switched on to be bookable.
- **Queue** (menu): today's live queue at the current branch. Check a booked patient in (they get the next token number for that doctor), call them in, complete the visit, or send them back to the waiting list. **Register a walk-in** adds a patient with no booking straight into the queue.
- **Waiting-room screen:** open `/queue-display` on the TV's browser (the Queue page has a button). Sign in there once with a receptionist or manager account and leave the page open. It shows token numbers only, never names, and refreshes every 10 seconds.
- **Who does what:** reception staff (clinic admin, branch manager, receptionist) book, check in, cancel and reschedule. The doctor of an appointment, clinic admins and branch managers call patients in and complete visits. A doctor sees one patient at a time.
- **Token numbers** restart at 1 every day for each doctor at each branch.
- **Time zones:** every clinic has its own time zone (Settings). Dates and times are the clinic's local ones.
- **Reminders:** switch them on in Settings (hours before, SMS / WhatsApp / both). Each booking stores when its reminder is due. Sending is added in V13.
- Appointments belong to a branch. Staff see the appointments of the branch they are working in; switch branch from the top bar.

## Staff and doctors (V6)

- **Staff** (menu): clinic admins add people and give them a role and branches. Branch managers can add doctors, receptionists and accountants for their own branches only. The plan's user limit applies to active users.
- **Temporary passwords:** a new person gets a temporary password (typed by the admin, or generated). It is shown once on screen. At first sign in the person can only open **My account** until they choose a new password. Resetting a password does the same and signs that person out everywhere. There is no email sending yet (SMS and WhatsApp arrive in V13), so pass the password on yourself.
- **Safety rules:** nobody can change their own role or switch off their own account, and a clinic always keeps at least one active clinic admin.
- **Doctors** (menu): every user with the Doctor role has a profile (specialty, qualifications, registration number, fee, appointment length) and a weekly schedule per branch with several time blocks per day, plus time-off dates. Appointments (V7) will offer only the hours set here. A visiting doctor who never signs in is simply a Doctor account whose password you never hand out.
- **My account:** every user can change their name and password. Changing a password signs out the user's other devices.

## Patients (V5)

- **Patients** menu: search, register, edit, archive/restore. Patients belong to the clinic and are visible in every branch; each one records where they were registered. Patients are never deleted, only archived.
- **Patient numbers** (`P-000001` ...) count separately for each clinic.
- **Medical history** holds the background (allergies, long-term conditions, medicines, surgeries, family history). Visit-by-visit records (EMR) arrive in V8.
- **Documents**: PDF, JPG, PNG, WebP, DOC and DOCX. The real file type is checked from the file contents, not from its name. Files are never public; they are served only through `/api/patients/:id/documents/:docId` to signed-in users who may view the patient.

### File storage

Set `STORAGE_DRIVER` in `.env`:
- `gridfs` (default) - files are stored inside MongoDB. Works on any host, including ones without a writable disk, and is covered by database backups.
- `local` - files are stored in `STORAGE_LOCAL_DIR` on the server. The folder must be writable and must survive restarts (in Docker, mount a volume on `/app/storage`).

`STORAGE_MAX_MB` sets the upload limit (default 10). Some hosts limit request size themselves (for example Vercel, about 4.5 MB), so set the value to what your host allows.
Other drivers (for example S3) can be added later by writing a driver with `put`, `getStream` and `remove` in `src/lib/storage/`.

## How sign in works

- `POST /api/auth/login` checks the password and sets an httpOnly cookie holding a signed JWT.
- `/dashboard` pages are protected three times: middleware, the dashboard layout, and every API route.
- On every request the user is loaded from the database, so a deactivated user or a suspended clinic loses access immediately.
- Passwords are hashed with scrypt and are never stored in readable form.

## How multi-tenancy works

Every business record stores a `clinicId` (the tenant) and, where needed, a `branchId`.
Rules for every new feature:
1. Models use `tenantPlugin` (`src/lib/db/tenant-plugin.js`).
2. API routes use `apiRoute(handler, { permission })` (`src/lib/api-handler.js`).
3. Queries use `scopeToClinic(user, filter)` or `scopeToBranches(user, filter)` (`src/lib/tenant/scope.js`).
4. The `clinicId` always comes from the signed-in user, never from the request body or URL.

## Deployment

### Cloud
- **MongoDB Atlas + Vercel/any Node host:** set the variables from `.env.example` in the host's settings
  (`DEPLOYMENT_MODE=cloud`, Atlas `MONGODB_URI`, `JWT_SECRET`, `APP_URL` starting with `https://`).
  Build command `npm run build`, start command `npm run start`.
  Run `npm run seed:super-admin` once from your computer with the Atlas `MONGODB_URI`.
- **Docker on a server:** `docker build -t clinic-management-saas .` then run with `--env-file .env -p 3000:3000`.

### Local (inside one clinic)
```bash
cp .env.example .env                                   # set JWT_SECRET and SUPER_ADMIN_*
docker compose up --build                              # app + MongoDB
docker compose --profile tools run --rm create-super-admin   # first Super Admin
```
Or install Node.js and MongoDB on the clinic computer and use `DEPLOYMENT_MODE=local`
with `MONGODB_URI=mongodb://127.0.0.1:27017`. If the clinic uses plain `http`, set `COOKIE_SECURE=false`.
Offline support is completed in V14.

## Project structure

```
src/
  app/              Pages and API routes (App Router)
    api/auth/       login, logout, me, register-clinic
    api/platform/   Super Admin API (clinics, subscriptions, licenses, plans)
    api/clinic/     Clinic profile and settings
    api/branches/   Add and edit branches
    api/patients/   Patients, medical history and documents
    api/appointments/ Free slots, booking, walk-ins, status changes
    api/consultations/ Open, save, finalize, add notes
    api/templates/  Specialty templates
    api/prescriptions/ Drafts, issue, cancel, PDF
    print/          Clean print page for prescriptions
    api/staff/      Add staff, edit, reset password
    api/doctors/    Doctor profile and schedule
    api/account/    Own name and password
    api/session/    Branch selection
    api/health/     Health check endpoint
    login/ register/ Public sign in and registration pages
    dashboard/      Protected layout + page; clinics/ and plans/ for the Super Admin
    queue-display/  Full-screen waiting-room board (tokens only)
  components/
    auth/           Login, register and logout controls
    layout/         Sidebar, Topbar, DashboardShell
    platform/       Super Admin forms (plans, subscription, licenses)
    clinic/         Profile, settings and branch forms
    appointments/   Patient picker, slot picker, booking, walk-in, actions
    consultations/  Consultation form, record view, template editor
    prescriptions/  Prescription form, printable sheet, print bar
    staff/          Staff list and form
    doctors/        Doctor profile and schedule editor
    account/        My account forms
    patients/       Patient form, medical history, documents
    ui/             Small reusable pieces
  config/           env, constants, navigation, roadmap, version
  lib/
    auth/           jwt, password, permissions, session
    db/             MongoDB connection + multi-tenant plugin
    tenant/         scopeToClinic / scopeToBranches
    subscription/   plans, trial, limits, license keys
    platform/       Super Admin queries and plan form checks
    clinic/         Clinic profile, settings and branch input checks and queries
    patients/       Patient input checks, numbering, search and queries
    appointments/   Time zones, availability engine, status rules, tokens, queries
    consultations/  Vitals, templates, written-part checks, rules, queries
    prescriptions/  Medicine checks, allergy reminder, PDF builder, issuing, queries
    staff/          Who may manage whom, staff input checks, temporary passwords
    doctors/        Doctor profile and schedule checks and queries
    storage/        File storage layer (gridfs and local drivers, upload checks)
    api-handler.js  Wrapper for protected API routes
  models/           Clinic, Branch, User, Plan, Subscription, License, Patient, PatientDocument, Counter, DoctorProfile, Appointment, Consultation, ConsultationTemplate, Prescription
  middleware.js     Protects /dashboard
scripts/            check-env, create-super-admin
```

## Updating to a new version

Each update is a ZIP with the **complete** source. To upgrade:
1. Keep your `.env` file (it is never included in the ZIP).
2. Replace the project folder with the new one and copy `.env` back.
3. Compare `.env.example` with your `.env` and add any new variables.
4. Run `npm install` and then `npm run build` (or `docker compose up --build`).

See `CHANGELOG.md` for what changed in each version.
