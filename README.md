# SSS — Sunrise School System

School management web app (English) for **Sunrise School System,
I-14, Islamabad** — Principal Nouman Asif. Session 2026-2027, Mid Term Exam 2026.

Static site — no backend, no database. Data is only saved in the browser
localStorage (`sss-db-v1`); every visitor has their own copy.

## Features

- **Dashboard** — total students/teachers, fees collection, today's attendance, pending admissions
- **Students** — Nursery to Class 10, search, detail, add/edit, WhatsApp contact
- **Daily Attendance** — class + date, Present/Absent/Leave, WhatsApp alert to absent students' parents
- **Fees (PKR)** — JazzCash / Easypaisa / Bank / Cash, auto receipt, due reminders
- **Results** — marks entry, auto total / percentage / grade, printable report card,
  result check by roll number
- **Admissions** — online form, Application No. SUN-2026-XXXX, auto-enrol on approval
- **Notices** — notices for parents/teachers
- **Teachers** — salary visible in Principal mode only
- **Certificates** — Character + Leaving certificate, printable
- **Website** — public page (Home, About, Academics, Admissions, Contact) + Result Check

## Demo data

Seeded dummy data: 27 students, 10 teachers, Dec 2026 fees (total Rs 101,500 — collected
Rs 76,750, due Rs 24,750), 18 Mid Term results, 5 admissions, 4 notices,
4 Dec 2026 attendance (22 present, 3 absent, 2 on leave).
Use the **Reset Demo Data** button to restore the seed data.

## Run

No build step — open `index.html` in a browser or deploy it to any static host
(Vercel, Netlify, GitHub Pages).
