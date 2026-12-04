# SSS — Sunrise School System

School management web app (Hinglish / Roman Urdu) for **Sunrise School System,
I-14, Islamabad** — Principal Nouman Asif. Session 2026-2027, Mid Term Exam 2026.

Static site — no backend, no database. Data sirf browser ke localStorage mein
save hota hai (`sss-db-v1`), har visitor ki apni copy hoti hai.

## Features

- **Dashboard** — kul talaba/asatza, fees collection, aaj ki hazri, pending admissions
- **Talaba** — Nursery se Class 10 tak, search, detail, add/edit, WhatsApp rabta
- **Rozana Hazri** — class + date, Present/Absent/Leave, ghair-hazir walid ko WhatsApp alert
- **Fees (PKR)** — JazzCash / Easypaisa / Bank / Cash, auto receipt, due reminders
- **Results** — marks entry, auto total / percentage / grade, printable report card,
  roll number se result check
- **Dakhla** — online form, Application No. SUN-2026-XXXX, approve par auto-enroll
- **Notices** — parents/teachers ko notices
- **Asatza** — salary sirf Principal mode mein
- **Certificates** — Character + Leaving certificate, printable
- **Website** — public page (Home, About, Academics, Admissions, Contact) + Result Check

## Demo data

Seeded dummy data: 27 talaba, 10 asatza, Dec 2026 fees (kul Rs 101,500 — collected
Rs 76,750, due Rs 24,750), 18 Mid Term results, 5 admissions, 4 notices,
4 Dec 2026 hazri (22 hazir, 3 ghair hazir, 2 leave).
**Demo data reset karein** button se seed wapas la sakte hain.

## Run

Koi build step nahi — `index.html` ko browser mein kholein ya kisi static host
(Vercel, Netlify, GitHub Pages) par deploy karein.
