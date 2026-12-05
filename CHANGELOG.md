# Changelog

Every release is delivered as a full ZIP with the complete source code.
Rule for every update: existing functionality is preserved.

## V9 - Prescriptions and printing (9.0.0)
- Write a prescription from a consultation ("Prescribe" on the consultation screen, or New prescription): medicine, strength, form, dose, how often (once, twice, three or four times a day, at bedtime, only when needed, immediately, or your own wording), for how long (days, weeks, months, ongoing), with or without food, instructions, and advice for the patient
- Medicine names are suggested while typing: the clinic's own most-used medicines first, then a list of common ones; any name can be typed
- Allergy reminder: shown while typing and checked again by the server when issuing; compares with the patient's recorded allergies by name and by drug group (for example penicillin and amoxicillin); the doctor must confirm to go ahead; confirmations are recorded. It is only a reminder
- Draft, issue and cancel: a draft is private to its doctor and has no number; issuing locks it and gives it a clinic number (RX-000001, never repeated); an issued prescription is never edited. To correct a mistake, cancel it (a reason is required, and is printed) and issue a new one
- The details printed (clinic, branch, doctor, patient, allergies, diagnoses, weight, follow-up) are saved with the prescription when it is issued, so a reprint is always identical, even if the clinic or doctor details change later
- Printing: a PDF download (A4 or A5, multi-page, page numbers, cancelled mark) and a clean browser print page that shows every script (Tamil, Arabic and others); the PDF uses a built-in font that draws Latin letters, so other scripts appear as "?" there
- New settings: paper size, leave the top empty for pre-printed letterhead paper, footer text
- Prescriptions list with search and filters; prescriptions appear on the consultation page and in the patient's medical record
- Only the doctor who wrote a prescription can change or cancel it. Doctors, branch managers and clinic admins can read issued prescriptions; reception and accounts cannot
- PDF generation: `pdf-lib` (new dependency); the PDF code is shared for later use by invoices (V10) and exports (V12)
- New model: `Prescription`; new menu item: Prescriptions (now available)
- New API routes: `POST /api/prescriptions`, `PATCH /api/prescriptions/:id`, `GET /api/prescriptions/:id/pdf`
- No new environment variables

## V8 - Consultation and EMR (8.0.0)
- Consultation screen for the doctor, opened from the queue ("Start consultation") once the patient is with the doctor: one consultation per appointment
- Vital signs: temperature, pulse, blood pressure, breathing rate, oxygen, weight, height with automatic BMI; typing mistakes (for example 370 instead of 37.0) are refused
- Presenting complaint, history of the illness, examination findings, diagnoses (name, optional code, primary / secondary / possible), treatment plan, advice, follow-up date and note
- The patient's allergies, long-term conditions and medicines are shown beside the form, with allergies in a warning box, plus the last three visits
- Specialty templates: standard set for General, Paediatrics, Gynaecology and obstetrics, Dermatology, ENT, Ophthalmology, Dental and Orthopaedics; the clinic admin can edit them, add their own and switch them off (Templates page); fields can be short or long text, number with unit, choose one, yes/no or date
- A consultation keeps its own copy of the template it used, so editing a template never changes old records
- Drafts save by themselves every 45 seconds and warn before the tab is closed with unsaved text
- Finalize locks the record and completes the appointment; afterwards nothing can be edited, only dated notes can be added at the end (addenda)
- Privacy rules: only the doctor of the visit can write; drafts are private to that doctor; finalized records can be read by every user allowed to see consultations (doctors, branch managers, clinic admins), not by reception or accounts
- Medical record (EMR) on the patient page: all visits with diagnoses and a table of recent vital signs
- Consultations page: search by patient, filter by draft / finalized and mine / everyone's
- "Book follow-up" button on a finalized consultation fills in the patient, doctor and date
- Dashboard shows a doctor's unfinished consultations; queue and appointment pages show Start / Continue / View consultation
- New models: `Consultation`, `ConsultationTemplate`; new menu items: Consultations (now available), Templates
- New API routes: `POST /api/consultations`, `PATCH /api/consultations/:id`, `POST /api/consultations/:id/addenda`, `POST /api/templates`, `PATCH /api/templates/:id`
- No new environment variables

## V7 - Appointments and queue (7.0.0)
- Booking: choose a patient (search, or register a new one in a few fields), a doctor and a date, then pick a free time slot
- Availability comes from the doctor's weekly schedule at the current branch: working blocks cut into slots, minus time off, minus slots already booked, minus times that have passed; doctors not accepting appointments are not offered
- The server recalculates the free slots itself when saving, so a booking outside the doctor's hours, in the past or on a taken slot is always refused; a database rule also stops two active bookings on the same doctor, date and time
- Calendar page: one day at a time with previous/next/today, jump to a date, doctor filter and a week strip showing how many appointments each day has
- Appointment page: details, history of what happened when, reschedule to another free slot (optionally another doctor), cancel
- Walk-ins: register a patient who arrives without a booking; they join the doctor's queue at once with the next token number
- Tokens: numbered 1, 2, 3 per doctor, branch and day, handed out at check-in (or at once for walk-ins); numbers can never repeat
- Statuses and roles: booked, waiting, with doctor, completed, cancelled, no show. Reception staff check people in, cancel and reschedule; doctors (for their own patients), clinic admins and branch managers call patients in, complete and send them back to the queue; a doctor sees one patient at a time
- Live queue page for today at the current branch with buttons for each step; refreshes by itself every 15 seconds
- Waiting-room screen (`/queue-display`): full-screen board for a TV showing "now serving" and the next tokens per doctor, tokens only, no patient names
- Reminders: new clinic settings (on/off, hours before, SMS / WhatsApp / both); each booking stores when its reminder is due; sending arrives in V13
- Patient page lists appointments and has a "Book appointment" button; dashboard shows today's numbers
- Times are handled in each clinic's own time zone, including daylight-saving changes
- New models: `Appointment`; new menu items: Appointments, Queue
- New API routes: `GET /api/appointments/slots`, `POST /api/appointments`, `POST /api/appointments/walk-in`, `PATCH /api/appointments/:id`, `GET /api/patients/search`
- No new environment variables

## V6 - Doctor and staff management (6.0.0)
- Staff page: add staff with a role and branches, edit, reset password, switch accounts on or off
- New staff get a temporary password (typed or generated, shown once) and must choose their own at first sign in
- Plan user limit enforced when adding or switching on staff (active users count)
- Who can manage whom: clinic admins manage every role; branch managers manage doctors, receptionists and accountants in their own branches only; nobody changes their own role or switches off their own account; a clinic always keeps one active clinic admin
- Doctors page and doctor detail: specialty, qualifications, registration number, experience, consultation fee, appointment length, accepting-appointments switch
- Weekly schedule per branch with several time blocks per day, "use clinic hours" shortcut, and time-off dates; overlapping blocks are refused
- Doctor profiles are created automatically when someone is given the Doctor role
- My account page: change your name and password
- Password changes and resets end all older logins (session version in the login token); changing your own password keeps the current browser signed in
- Users with a temporary password can only reach the account page until they set a new password (middleware, page guards and API all enforce it)
- Branch managers can now edit doctor profiles and schedules (new permission: doctors:update)
- Menu: "Doctors & staff" is now "Doctors" and "Staff"; your name in the top bar links to My account
- New models: `DoctorProfile`; `User` gains `mustChangePassword`, `sessionVersion`, `passwordChangedAt`
- New API routes: `POST /api/staff`, `PATCH /api/staff/:id`, `POST /api/staff/:id/password`, `PATCH /api/doctors/:id`, `PATCH /api/doctors/:id/schedule`, `PATCH /api/account`, `POST /api/account/password`
- No new environment variables

## V5 - Patient management (5.0.0)
- Patient list with search (name, patient number, phone), active/archived/all filter and pages of 20
- Register and edit patients: personal details, contact, address, emergency contact, blood group, notes
- Date of birth, or just an age (then the date is stored as an estimate and shown as "About N yrs")
- Clinic-unique patient numbers (P-000001, P-000002 ...), generated safely so two staff can never get the same number
- Duplicate phone warning with "save anyway" confirmation
- Medical history: allergies, long-term conditions, current medicines, past surgeries, family history, notes
- Patient documents: upload (PDF, JPG, PNG, WebP, DOC, DOCX), open, download, delete; categories and titles
- Storage layer with two drivers chosen in `.env`: `gridfs` (files inside MongoDB, default) and `local` (folder on disk)
- Upload safety: file type is checked from the file contents, size limit, safe names, unguessable storage keys, files only served to signed-in users with access
- Archive and restore patients (patients are never deleted); archiving needs the `patients:delete` permission
- Patients are shared by all branches of a clinic; each patient records the branch where they were registered
- Patient numbers on the dashboard
- New models: `Patient`, `PatientDocument`, `Counter`
- New API routes: `POST /api/patients`, `PATCH /api/patients/:id`, `PATCH /api/patients/:id/history`, `POST /api/patients/:id/documents`, `GET|DELETE /api/patients/:id/documents/:docId`
- API errors can now carry a machine-readable `code` (used for the duplicate warning)
- New env variables: `STORAGE_DRIVER`, `STORAGE_LOCAL_DIR`, `STORAGE_MAX_MB`
- Dockerfile creates `/app/storage` for the local driver

## V4 - Clinic profile, branches and settings (4.0.0)
- Clinic profile page: name, contact, website, registration and tax numbers, address
- Branch management: add, edit, make main, switch on/off; codes are unique inside a clinic
- Branch limit from the subscription plan is enforced when adding or switching on branches (only active branches count)
- Branch switcher in the top bar; the chosen branch is remembered in a cookie and checked against the user's allowed branches
- `scopeToCurrentBranch(user, filter)` helper for data that belongs to one branch
- Settings page: time zone, currency, working days and hours, appointment slot length, invoice prefix, default tax
- Branch managers can view branches and settings; only clinic admins can change them
- New clinics get default settings from `DEFAULT_TIMEZONE` and `DEFAULT_CURRENCY`; older clinics fall back to the same defaults until saved
- New API routes: `PATCH /api/clinic`, `PATCH /api/clinic/settings`, `POST /api/branches`, `PATCH /api/branches/:id`, `POST /api/session/branch`
- New env variables: `DEFAULT_TIMEZONE`, `DEFAULT_CURRENCY` (both optional)

## V3 - Super Admin and subscription management (3.0.0)
- Super Admin area: Clinics list (search, filter), clinic detail, Plans page
- Subscription plans (Free trial, Basic, Standard, Premium created automatically; prices start at 0 and are editable)
- Plan limits for branches and users, with `assertWithinLimit()` ready for V4 and V6
- Subscriptions: assign a plan, extend, cancel, with history per clinic
- Every new clinic starts with a free trial; clinics created in V2 get one on their next sign in
- Expired or cancelled clinics are locked (API returns 402) and see a red banner; amber banner when 7 days or fewer remain
- License keys: issue, copy, revoke and restore (format `CMS-XXXXX-XXXXX-XXXXX-XXXXX`); expiry and limits follow the subscription
- Suspend and activate clinics
- Super Admin dashboard overview (clinics, trials, paid, ending soon, expired)
- New models: `Plan`, `Subscription`, `License`
- New API routes under `/api/platform/` (all Super Admin only)
- No new environment variables

## V2 - Authentication, clinic registration, tenant isolation, role permissions (2.0.0)
- Sign in and sign out with JWT (`jose`) stored in an httpOnly cookie
- Clinic registration: creates the clinic, its "Main Branch" and the first clinic admin
- Models: `Clinic`, `Branch`, `User`
- Passwords hashed with Node's built-in scrypt (`src/lib/auth/password.mjs`)
- Role permissions matrix for every planned module (`src/lib/auth/permissions.js`)
- Tenant isolation: `scopeToClinic()` / `scopeToBranches()` helpers and `apiRoute()` wrapper
- Session is re-checked against the database on every request (deactivated users and suspended clinics are blocked at once)
- Route protection: middleware for `/dashboard` plus checks in the layout and in every API route
- Basic rate limiting for sign in and registration
- Sidebar menu is filtered by role permission; top bar shows user, clinic and sign out
- `npm run seed:super-admin` (and a Docker helper) creates the first Super Admin
- Roadmap updated to the approved 15-version plan
- New env variables: `COOKIE_SECURE`, `SUPER_ADMIN_NAME`, `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD`
- New API routes: `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/register-clinic`

## V1 - Project foundation (1.0.0)
- Next.js App Router project (JavaScript / JSX only)
- MongoDB + Mongoose connection with caching (`src/lib/db/connect.js`)
- Multi-tenant / multi-branch Mongoose plugin (`src/lib/db/tenant-plugin.js`)
- JWT helpers using `jose` (`src/lib/auth/jwt.js`)
- Central `.env` configuration (`src/config/env.js`, `.env.example`)
- Application layout: sidebar, top bar, dashboard shell, responsive menu
- Public home page, dashboard page, 404, error and loading pages
- Health endpoint: `GET /api/health`
- Deployment: Dockerfile, docker-compose (app + MongoDB), standalone build option
- `npm run check:env` helper
- Pharmacy and laboratory are not part of the initial release
