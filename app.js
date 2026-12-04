/* Sunrise School System — I-14, Islamabad
   Stage 2: data lives in Supabase (project sunrise-school-system) and is
   synced on every change. localStorage (key: sss-db-v1) is only a read cache.
   Stage 5: approving a certificate request generates a real PDF (vendored
   jsPDF) and uploads it to the public 'certificates' Storage bucket; the
   public URL is stored in certificate_requests.document_url.
   Sign-in as the principal (Supabase Auth) is required — anon has no access
   to students/teachers/attendance/fees/results. Seed data: Session 2026-2027,
   Mid Term Exam 2026. */
'use strict';

/* ================= SUPABASE (Stage 2) ================= */
// Publishable anon key + project URL: safe to ship in client code — RLS
// decides what anon/authenticated users can see. NEVER put the
// service_role key here.
const SUPABASE_URL = 'https://kzsbqbwazizzsqyewqvq.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt6c2JxYndheml6enNxeWV3cXZxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYzNzA2MDUsImV4cCI6MjExMTk0NjYwNX0.x6HuwpAAQfuyu-Xb3JPpCUrul2zs4hxZYmko4lRJtco';
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
let authed = false; // true once a Supabase Auth session exists

// --- snake_case (Supabase) <-> camelCase (app) mapping ---
const mapStudent = r => ({ id:r.id, name:r.name, fatherName:r.father_name, gender:r.gender, className:r.class_name, rollNo:r.roll_no, phone:r.phone, parentEmail:r.parent_email || '', address:r.address, admissionDate:r.admission_date, status:r.status });
const unmapStudent = s => ({ id:s.id, name:s.name, father_name:s.fatherName, gender:s.gender, class_name:s.className, roll_no:s.rollNo, phone:s.phone, parent_email:s.parentEmail || null, address:s.address, admission_date:s.admissionDate, status:s.status });
const mapTeacher = r => ({ id:r.id, name:r.name, subject:r.subject, classAssigned:r.class_assigned, phone:r.phone, email:r.email, qualification:r.qualification, salary:Number(r.salary), joiningDate:r.joining_date, status:r.status });
const mapFee = r => ({ id:r.id, studentId:r.student_id, month:r.month, fee:Number(r.fee), paid:Number(r.paid), receipt:r.receipt, method:r.method, paidOn:r.paid_on, txnRef:r.txn_ref || '' });
const unmapFee = f => ({ id:f.id, student_id:f.studentId, month:f.month, fee:f.fee, paid:f.paid, receipt:f.receipt, method:f.method, paid_on:f.paidOn, txn_ref:f.txnRef || '' });
const mapResult = r => ({ id:r.id, studentId:r.student_id, term:r.term, subjects:r.subjects || {} });
const unmapResult = r => ({ id:r.id, student_id:r.studentId, term:r.term, subjects:r.subjects });
const mapAdmission = r => ({ id:r.id, appNo:r.app_no, studentName:r.student_name, fatherName:r.father_name, gender:r.gender, classApplied:r.class_applied, phone:r.phone, parentEmail:r.parent_email || '', prevSchool:r.prev_school || '', address:r.address || '', status:r.status, date:r.applied_date, decisionNote:r.decision_note || '' });
const unmapAdmission = a => ({ id:a.id, app_no:a.appNo, student_name:a.studentName, father_name:a.fatherName, gender:a.gender, class_applied:a.classApplied, phone:a.phone, parent_email:a.parentEmail || null, prev_school:a.prevSchool || null, address:a.address || null, status:a.status, applied_date:a.date, decision_note:a.decisionNote || null });
const mapNotice = r => ({ id:r.id, title:r.title, body:r.body, audience:r.audience, date:r.notice_date });
const unmapNotice = n => ({ id:n.id, title:n.title, body:n.body, audience:n.audience, notice_date:n.date });
const CERT_TYPE_LABEL = { result_card:'Result Card', character_certificate:'Character Certificate', leaving_certificate:'Leaving Certificate' };
const mapCertReq = r => ({ id:r.id, studentId:r.student_id, studentName:r.student_name, rollNo:r.roll_no || '', requestType:r.request_type, parentName:r.parent_name || '', parentPhone:r.parent_phone || '', parentEmail:r.parent_email || '', status:r.status, requestedAt:r.requested_at, decidedAt:r.decided_at, decisionNote:r.decision_note || '', documentUrl:r.document_url });

async function sbAll(table){
  const { data, error } = await sb.from(table).select('*');
  if (error) throw new Error(table + ': ' + error.message);
  return data || [];
}
async function sbInsert(table, row){
  const { error } = await sb.from(table).insert(row);
  if (error) { toast('Sync failed (' + table + '): ' + error.message, true); return false; }
  return true;
}
async function sbUpdate(table, row, match){
  const { error } = await sb.from(table).update(row).match(match);
  if (error) { toast('Sync failed (' + table + '): ' + error.message, true); return false; }
  return true;
}
async function sbUpsert(table, rows, onConflict){
  const { error } = await sb.from(table).upsert(rows, { onConflict: onConflict });
  if (error) { toast('Sync failed (' + table + '): ' + error.message, true); return false; }
  return true;
}

/* ================= SEED DATA ================= */
const CLASSES = ['Nursery','KG','Class 1','Class 2','Class 3','Class 4','Class 5','Class 6','Class 7','Class 8','Class 9','Class 10'];
const FEE_BY_CLASS = { 'Nursery':3000,'KG':3000,'Class 1':3500,'Class 2':3500,'Class 3':3500,'Class 4':3500,'Class 5':3500,'Class 6':4000,'Class 7':4000,'Class 8':4000,'Class 9':5000,'Class 10':5000 };
const SUBJECTS_BY_BAND = {
  junior: ['English','Urdu','Math'],
  middle: ['English','Urdu','Math','Science','Islamiyat'],
  senior: ['English','Urdu','Math','Science','Islamiyat','Pakistan Studies','Computer']
};
function subjectsFor(cls){
  if (cls === 'Nursery' || cls === 'KG') return SUBJECTS_BY_BAND.junior;
  if (['Class 1','Class 2','Class 3','Class 4','Class 5'].includes(cls)) return SUBJECTS_BY_BAND.middle;
  return SUBJECTS_BY_BAND.senior;
}

function seedStudents(){
  const raw = [
    ["Areesha Khan", "Adnan Khan", "Female", "Nursery", "1", "0300-6111001", "House 14, Street 3, I-14/2, Islamabad", "2026-04-06"],
    ["Muhammad Rayan", "Shahid Mehmood", "Male", "Nursery", "2", "0321-6111002", "House 8, Street 11, I-14/1, Islamabad", "2026-04-06"],
    ["Fatima Noor", "Noor Ahmed", "Female", "KG", "1", "0333-6111003", "Flat 4-B, I-14 Markaz, Islamabad", "2025-04-07"],
    ["Ali Hamza", "Hamza Tariq", "Male", "KG", "2", "0345-6111004", "House 22, Street 6, G-11/2, Islamabad", "2025-04-07"],
    ["Ahmed Raza", "Raza Ali", "Male", "Class 1", "1", "0301-6111005", "House 5, Street 2, I-14/3, Islamabad", "2025-04-07"],
    ["Zainab Bibi", "Ghulam Abbas", "Female", "Class 1", "2", "0322-6111006", "House 31, Street 9, I-14/2, Islamabad", "2025-04-07"],
    ["Hassan Ali", "Ali Nawaz", "Male", "Class 1", "3", "0334-6111007", "House 17, Street 5, F-11/1, Islamabad", "2026-04-06"],
    ["Ayesha Siddiqui", "Siddiq Ahmed", "Female", "Class 2", "1", "0302-6111008", "House 29, Street 13, I-14/2, Islamabad", "2024-04-08"],
    ["Bilal Ahmed", "Shakeel Ahmed", "Male", "Class 2", "2", "0323-6111009", "House 40, Street 1, G-10/3, Islamabad", "2024-04-08"],
    ["Mahnoor Fatima", "Rashid Minhas", "Female", "Class 3", "1", "0346-6111010", "House 12, Street 7, I-14/1, Islamabad", "2023-04-10"],
    ["Usman Ghani", "Abdul Ghani", "Male", "Class 3", "2", "0303-6111011", "House 26, Street 4, I-14/2, Islamabad", "2023-04-10"],
    ["Hira Shahid", "Shahid Iqbal", "Female", "Class 3", "3", "0324-6111012", "House 3, Street 18, G-11/1, Islamabad", "2024-04-08"],
    ["Abdullah Tariq", "Tariq Aziz", "Male", "Class 4", "1", "0335-6111013", "House 19, Street 8, I-14/3, Islamabad", "2022-04-11"],
    ["Iqra Aslam", "Muhammad Aslam", "Female", "Class 4", "2", "0304-6111014", "House 7, Street 12, I-14/2, Islamabad", "2022-04-11"],
    ["Hamza Khalid", "Khalid Mehmood", "Male", "Class 5", "1", "0325-6111015", "House 28, Street 2, F-10/2, Islamabad", "2021-04-12"],
    ["Maryam Zahra", "Zahra Hussain", "Female", "Class 5", "2", "0347-6111016", "House 11, Street 15, I-14/1, Islamabad", "2021-04-12"],
    ["Ali Haider", "Haider Ali", "Male", "Class 5", "3", "0305-6111017", "House 33, Street 6, I-14/4, Islamabad", "2023-04-10"],
    ["Saad Rehman", "Abdur Rehman", "Male", "Class 6", "1", "0326-6111018", "House 16, Street 10, G-10/1, Islamabad", "2020-04-13"],
    ["Areeba Tariq", "Tariq Mehmood", "Female", "Class 6", "2", "0336-6111019", "House 21, Street 3, I-14/2, Islamabad", "2020-04-13"],
    ["Talha Mehmood", "Mehmood Ahmed", "Male", "Class 7", "1", "0306-6111020", "House 44, Street 7, I-14/3, Islamabad", "2019-04-08"],
    ["Noor ul Huda", "Huda Bakhsh", "Female", "Class 7", "2", "0327-6111021", "House 2, Street 19, G-11/2, Islamabad", "2019-04-08"],
    ["Fahad Iqbal", "Muhammad Iqbal", "Male", "Class 8", "1", "0348-6111022", "House 25, Street 5, I-14/1, Islamabad", "2018-04-09"],
    ["Eman Fatima", "Sajjad Hussain", "Female", "Class 8", "2", "0307-6111023", "House 13, Street 16, I-14/2, Islamabad", "2018-04-09"],
    ["Daniyal Ahmed", "Naseer Ahmed", "Male", "Class 9", "1", "0328-6111024", "House 36, Street 11, F-11/3, Islamabad", "2017-04-10"],
    ["Laiba Khan", "Sanaullah Khan", "Female", "Class 9", "2", "0337-6111025", "House 18, Street 4, I-14/4, Islamabad", "2017-04-10"],
    ["Shahzaib Ali", "Liaqat Ali", "Male", "Class 10", "1", "0308-6111026", "House 29, Street 13, I-14/2, Islamabad", "2016-04-11"],
    ["Rimsha Noor", "Noor Muhammad", "Female", "Class 10", "2", "0329-6111027", "House 6, Street 8, G-10/2, Islamabad", "2016-04-11"]
  ];
  return raw.map((r,i)=>({ id:'S'+String(i+1).padStart(2,'0'), name:r[0], fatherName:r[1], gender:r[2], className:r[3], rollNo:r[4], phone:r[5], address:r[6], admissionDate:r[7], status:'Active' }));
}

function seedTeachers(){
  const raw = [
    ["Mrs. Shazia Parveen", "English", "Class 5", "0300-5112233", "M.A English, B.Ed", 65000, "2021-08-16", "mrs.shazia.parveen@sunriseschool.edu.pk"],
    ["Mr. Muhammad Imran", "Math", "Class 10", "0321-5223344", "M.Sc Mathematics", 70000, "2020-08-17", "mr.muhammad.imran@sunriseschool.edu.pk"],
    ["Miss Ayesha Khan", "Urdu", "Class 7", "0333-5334455", "M.A Urdu, B.Ed", 55000, "2022-08-15", "miss.ayesha.khan@sunriseschool.edu.pk"],
    ["Mr. Bilal Hussain", "Science", "Class 8", "0345-5445566", "M.Sc Physics", 68000, "2021-01-11", "mr.bilal.hussain@sunriseschool.edu.pk"],
    ["Mrs. Farah Naz", "Islamiyat", "Class 6", "0301-5556677", "M.A Islamiyat", 52000, "2019-08-19", "mrs.farah.naz@sunriseschool.edu.pk"],
    ["Mr. Waqas Ahmed", "Computer", "Class 9", "0322-5667788", "BS Computer Science", 60000, "2023-08-14", "mr.waqas.ahmed@sunriseschool.edu.pk"],
    ["Miss Hina Gul", "Pakistan Studies", "Class 9", "0334-5778899", "M.A Pak Studies, B.Ed", 54000, "2022-01-10", "miss.hina.gul@sunriseschool.edu.pk"],
    ["Mrs. Samina Akhtar", "Class Teacher", "Nursery", "0302-5889900", "B.A, Montessori Diploma", 45000, "2020-08-17", "mrs.samina.akhtar@sunriseschool.edu.pk"],
    ["Mr. Naveed Akhtar", "Social Studies", "Class 4", "0323-5990011", "M.A History", 50000, "2021-08-16", "mr.naveed.akhtar@sunriseschool.edu.pk"],
    ["Miss Mahwish Tariq", "Class Teacher", "Class 3", "0346-5001122", "B.Sc, B.Ed", 48000, "2023-01-09", "miss.mahwish.tariq@sunriseschool.edu.pk"]
  ];
  return raw.map((r,i)=>({ id:'T'+String(i+1).padStart(2,'0'), name:r[0], subject:r[1], classAssigned:r[2], phone:r[3], qualification:r[4], salary:r[5], joiningDate:r[6], email:r[7], status:'Active' }));
}

function seedFees(students){
  // Dec 2026: total fee Rs 101,500 — collected Rs 76,750, due Rs 24,750 (4 Unpaid + 5 Partial = 9 challans pending)
  const raw = [
    { studentId:"S01", fee:3000, paid:3000, receipt:"REC-00001", method:"Cash", paidOn:"2026-12-05", txnRef:"" },
    { studentId:"S02", fee:3000, paid:3000, receipt:"REC-00002", method:"JazzCash", paidOn:"2026-12-05", txnRef:"TXN20260178" },
    { studentId:"S03", fee:3000, paid:3000, receipt:"REC-00003", method:"Easypaisa", paidOn:"2026-12-05", txnRef:"TXN20260315" },
    { studentId:"S04", fee:3000, paid:3000, receipt:"REC-00004", method:"Bank", paidOn:"2026-12-05", txnRef:"TXN20260452" },
    { studentId:"S05", fee:3500, paid:3500, receipt:"REC-00005", method:"Cash", paidOn:"2026-12-05", txnRef:"" },
    { studentId:"S06", fee:3500, paid:3500, receipt:"REC-00006", method:"JazzCash", paidOn:"2026-12-05", txnRef:"TXN20260726" },
    { studentId:"S07", fee:3500, paid:1750, receipt:"REC-00007", method:"Bank", paidOn:"2026-12-05", txnRef:"TXN20260901" },
    { studentId:"S08", fee:3500, paid:1750, receipt:"REC-00008", method:"Cash", paidOn:"2026-12-05", txnRef:"" },
    { studentId:"S09", fee:3500, paid:0, receipt:null, method:null, paidOn:null, txnRef:"" },
    { studentId:"S10", fee:3500, paid:0, receipt:null, method:null, paidOn:null, txnRef:"" },
    { studentId:"S11", fee:3500, paid:3500, receipt:"REC-00009", method:"Easypaisa", paidOn:"2026-12-05", txnRef:"TXN20261411" },
    { studentId:"S12", fee:3500, paid:3500, receipt:"REC-00010", method:"Bank", paidOn:"2026-12-05", txnRef:"TXN20261548" },
    { studentId:"S13", fee:3500, paid:3500, receipt:"REC-00011", method:"Cash", paidOn:"2026-12-05", txnRef:"" },
    { studentId:"S14", fee:3500, paid:3500, receipt:"REC-00012", method:"JazzCash", paidOn:"2026-12-05", txnRef:"TXN20261822" },
    { studentId:"S15", fee:3500, paid:3500, receipt:"REC-00013", method:"Easypaisa", paidOn:"2026-12-05", txnRef:"TXN20261959" },
    { studentId:"S16", fee:3500, paid:3500, receipt:"REC-00014", method:"Bank", paidOn:"2026-12-05", txnRef:"TXN20262096" },
    { studentId:"S17", fee:3500, paid:1750, receipt:"REC-00015", method:"JazzCash", paidOn:"2026-12-05", txnRef:"TXN20262391" },
    { studentId:"S18", fee:4000, paid:2000, receipt:"REC-00016", method:"Easypaisa", paidOn:"2026-12-05", txnRef:"TXN20262540" },
    { studentId:"S19", fee:4000, paid:0, receipt:null, method:null, paidOn:null, txnRef:"" },
    { studentId:"S20", fee:4000, paid:0, receipt:null, method:null, paidOn:null, txnRef:"" },
    { studentId:"S21", fee:4000, paid:4000, receipt:"REC-00017", method:"Cash", paidOn:"2026-12-05", txnRef:"" },
    { studentId:"S22", fee:4000, paid:4000, receipt:"REC-00018", method:"JazzCash", paidOn:"2026-12-05", txnRef:"TXN20262918" },
    { studentId:"S23", fee:4000, paid:4000, receipt:"REC-00019", method:"Easypaisa", paidOn:"2026-12-05", txnRef:"TXN20263055" },
    { studentId:"S24", fee:5000, paid:5000, receipt:"REC-00020", method:"Bank", paidOn:"2026-12-05", txnRef:"TXN20263192" },
    { studentId:"S25", fee:5000, paid:5000, receipt:"REC-00021", method:"Cash", paidOn:"2026-12-05", txnRef:"" },
    { studentId:"S26", fee:5000, paid:5000, receipt:"REC-00022", method:"JazzCash", paidOn:"2026-12-05", txnRef:"TXN20263466" },
    { studentId:"S27", fee:5000, paid:2500, receipt:"REC-00023", method:"Bank", paidOn:"2026-12-05", txnRef:"TXN20263881" }
  ];
  return raw.map((r,i)=>({ id:'F'+String(i+1).padStart(2,'0'), studentId:r.studentId, month:'2026-12', fee:r.fee, paid:r.paid, receipt:r.receipt, method:r.method, paidOn:r.paidOn, txnRef:r.txnRef }));
}

function seedResults(){
  // 18 results — Mid Term Exam 2026. Each subject is out of 100.
  const raw = [
    { studentId:"S10", subjects:{"English": 63, "Urdu": 55, "Math": 64, "Science": 56, "Islamiyat": 65} },
    { studentId:"S11", subjects:{"English": 79, "Urdu": 72, "Math": 82, "Science": 75, "Islamiyat": 68} },
    { studentId:"S12", subjects:{"English": 95, "Urdu": 89, "Math": 83, "Science": 94, "Islamiyat": 88} },
    { studentId:"S13", subjects:{"English": 56, "Urdu": 68, "Math": 63, "Science": 58, "Islamiyat": 70} },
    { studentId:"S14", subjects:{"English": 72, "Urdu": 68, "Math": 81, "Science": 77, "Islamiyat": 73} },
    { studentId:"S15", subjects:{"English": 88, "Urdu": 85, "Math": 82, "Science": 96, "Islamiyat": 93} },
    { studentId:"S16", subjects:{"English": 66, "Urdu": 64, "Math": 62, "Science": 60, "Islamiyat": 58} },
    { studentId:"S17", subjects:{"English": 82, "Urdu": 81, "Math": 80, "Science": 79, "Islamiyat": 78} },
    { studentId:"S18", subjects:{"English": 81, "Urdu": 81, "Math": 81, "Science": 81, "Islamiyat": 81, "Pakistan Studies": 81, "Computer": 81} },
    { studentId:"S19", subjects:{"English": 59, "Urdu": 60, "Math": 61, "Science": 62, "Islamiyat": 63, "Pakistan Studies": 64, "Computer": 65} },
    { studentId:"S20", subjects:{"English": 75, "Urdu": 77, "Math": 79, "Science": 81, "Islamiyat": 83, "Pakistan Studies": 85, "Computer": 70} },
    { studentId:"S21", subjects:{"English": 91, "Urdu": 94, "Math": 97, "Science": 83, "Islamiyat": 86, "Pakistan Studies": 89, "Computer": 92} },
    { studentId:"S22", subjects:{"English": 69, "Urdu": 73, "Math": 60, "Science": 64, "Islamiyat": 68, "Pakistan Studies": 72, "Computer": 59} },
    { studentId:"S23", subjects:{"English": 85, "Urdu": 73, "Math": 78, "Science": 83, "Islamiyat": 71, "Pakistan Studies": 76, "Computer": 81} },
    { studentId:"S24", subjects:{"English": 84, "Urdu": 90, "Math": 96, "Science": 85, "Islamiyat": 91, "Pakistan Studies": 97, "Computer": 86} },
    { studentId:"S25", subjects:{"English": 62, "Urdu": 69, "Math": 59, "Science": 66, "Islamiyat": 73, "Pakistan Studies": 63, "Computer": 70} },
    { studentId:"S26", subjects:{"English": 78, "Urdu": 86, "Math": 77, "Science": 85, "Islamiyat": 76, "Pakistan Studies": 84, "Computer": 75} },
    { studentId:"S27", subjects:{"English": 94, "Urdu": 86, "Math": 95, "Science": 87, "Islamiyat": 96, "Pakistan Studies": 88, "Computer": 97} }
  ];
  return raw.map((r,i)=>({ id:'R'+String(i+1).padStart(2,'0'), studentId:r.studentId, term:'Mid Term Exam 2026', subjects:r.subjects }));
}

function seedAdmissions(){
  const raw = [
    ["SUN-2026-0001", "Muhammad Aariz", "Aariz Mehmood", "Male", "Nursery", "0300-7112001", "", "I-14, Islamabad", "Pending", "2026-12-04"],
    ["SUN-2026-0002", "Hoorain Fatima", "Bilal Fatima", "Female", "Class 1", "0321-7112002", "The City School, I-8", "I-14, Islamabad", "Pending", "2026-12-04"],
    ["SUN-2026-0003", "Ibrahim Khalil", "Khalil ur Rehman", "Male", "Class 5", "0333-7112003", "Roots Millennium, G-11", "I-14, Islamabad", "Approved", "2026-12-04"],
    ["SUN-2026-0004", "Anaya Tariq", "Tariq Javed", "Female", "KG", "0345-7112004", "", "I-14, Islamabad", "Enrolled", "2026-12-04"],
    ["SUN-2026-0005", "Zohan Ahmed", "Farrukh Ahmed", "Male", "Class 3", "0301-7112005", "Beaconhouse, F-11", "I-14, Islamabad", "Rejected", "2026-12-04"]
  ];
  return raw.map((r,i)=>({ id:'A'+String(i+1).padStart(2,'0'), appNo:r[0], studentName:r[1], fatherName:r[2], gender:r[3], classApplied:r[4], phone:r[5], prevSchool:r[6], address:r[7], status:r[8], date:r[9] }));
}

function seedNotices(){
  return [
    { title:"Winter Holidays", body:"The school will remain closed for winter holidays from 24 December to 1 January. Classes will resume on 2 January.", audience:"All", date:"2026-12-04" },
    { title:"Parent Teacher Meeting (PTM)", body:"The PTM will be held on Saturday from 9 AM to 12 PM. All parents are requested to attend and discuss their children's progress.", audience:"Parents", date:"2026-12-04" },
    { title:"Mid Term Result Day", body:"The Mid Term Exam result will be announced on Saturday. Report cards will be sent home with the students; parents can also check the result online using the roll number.", audience:"All", date:"2026-12-04" },
    { title:"Fee Payment Reminder", body:"The last date to pay this month's fee is the 10th. Please pay via JazzCash / Easypaisa / Bank / Cash and collect your receipt.", audience:"Parents", date:"2026-12-04" }
  ].map((r,i)=>({ id:'N'+String(i+1).padStart(2,'0'), title:r.title, body:r.body, audience:r.audience, date:r.date }));
}

function seedAttendance(){
  // 4 Dec 2026: 22 present, 3 absent (Ahmed Raza, Iqra Aslam, Eman Fatima), 2 on leave (Mahnoor Fatima, Talha Mehmood)
  const m = {};
  for (let i = 1; i <= 27; i++) m['S'+String(i).padStart(2,'0')] = 'P';
  ["S05", "S14", "S23"].forEach(id => m[id] = 'A');
  ["S10", "S20"].forEach(id => m[id] = 'L');
  return { '2026-12-04': m };
}

function buildSeed(){
  const students = seedStudents();
  return {
    school: { name:'Sunrise School System', address:'I-14, Islamabad', principal:'Nouman Asif', session:'2026-2027', term:'Mid Term Exam 2026' },
    students: students,
    teachers: seedTeachers(),
    fees: seedFees(students),
    results: seedResults(),
    admissions: seedAdmissions(),
    notices: seedNotices(),
    attendance: seedAttendance(),
    certRequests: []
  };
}

/* ================= DB (Supabase — source of truth) ================= */
// localStorage (key: sss-db-v1) is only a READ CACHE now. Every mutation
// writes to Supabase first / immediately, then updates the in-memory mirror
// and the cache. If Supabase is unreachable, the app falls back to the cache.
const DB_KEY = 'sss-db-v1';
let DB = null;
async function loadDB(){
  try {
    const [settings, students, teachers, fees, results, admissions, certreqs, notices, attRows] = await Promise.all([
      sbAll('school_settings'), sbAll('students'), sbAll('teachers'), sbAll('fees'),
      sbAll('results'), sbAll('admissions'), sbAll('certificate_requests'),
      sbAll('notices'), sbAll('attendance')
    ]);
    if (!students.length) throw new Error('students table is empty — seed missing');
    const s0 = settings.find(r => r.id === 1) || settings[0] || {};
    const attendance = {};
    attRows.forEach(r => { (attendance[r.att_date] = attendance[r.att_date] || {})[r.student_id] = r.status; });
    DB = {
      school: { name:s0.name || 'Sunrise School System', address:s0.address || 'I-14, Islamabad', principal:s0.principal_name || 'Nouman Asif', session:s0.session || '2026-2027', term:s0.term || 'Mid Term Exam 2026' },
      students: students.map(mapStudent).sort((a,b) => String(a.id).localeCompare(String(b.id))),
      teachers: teachers.map(mapTeacher).sort((a,b) => String(a.id).localeCompare(String(b.id))),
      fees: fees.map(mapFee),
      results: results.map(mapResult),
      admissions: admissions.map(mapAdmission),
      certRequests: certreqs.map(mapCertReq),
      notices: notices.map(mapNotice).sort((a,b) => String(b.date || '').localeCompare(String(a.date || ''))),
      attendance: attendance
    };
    saveDB();
    return true;
  } catch(e) {
    // Fall back to the local cache so the app still opens offline.
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (raw) { DB = JSON.parse(raw); if (!DB.certRequests) DB.certRequests = []; toast('Offline — showing cached data', true); return false; }
    } catch(_e) { /* corrupt cache */ }
    DB = buildSeed();
    saveDB();
    toast('Could not reach Supabase — showing demo data', true);
    return false;
  }
}
function saveDB(){ try { localStorage.setItem(DB_KEY, JSON.stringify(DB)); } catch(e){ toast('Storage full — could not save', true); } }
// "Reset demo data" now just re-downloads the live data from Supabase,
// discarding any unsynced local edits.
async function resetDB(){ localStorage.removeItem(DB_KEY); await loadDB(); render(); toast('Data reloaded from Supabase'); }

/* ================= HELPERS ================= */
const $ = sel => document.querySelector(sel);
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function rs(n){ return 'Rs ' + Number(n || 0).toLocaleString('en-PK'); }
function todayISO(){ const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'); }
function fmtDate(iso){ if(!iso) return '—'; const d = new Date(iso + 'T00:00:00'); return isNaN(d) ? iso : d.toLocaleDateString('en-GB', { day:'numeric', month:'short', year:'numeric' }); }
function digits(phone){ let p = String(phone || '').replace(/\D/g, ''); if (p.startsWith('0')) p = '92' + p.slice(1); return p; }
function waLink(phone, msg){ return 'https://wa.me/' + digits(phone) + '?text=' + encodeURIComponent(msg); }
function studentById(id){ return DB.students.find(s => s.id === id); }
function feeFor(studentId, month){ return DB.fees.find(f => f.studentId === studentId && f.month === month); }
function feeStatus(f){ if (!f) return 'Unpaid'; if (f.paid >= f.fee) return 'Paid'; if (f.paid > 0) return 'Partial'; return 'Unpaid'; }
function gradeOf(pct){ if (pct >= 90) return 'A+'; if (pct >= 80) return 'A'; if (pct >= 70) return 'B'; if (pct >= 60) return 'C'; return 'F'; }
function resultTotals(res){ const vals = Object.values(res.subjects); const total = vals.reduce((a,b)=>a+Number(b),0); const max = vals.length * 100; const pct = max ? (total / max * 100) : 0; return { total:total, max:max, pct:pct, grade:gradeOf(pct) }; }
function initials(name){ return String(name || '?').split(' ').map(w => w[0]).slice(0,2).join('').toUpperCase(); }
function avatarColor(name){ const cols = ['#7a5a1f','#1d7a52','#5b3a6e','#8a3324','#24507a','#6b4a08']; let h = 0; for (const c of String(name)) h = (h * 31 + c.charCodeAt(0)) % 997; return cols[h % cols.length]; }
let toastTimer = null;
function toast(msg, isErr){
  const t = $('#toast'); t.textContent = msg; t.classList.toggle('err', !!isErr); t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(()=> t.classList.remove('show'), 3200);
}

/* ================= SIGN-IN ================= */
function vLogin(){
  return `
  <div class="glass card-pad" style="max-width:430px; margin:48px auto 0; text-align:center">
    <div style="font-size:44px">☀️</div>
    <h2 style="margin:8px 0 4px">Sunrise School System</h2>
    <p style="color:var(--muted); margin:0 0 18px">I-14, Islamabad • Principal sign-in required.<br/>School data is stored securely in Supabase.</p>
    <form id="loginForm" style="text-align:left">
      <label class="field">Email<input type="email" name="email" required placeholder="Enter your email here" autocomplete="username" /></label>
      <label class="field">Password<input type="password" name="password" required placeholder="Your principal password" autocomplete="current-password" /></label>
      <div id="loginErr" style="color:var(--red-fg); font-size:13px; min-height:18px; margin:4px 0 8px"></div>
      <button class="btn btn-gold btn-block" type="submit">Sign In</button>
    </form>
    <p style="margin:12px 0 0; text-align:center"><a href="#" id="forgotPw" style="color:var(--muted); font-size:13px">Forgot password?</a></p>
    <p style="color:var(--muted); font-size:12.5px; margin-top:14px">Only the principal can sign in. Your session stays saved on this device until you sign out.</p>
  </div>`;
}
function showLogin(){
  view = 'login';
  renderNav();
  const v = $('#view');
  if (v) v.innerHTML = vLogin();
  const f = $('#loginForm');
  if (f) f.addEventListener('submit', doLogin);
  const fp = $('#forgotPw');
  if (fp) fp.addEventListener('click', doForgotPassword);
}
async function doForgotPassword(e){
  e.preventDefault();
  const errEl = $('#loginErr');
  const email = String((document.querySelector('#loginForm input[name="email"]') || {}).value || '').trim();
  if (!email) { if (errEl) errEl.textContent = 'Reset email ke liye pehle email likho.'; return; }
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: 'https://sss-sigma-virid.vercel.app/' });
  if (error) { if (errEl) errEl.textContent = 'Reset email nahi bheji ja saki: ' + error.message; return; }
  if (errEl) { errEl.style.color = 'var(--green-fg, #4ade80)'; errEl.textContent = 'Reset email bhej di — inbox (aur spam) check karo.'; }
  toast('Password reset email sent');
}
/* ================= SET NEW PASSWORD (reset-link flow) ================= */
function vResetPassword(){
  return `
  <div class="glass card-pad" style="max-width:430px; margin:48px auto 0; text-align:center">
    <div style="font-size:44px">🔑</div>
    <h2 style="margin:8px 0 4px">Set New Password</h2>
    <p style="color:var(--muted); margin:0 0 18px">Reset link se aaye ho — apna naya principal password set karo.</p>
    <form id="resetPwForm" style="text-align:left">
      <label class="field">New password<input type="password" name="password1" required minlength="6" placeholder="At least 6 characters" autocomplete="new-password" /></label>
      <label class="field">Confirm new password<input type="password" name="password2" required minlength="6" placeholder="Repeat new password" autocomplete="new-password" /></label>
      <div id="resetErr" style="color:var(--red-fg); font-size:13px; min-height:18px; margin:4px 0 8px"></div>
      <button class="btn btn-gold btn-block" type="submit">Set New Password</button>
    </form>
  </div>`;
}
function showResetPassword(){
  view = 'resetpw';
  renderNav();
  const v = $('#view');
  if (v) v.innerHTML = vResetPassword();
  const f = $('#resetPwForm');
  if (f) f.addEventListener('submit', doResetPassword);
}
async function doResetPassword(e){
  e.preventDefault();
  const fd = new FormData(e.target);
  const p1 = String(fd.get('password1') || '');
  const p2 = String(fd.get('password2') || '');
  const errEl = $('#resetErr');
  const btn = e.target.querySelector('button[type="submit"]');
  if (p1 !== p2) { if (errEl) errEl.textContent = 'Dono passwords same nahi hain.'; return; }
  if (p1.length < 6) { if (errEl) errEl.textContent = 'Password kam se kam 6 characters ka ho.'; return; }
  if (btn) { btn.disabled = true; btn.textContent = 'Saving…'; }
  const { error } = await sb.auth.updateUser({ password: p1 });
  if (error) {
    if (errEl) errEl.textContent = 'Password update nahi hua: ' + error.message;
    if (btn) { btn.disabled = false; btn.textContent = 'Set New Password'; }
    return;
  }
  try { history.replaceState(null, '', location.pathname + location.search); } catch(e2){}
  authed = true;
  await loadDB();
  view = 'dashboard';
  render();
  toast('Password updated — signed in');
}
async function doLogin(e){
  e.preventDefault();
  const fd = new FormData(e.target);
  const email = String(fd.get('email') || '').trim();
  const password = String(fd.get('password') || '');
  const errEl = $('#loginErr');
  const btn = e.target.querySelector('button[type="submit"]');
  if (btn) { btn.disabled = true; btn.textContent = 'Signing in…'; }
  const { error } = await sb.auth.signInWithPassword({ email: email, password: password });
  if (error) {
    if (errEl) errEl.textContent = 'Sign-in failed: ' + error.message;
    if (btn) { btn.disabled = false; btn.textContent = 'Sign In'; }
    return;
  }
  authed = true;
  await loadDB();
  view = 'dashboard'; // showLogin() left view='login'; render() would fall through to More
  render();
  toast('Signed in — data loaded from Supabase');
}
async function signOut(){
  await sb.auth.signOut();
  authed = false;
  DB = null;
  try { localStorage.removeItem(DB_KEY); } catch(e){}
  location.reload();
}

/* ================= STATE / NAV ================= */
let view = 'dashboard';
let mode = localStorage.getItem('sss-mode') || 'Principal';
let studentDetailId = null;
let certStudentId = null;
const F = { q:'', attClass:'All', attDate:todayISO(), feeMonth:'2026-12', feeQ:'', resClass:'Class 1', resRoll:'', webClass:'Class 1', webRoll:'', webTab:'home', admStatus:'All', certStatus:'All' };

const NAV = [
  { id:'dashboard', label:'Dashboard', icon:'🏠' },
  { id:'students', label:'Students', icon:'🎓' },
  { id:'attendance', label:'Daily Attendance', icon:'✅' },
  { id:'fees', label:'Fees', icon:'💰' },
  { id:'results', label:'Results', icon:'📊' },
  { id:'admissions', label:'Admissions', icon:'📝' },
  { id:'certreq', label:'Cert Requests', icon:'📄' },
  { id:'notices', label:'Notices', icon:'📢' },
  { id:'teachers', label:'Teachers', icon:'👩‍🏫' },
  { id:'certificates', label:'Certificates', icon:'🏅' },
  { id:'website', label:'Website', icon:'🌐' },
  { id:'more', label:'More', icon:'⋯' }
];
const TABS = ['dashboard','students','attendance','fees','more'];

function go(v){ if (!authed) { showLogin(); return; } view = v; studentDetailId = null; render(); window.scrollTo({ top:0 }); }
function renderNav(){
  $('#sidebar').innerHTML = '<div class="side-label">Sunrise School System</div>' + NAV.map(n =>
    '<button class="' + (view === n.id ? 'on' : '') + '" data-nav="' + n.id + '"><span class="tic">' + n.icon + '</span>' + n.label + '</button>').join('');
  $('#tabbar').innerHTML = TABS.map(id => { const n = NAV.find(x => x.id === id);
    return '<button class="' + (view === id ? 'on' : '') + '" data-nav="' + id + '"><span class="tic">' + n.icon + '</span>' + n.label + '</button>'; }).join('');
  document.querySelectorAll('[data-nav]').forEach(b => b.addEventListener('click', ()=> go(b.dataset.nav)));
  $('#modeChip').textContent = mode;
}

function render(){
  if (!authed || !DB) { showLogin(); return; }
  renderNav();
  const v = $('#view');
  if (view === 'dashboard') v.innerHTML = vDashboard();
  else if (view === 'students') v.innerHTML = studentDetailId ? vStudentDetail(studentDetailId) : vStudents();
  else if (view === 'attendance') v.innerHTML = vAttendance();
  else if (view === 'fees') v.innerHTML = vFees();
  else if (view === 'results') v.innerHTML = vResults();
  else if (view === 'admissions') v.innerHTML = vAdmissions();
  else if (view === 'certreq') v.innerHTML = vCertRequests();
  else if (view === 'notices') v.innerHTML = vNotices();
  else if (view === 'teachers') v.innerHTML = vTeachers();
  else if (view === 'certificates') v.innerHTML = vCertificates();
  else if (view === 'website') v.innerHTML = vWebsite();
  else if (view === 'login') { showLogin(); return; }
  else v.innerHTML = vMore();
  bindView();
}

/* ================= DASHBOARD ================= */
function monthTotals(month){
  const list = DB.fees.filter(f => f.month === month);
  const collected = list.reduce((a,f)=>a+f.paid,0);
  const due = list.reduce((a,f)=>a+Math.max(0, f.fee - f.paid),0);
  const unpaid = list.filter(f => f.fee - f.paid > 0).length;
  return { collected:collected, due:due, unpaid:unpaid };
}
function attSummary(date){
  const day = DB.attendance[date] || {};
  let p=0,a=0,l=0;
  DB.students.forEach(s => { const st = day[s.id] || 'P'; if (st==='P') p++; else if (st==='A') a++; else l++; });
  return { p:p, a:a, l:l };
}
function vDashboard(){
  const mt = monthTotals('2026-12');
  const att = attSummary('2026-12-04');
  const pending = DB.admissions.filter(x => x.status === 'Pending');
  const paidFees = DB.fees.filter(f => f.month === '2026-12' && f.paid > 0).slice(-5).reverse();
  const pct = mt.collected + mt.due ? Math.round(mt.collected / (mt.collected + mt.due) * 100) : 0;
  return `
  <section class="hero">
    <h1>Hello, ${esc(mode === 'Principal' ? 'Principal Nouman Asif' : 'Teacher')} 👋</h1>
    <p>Sunrise School System • I-14, Islamabad • Session 2026–2027 • ${esc(DB.school.term)}</p>
    <div class="hero-stats">
      <div class="hero-stat"><b>${DB.students.length}</b><span>Students</span></div>
      <div class="hero-stat"><b>${DB.teachers.length}</b><span>Teachers</span></div>
      <div class="hero-stat"><b>${CLASSES.length}</b><span>Classes</span></div>
    </div>
  </section>

  <div class="sec-head"><h2>Fees — December 2026</h2><span class="sub">${pct}% collected</span></div>
  <div class="stat-cards">
    <div class="glass stat-card"><div class="k">Collected</div><div class="v">${rs(mt.collected)}</div><div class="s">This month</div></div>
    <div class="glass stat-card"><div class="k">Due</div><div class="v">${rs(mt.due)}</div><div class="s">${mt.unpaid} challans pending</div></div>
    <div class="glass stat-card"><div class="k">Present Today</div><div class="v">${att.p} / ${DB.students.length}</div><div class="s">4 Dec 2026</div></div>
    <div class="glass stat-card"><div class="k">Pending Admissions</div><div class="v">${pending.length}</div><div class="s">See the Admissions section</div></div>
  </div>
  <div class="glass card-pad" style="margin-top:14px">
    <div class="kv"><span class="k">Today's attendance — 4 Dec 2026</span><span class="v">✅ ${att.p} Present &nbsp; ❌ ${att.a} Absent &nbsp; 🟡 ${att.l} Leave</span></div>
    <div class="bar"><i style="width:${Math.round(att.p / DB.students.length * 100)}%"></i></div>
    <div style="margin-top:14px"><button class="btn btn-gold" data-nav="attendance">Open Daily Attendance</button></div>
  </div>

  <div class="sec-head"><h2>Recent Receipts</h2><span class="sub">December 2026</span></div>
  <div class="glass">
    ${paidFees.map(f => { const s = studentById(f.studentId); if (!s) return '';
      return `<div class="row-item"><div class="avatar" style="background:${avatarColor(s.name)}">${initials(s.name)}</div>
      <div class="grow"><div class="nm">${esc(s.name)}</div><div class="meta">${esc(s.className)} • ${esc(f.receipt || '')} • ${fmtDate(f.paidOn)}</div></div>
      <span class="pill green">${rs(f.paid)}</span></div>`; }).join('') || '<div class="empty">No receipts</div>'}
  </div>

  <div class="sec-head"><h2>Pending Admissions</h2><span class="sub">${pending.length} applications</span></div>
  <div class="glass">
    ${pending.map(a => `<div class="row-item"><div class="avatar" style="background:#7a5a1f">📝</div>
      <div class="grow"><div class="nm">${esc(a.studentName)}</div><div class="meta">${esc(a.appNo)} • ${esc(a.classApplied)} • Father: ${esc(a.fatherName)}</div></div>
      <button class="btn btn-ghost btn-sm" data-open-admission="${a.id}">View</button></div>`).join('') || '<div class="empty">No pending admissions</div>'}
  </div>

  <div class="sec-head"><h2>Notices</h2><span class="sub">Latest</span></div>
  <div class="glass">
    ${DB.notices.slice(0,3).map(n => `<div class="notice-item"><h4>${esc(n.title)}</h4><p>${esc(n.body)}</p><div class="meta">${fmtDate(n.date)} • ${esc(n.audience)}</div></div>`).join('')}
    <div style="padding:14px"><button class="btn btn-ghost btn-block" data-nav="notices">View All Notices</button></div>
  </div>`;
}

/* ================= STUDENTS ================= */
function vStudents(){
  const q = F.q.trim().toLowerCase();
  const list = DB.students.filter(s => !q || s.name.toLowerCase().includes(q) || s.className.toLowerCase().includes(q) || s.rollNo.includes(q) || s.fatherName.toLowerCase().includes(q));
  return `
  <div class="sec-head" style="margin-top:0"><h2>Students (${DB.students.length})</h2><span class="sub">Nursery – Class 10</span></div>
  <div class="searchbar">
    <input class="search-input" id="studentSearch" type="text" placeholder="Search by name, class or roll no…" value="${esc(F.q)}" />
    <button class="btn btn-gold" id="addStudentBtn">+ New Student</button>
  </div>
  <div class="glass">
    ${list.map(s => `<button class="row-item" data-student="${s.id}">
      <div class="avatar" style="background:${avatarColor(s.name)}">${initials(s.name)}</div>
      <div class="grow"><div class="nm">${esc(s.name)}</div><div class="meta">${esc(s.className)} • Roll ${esc(s.rollNo)} • Father: ${esc(s.fatherName)}</div></div>
      <span class="chev">›</span></button>`).join('') || '<div class="empty"><span class="big">🔍</span>No student found</div>'}
  </div>`;
}

function vStudentDetail(id){
  const s = studentById(id);
  if (!s) return '<div class="empty">Student not found</div>';
  const fee = feeFor(id, '2026-12');
  const res = DB.results.find(r => r.studentId === id);
  const msg = `Hello, this is Sunrise School System, I-14 Islamabad. I need information about ${s.name} (${s.className}, Roll ${s.rollNo}). Thank you.`;
  return `
  <button class="btn btn-ghost btn-sm" data-nav="students">← Back to Students List</button>
  <div class="glass card-pad" style="margin-top:14px; text-align:center">
    <div class="avatar" style="background:${avatarColor(s.name)}; width:72px; height:72px; font-size:24px; margin:0 auto 10px">${initials(s.name)}</div>
    <h2 style="margin:0">${esc(s.name)}</h2>
    <p style="color:var(--muted); margin:6px 0 0">${esc(s.className)} • Roll No ${esc(s.rollNo)} • ${esc(s.gender)} • ${esc(s.status)}</p>
  </div>
  <div class="glass card-pad" style="margin-top:14px">
    <div class="kv"><span class="k">Father's name</span><span class="v">${esc(s.fatherName)}</span></div>
    <div class="kv"><span class="k">Father's phone</span><span class="v">${esc(s.phone)}</span></div>
    <div class="kv"><span class="k">Address</span><span class="v">${esc(s.address)}</span></div>
    <div class="kv"><span class="k">Admission date</span><span class="v">${fmtDate(s.admissionDate)}</span></div>
    <div class="kv"><span class="k">December 2026 fee</span><span class="v">${fee ? rs(fee.fee) + ' • ' + feeStatus(fee) + (fee.paid ? ' • Collected ' + rs(fee.paid) : '') : '—'}</span></div>
    ${res ? (() => { const t = resultTotals(res); return `<div class="kv"><span class="k">Mid Term result</span><span class="v">${t.total}/${t.max} (${t.pct.toFixed(1)}%) • Grade ${t.grade}</span></div>`; })() : '<div class="kv"><span class="k">Mid Term result</span><span class="v">Not entered yet</span></div>'}
  </div>
  <div class="grid2" style="margin-top:14px">
    <a class="btn btn-emerald" href="${waLink(s.phone, msg)}" target="_blank" rel="noopener">💬 WhatsApp</a>
    <button class="btn btn-gold" id="editStudentBtn" data-id="${s.id}">✏️ Edit</button>
    ${res ? `<button class="btn btn-ghost" id="printReportBtn" data-id="${s.id}">🖨️ Print Report Card</button>` : ''}
    <button class="btn btn-ghost" id="certBtn" data-id="${s.id}">🏅 Create Certificate</button>
  </div>`;
}

function openStudentForm(editId){
  const s = editId ? studentById(editId) : null;
  openSheet((s ? 'Edit Student' : 'Enrol New Student'),
    `<form id="studentForm">
      <label class="field">Student's name<input type="text" name="name" required value="${esc(s ? s.name : '')}" placeholder="E.g. Ahmed Raza" /></label>
      <div class="form2">
        <label class="field">Father's name<input type="text" name="fatherName" required value="${esc(s ? s.fatherName : '')}" /></label>
        <label class="field">Gender<select name="gender"><option ${s && s.gender==='Male' ? 'selected' : ''}>Male</option><option ${s && s.gender==='Female' ? 'selected' : ''}>Female</option></select></label>
        <label class="field">Class<select name="className">${CLASSES.map(c => `<option ${s && s.className===c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
        <label class="field">Roll No<input type="text" name="rollNo" required value="${esc(s ? s.rollNo : '')}" placeholder="01" /></label>
        <label class="field">Father's phone<input type="tel" name="phone" required value="${esc(s ? s.phone : '')}" placeholder="03xx-xxxxxxx" /></label>
        <label class="field">Admission date<input type="date" name="admissionDate" value="${esc(s ? s.admissionDate : todayISO())}" /></label>
      </div>
      <label class="field">Address<textarea name="address" placeholder="Home address">${esc(s ? s.address : '')}</textarea></label>
      <button class="btn btn-gold btn-block" type="submit">${s ? 'Save' : 'Enrol'}</button>
    </form>`);
  $('#studentForm').addEventListener('submit', async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const data = { name:fd.get('name').trim(), fatherName:fd.get('fatherName').trim(), gender:fd.get('gender'), className:fd.get('className'), rollNo:fd.get('rollNo').trim(), phone:fd.get('phone').trim(), address:fd.get('address').trim(), admissionDate:fd.get('admissionDate') || todayISO(), status:'Active' };
    if (!data.name || !data.fatherName || !data.rollNo || !data.phone) { toast('Please fill in all required fields', true); return; }
    if (s) {
      Object.assign(s, data);
      await sbUpdate('students', unmapStudent(s), { id: s.id });
      toast('Student updated');
    }
    else {
      const id = 'S' + String(DB.students.length + 1).padStart(2,'0') + '-' + Date.now().toString().slice(-4);
      const ns = { id:id, ...data };
      const nf = { id:'F' + id, studentId:id, month:'2026-12', fee:FEE_BY_CLASS[data.className], paid:0, receipt:null, method:null, paidOn:null, txnRef:'' };
      if (await sbInsert('students', unmapStudent(ns))) {
        await sbInsert('fees', unmapFee(nf));
        DB.students.push(ns);
        DB.fees.push(nf);
        DB.attendance['2026-12-04'] = DB.attendance['2026-12-04'] || {};
        toast('New student enrolled');
      } else { return; }
    }
    saveDB(); closeSheet(); render();
  });
}

/* ================= DAILY ATTENDANCE ================= */
function vAttendance(){
  const cls = F.attClass, date = F.attDate;
  const list = DB.students.filter(s => cls === 'All' || s.className === cls);
  const day = DB.attendance[date] || {};
  let p=0,a=0,l=0;
  list.forEach(s => { const st = day[s.id] || 'P'; if (st==='P') p++; else if (st==='A') a++; else l++; });
  const absent = list.filter(s => (day[s.id] || 'P') === 'A');
  return `
  <div class="sec-head" style="margin-top:0"><h2>Daily Attendance</h2><span class="sub">${fmtDate(date)}</span></div>
  <div class="glass card-pad">
    <div class="searchbar" style="margin-bottom:0">
      <select id="attClass" style="flex:1"><option value="All" ${cls==='All' ? 'selected' : ''}>All Classes</option>${CLASSES.map(c => `<option ${cls===c ? 'selected' : ''}>${c}</option>`).join('')}</select>
      <input type="date" id="attDate" value="${esc(date)}" style="flex:1" />
    </div>
    <div class="sum-box">
      <div class="cell"><b style="color:var(--green)">✅ ${p}</b><span>Present</span></div>
      <div class="cell"><b style="color:var(--red)">❌ ${a}</b><span>Absent</span></div>
      <div class="cell"><b style="color:var(--amber)">🟡 ${l}</b><span>Leave</span></div>
    </div>
    <div style="display:flex; gap:8px; flex-wrap:wrap">
      <button class="btn btn-emerald btn-sm" id="markAllP">Mark All Present</button>
      <button class="btn btn-ghost btn-sm" id="markAllA">Mark All Absent</button>
    </div>
  </div>
  <div class="glass card-pad" style="margin-top:14px">
    <div class="sec-head" style="margin:0 0 8px"><h2 style="font-size:17px">Attendance Overview — by Class</h2><span class="sub">${fmtDate(date)}</span></div>
    <div style="overflow-x:auto"><table class="tbl">
      <tr><th>Class</th><th>Present</th><th>Absent</th><th>Leave</th><th>Total</th></tr>
      ${CLASSES.map(c => { const ss = DB.students.filter(x => x.className === c); let cp=0, ca=0, cl=0;
        ss.forEach(x => { const st = day[x.id] || 'P'; if (st==='P') cp++; else if (st==='A') ca++; else cl++; });
        return `<tr><td>${esc(c)}</td><td style="color:var(--green)">✅ ${cp}</td><td style="color:var(--red)">❌ ${ca}</td><td style="color:var(--amber)">🟡 ${cl}</td><td>${ss.length}</td></tr>`; }).join('')}
      <tr><td><b>Total</b></td><td><b style="color:var(--green)">✅ ${p}</b></td><td><b style="color:var(--red)">❌ ${a}</b></td><td><b style="color:var(--amber)">🟡 ${l}</b></td><td><b>${list.length}</b></td></tr>
    </table></div>
  </div>
  <div class="glass" style="margin-top:14px">
    ${list.map(s => { const st = day[s.id] || 'P';
      return `<div class="att-row">
        <div class="avatar" style="background:${avatarColor(s.name)}; width:40px; height:40px; font-size:13px">${initials(s.name)}</div>
        <div class="grow"><div class="nm">${esc(s.name)}</div><div class="meta">${esc(s.className)} • Roll ${esc(s.rollNo)}</div></div>
        <div class="att3">
          <button class="${st==='P' ? 'on-P' : ''}" data-att="${s.id}|P">Present</button>
          <button class="${st==='A' ? 'on-A' : ''}" data-att="${s.id}|A">Absent</button>
          <button class="${st==='L' ? 'on-L' : ''}" data-att="${s.id}|L">Leave</button>
        </div>
        ${st==='A' ? `<a class="btn btn-emerald btn-sm" href="${waLink(s.phone, 'Hello, this is to inform you from Sunrise School System, I-14 Islamabad that your child ' + s.name + ' (' + s.className + ', Roll ' + s.rollNo + ') did not come to school today, ' + fmtDate(date) + '. Please contact the school. Thank you.')}" target="_blank" rel="noopener" title="Send a WhatsApp alert to the parent">📩</a>` : ''}
      </div>`; }).join('') || '<div class="empty">No student in this class</div>'}
  </div>
  ${absent.length ? `<div class="glass card-pad" style="margin-top:14px"><b>Absent students (${absent.length})</b><p style="color:var(--muted); margin:6px 0 12px">Send a WhatsApp alert to each absent student's parent with one tap.</p>
    <a class="btn btn-emerald btn-block" href="${waLink(absent[0].phone, 'Hello, this is to inform you from Sunrise School System that your child ' + absent[0].name + ' did not come to school today. Please contact us.')}" target="_blank" rel="noopener">📩 Send an alert to the first absent student's parent</a></div>` : ''}`;
}

async function setAtt(id, st){
  const date = F.attDate;
  DB.attendance[date] = DB.attendance[date] || {};
  DB.attendance[date][id] = st;
  saveDB(); render();
  await sbUpsert('attendance', [{ student_id:id, att_date:date, status:st }], 'student_id,att_date');
}

/* ================= FEES ================= */
function vFees(){
  const month = F.feeMonth;
  const q = F.feeQ.trim().toLowerCase();
  const mt = monthTotals(month);
  const rows = DB.fees.filter(f => f.month === month).map(f => ({ f:f, s:studentById(f.studentId) })).filter(r => r.s && (!q || r.s.name.toLowerCase().includes(q) || r.s.className.toLowerCase().includes(q) || r.s.rollNo.includes(q)));
  return `
  <div class="sec-head" style="margin-top:0"><h2>Fees — Challans</h2><span class="sub">Session 2026–2027</span></div>
  <div class="stat-cards">
    <div class="glass stat-card"><div class="k">Collected</div><div class="v">${rs(mt.collected)}</div></div>
    <div class="glass stat-card"><div class="k">Due</div><div class="v">${rs(mt.due)}</div><div class="s">${mt.unpaid} challans pending</div></div>
  </div>
  <div class="searchbar" style="margin-top:14px">
    <select id="feeMonth" style="flex:0 0 170px">
      <option value="2026-12" ${month==='2026-12' ? 'selected' : ''}>December 2026</option>
      <option value="2026-11" ${month==='2026-11' ? 'selected' : ''}>November 2026</option>
    </select>
    <input class="search-input" id="feeSearch" type="text" placeholder="Name, class or roll no…" value="${esc(F.feeQ)}" />
  </div>
  <div class="glass">
    ${rows.map(({f,s}) => { const st = feeStatus(f); const due = f.fee - f.paid;
      const pill = st === 'Paid' ? 'green' : st === 'Partial' ? 'amber' : 'red';
      const reminder = `Hello, fee reminder from Sunrise School System, I-14 Islamabad: of ${s.name}'s (${s.className}, Roll ${s.rollNo}) December 2026 fee of ${rs(f.fee)}, ${rs(due)} is still due. Please pay by 10 December. Thank you.`;
      return `<div class="row-item" style="flex-wrap:wrap">
        <div class="avatar" style="background:${avatarColor(s.name)}">${initials(s.name)}</div>
        <div class="grow"><div class="nm">${esc(s.name)}</div><div class="meta">${esc(s.className)} • Roll ${esc(s.rollNo)} • Fee ${rs(f.fee)} • ${f.receipt ? 'Receipt ' + esc(f.receipt) : 'No receipt'}</div></div>
        <span class="pill ${pill}">${st === 'Paid' ? 'Paid' : st === 'Partial' ? 'Partial' : 'Unpaid'}</span>
        <div style="display:flex; gap:8px; width:100%; margin-top:8px">
          <button class="btn btn-gold btn-sm" style="flex:1" data-pay="${f.id}">💰 Record Payment</button>
          ${due > 0 ? `<a class="btn btn-emerald btn-sm" style="flex:1" href="${waLink(s.phone, reminder)}" target="_blank" rel="noopener">📩 Reminder</a>` : `<span class="pill green" style="align-self:center">Paid ${rs(f.paid)}</span>`}
        </div>
      </div>`; }).join('') || '<div class="empty"><span class="big">💰</span>No challan for this month</div>'}
  </div>`;
}

function openPaymentForm(feeId){
  const f = DB.fees.find(x => x.id === feeId);
  const s = studentById(f.studentId);
  const due = f.fee - f.paid;
  openSheet('Record Payment',
    `<p class="sub">${esc(s.name)} • ${esc(s.className)} • Roll ${esc(s.rollNo)} — Fee ${rs(f.fee)}, Paid ${rs(f.paid)}, Due ${rs(due)}</p>
    <form id="payForm">
      <label class="field">Amount (Rs)<input type="number" name="amount" required min="1" max="${due}" value="${due}" /></label>
      <label class="field">Tareeqa<select name="method"><option>JazzCash</option><option>Easypaisa</option><option>Bank</option><option>Cash</option></select></label>
      <label class="field">Transaction Ref (optional)<input type="text" name="txnRef" placeholder="E.g. TXN12345" /></label>
      <label class="field">Date<input type="date" name="paidOn" value="${todayISO()}" /></label>
      <button class="btn btn-gold btn-block" type="submit">Save Payment</button>
    </form>`);
  $('#payForm').addEventListener('submit', async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const amt = Number(fd.get('amount'));
    if (!amt || amt <= 0 || amt > due) { toast('Amount cannot be more than the due amount', true); return; }
    if (!f.receipt) {
      const nums = DB.fees.map(x => x.receipt).filter(Boolean).map(r => Number(r.replace('REC-','')));
      f.receipt = 'REC-' + String((nums.length ? Math.max(...nums) : 0) + 1).padStart(5,'0');
    }
    f.paid += amt; f.method = fd.get('method'); f.txnRef = fd.get('txnRef').trim(); f.paidOn = fd.get('paidOn') || todayISO();
    await sbUpdate('fees', unmapFee(f), { id: f.id });
    saveDB(); closeSheet(); render();
    toast('Payment saved — Receipt ' + f.receipt);
  });
}

/* ================= RESULTS ================= */
function vResults(){
  const cls = F.resClass;
  const list = DB.students.filter(s => s.className === cls);
  return `
  <div class="sec-head" style="margin-top:0"><h2>Results — ${esc(DB.school.term)}</h2><span class="sub">Each subject is out of 100 marks</span></div>
  <div class="glass card-pad">
    <div class="sec-head" style="margin:0 0 12px"><h2 style="font-size:17px">Check Result</h2><span class="sub">Class + Roll No</span></div>
    <div class="searchbar" style="margin-bottom:0">
      <select id="resClass" style="flex:1">${CLASSES.map(c => `<option ${cls===c ? 'selected' : ''}>${c}</option>`).join('')}</select>
      <input type="text" id="resRoll" placeholder="Roll No (e.g. 01)" value="${esc(F.resRoll)}" style="flex:1" />
      <button class="btn btn-gold" id="resCheckBtn">Check</button>
    </div>
    <div id="resCheckOut" style="margin-top:12px"></div>
  </div>
  <div class="sec-head"><h2>${esc(cls)} — Marks</h2><span class="sub">${list.length} students</span></div>
  <div class="glass">
    ${list.map(s => { const r = DB.results.find(x => x.studentId === s.id);
      const t = r ? resultTotals(r) : null;
      return `<div class="row-item">
        <div class="avatar" style="background:${avatarColor(s.name)}">${initials(s.name)}</div>
        <div class="grow"><div class="nm">${esc(s.name)}</div><div class="meta">Roll ${esc(s.rollNo)} • ${t ? t.total + '/' + t.max + ' (' + t.pct.toFixed(1) + '%) • Grade ' + t.grade : 'Result not entered'}</div></div>
        <button class="btn btn-ghost btn-sm" data-marks="${s.id}">${t ? 'Edit Marks' : 'Enter Marks'}</button>
        ${t ? `<button class="btn btn-gold btn-sm" data-report="${s.id}">Report Card</button>` : ''}
      </div>`; }).join('') || '<div class="empty">No student in this class</div>'}
  </div>
  <p style="color:var(--muted); font-size:13px; margin-top:12px">Grades: A+ 90%+, A 80%+, B 70%+, C 60%+, otherwise F.</p>`;
}

function openMarksForm(studentId){
  const s = studentById(studentId);
  const existing = DB.results.find(r => r.studentId === studentId);
  const subs = subjectsFor(s.className);
  openSheet('Enter Marks — ' + s.name,
    `<p class="sub">${esc(s.className)} • Roll ${esc(s.rollNo)} • ${esc(DB.school.term)} • Each subject is out of 100 marks</p>
    <form id="marksForm"><div class="marks-grid">
      ${subs.map(sub => `<label class="field">${esc(sub)}<input type="number" name="${esc(sub)}" min="0" max="100" required value="${existing ? (existing.subjects[sub] ?? '') : ''}" placeholder="0–100" /></label>`).join('')}
    </div><button class="btn btn-gold btn-block" type="submit">Save Result</button></form>`);
  $('#marksForm').addEventListener('submit', async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const subjects = {};
    for (const sub of subs) { const v = Number(fd.get(sub)); if (isNaN(v) || v < 0 || v > 100) { toast(sub + ' marks must be between 0 and 100', true); return; } subjects[sub] = v; }
    if (existing) { existing.subjects = subjects; await sbUpsert('results', [unmapResult(existing)], 'student_id,term'); }
    else { const nr = { id:'R' + String(DB.results.length + 1).padStart(2,'0') + '-' + Date.now().toString().slice(-4), studentId:studentId, term:DB.school.term, subjects:subjects }; if (await sbInsert('results', unmapResult(nr))) DB.results.push(nr); else return; }
    saveDB(); closeSheet(); render();
    const t = resultTotals({ subjects:subjects });
    toast('Result saved — ' + t.pct.toFixed(1) + '% • Grade ' + t.grade);
  });
}

function reportCardHTML(studentId){
  const s = studentById(studentId);
  const r = DB.results.find(x => x.studentId === studentId);
  if (!s || !r) return '';
  const t = resultTotals(r);
  const rows = Object.entries(r.subjects).map(([sub, m]) => `<tr><td>${esc(sub)}</td><td>100</td><td>${m}</td><td>${gradeOf(m)}</td></tr>`).join('');
  return `<div class="doc">
    <div class="doc-head"><h2>Sunrise School System</h2><p>I-14, Islamabad • Principal: Nouman Asif • Session 2026–2027</p></div>
    <h3 class="doctitle">Report Card — ${esc(r.term)}</h3>
    <table><tr><td><b>Name:</b> ${esc(s.name)}</td><td><b>Class:</b> ${esc(s.className)}</td></tr>
    <tr><td><b>Father:</b> ${esc(s.fatherName)}</td><td><b>Roll No:</b> ${esc(s.rollNo)}</td></tr></table>
    <table><tr><th>Subject</th><th>Total Marks</th><th>Marks</th><th>Grade</th></tr>${rows}
    <tr><td><b>Total</b></td><td><b>${t.max}</b></td><td><b>${t.total}</b></td><td><b>${t.grade}</b></td></tr></table>
    <p><b>Percentage:</b> ${t.pct.toFixed(1)}% &nbsp; • &nbsp; <b>Grade:</b> ${t.grade} &nbsp; • &nbsp; <b>Result:</b> ${t.grade === 'F' ? 'Fail' : 'Pass'}</p>
    <div class="sig"><div>Class Teacher</div><div>Principal<br/>Nouman Asif</div></div>
  </div>`;
}

function checkResult(cls, roll){
  const s = DB.students.find(x => x.className === cls && x.rollNo === String(roll).trim().padStart(2,'0'));
  const out = $('#resCheckOut') || $('#webResOut');
  if (!out) return;
  if (!s) { out.innerHTML = '<div class="empty">No student found for this class and roll number</div>'; return; }
  const r = DB.results.find(x => x.studentId === s.id);
  if (!r) { out.innerHTML = '<div class="empty">' + esc(s.name) + ' (' + esc(cls) + ', Roll ' + esc(s.rollNo) + ') — result not entered yet.</div>'; return; }
  const t = resultTotals(r);
  out.innerHTML = `<div class="glass card-pad"><b>${esc(s.name)}</b> • ${esc(cls)} • Roll ${esc(s.rollNo)}<br/>Total: <b>${t.total}/${t.max}</b> • Percentage: <b>${t.pct.toFixed(1)}%</b> • Grade: <b>${t.grade}</b><div style="margin-top:12px"><button class="btn btn-gold btn-sm" data-report="${s.id}">View / Print Report Card</button></div></div>`;
}

/* ================= ADMISSIONS ================= */
function vAdmissions(){
  const admOrder = { Pending:0, Approved:1, Enrolled:2, Rejected:3 };
  const list = DB.admissions.filter(a => F.admStatus === 'All' || a.status === F.admStatus)
    .slice().sort((a,b) => (admOrder[a.status] - admOrder[b.status]) || String(b.date || '').localeCompare(String(a.date || '')));
  return `
  <div class="sec-head" style="margin-top:0"><h2>Admissions — Applications (${DB.admissions.length})</h2><span class="sub">Session 2026–2027</span></div>
  <div class="glass card-pad">
    <div class="sec-head" style="margin:0 0 12px"><h2 style="font-size:17px">New Admission Form</h2><span class="sub">Application No. will be generated automatically</span></div>
    <form id="admForm">
      <div class="form2">
        <label class="field">Child's name<input type="text" name="studentName" required placeholder="E.g. Emaan Fatima" /></label>
        <label class="field">Father's name<input type="text" name="fatherName" required /></label>
        <label class="field">Gender<select name="gender"><option>Male</option><option>Female</option></select></label>
        <label class="field">Class (applying for)<select name="classApplied">${CLASSES.map(c => `<option>${c}</option>`).join('')}</select></label>
        <label class="field">Father's phone<input type="tel" name="phone" required placeholder="03xx-xxxxxxx" /></label>
        <label class="field">Parent email<input type="email" name="parentEmail" placeholder="parent@email.com" /></label>
        <label class="field">Previous school<input type="text" name="prevSchool" placeholder="If any" /></label>
      </div>
      <label class="field">Address<textarea name="address" placeholder="Home address"></textarea></label>
      <button class="btn btn-gold btn-block" type="submit">Submit Application</button>
    </form>
  </div>
  <div class="sec-head"><h2>Applications</h2>
    <select id="admStatus" style="max-width:170px"><option value="All">All</option>${['Pending','Approved','Enrolled','Rejected'].map(x => `<option ${F.admStatus===x ? 'selected' : ''}>${x}</option>`).join('')}</select>
  </div>
  <div class="glass">
    ${list.map(a => { const pill = a.status === 'Approved' || a.status === 'Enrolled' ? 'green' : a.status === 'Pending' ? 'amber' : 'red';
      return `<div class="row-item" style="flex-wrap:wrap">
        <div class="avatar" style="background:#7a5a1f">📝</div>
        <div class="grow"><div class="nm">${esc(a.studentName)}</div><div class="meta">${esc(a.appNo)} • ${esc(a.classApplied)} • Father: ${esc(a.fatherName)} • ${esc(a.phone)}${a.parentEmail ? ' • ' + esc(a.parentEmail) : ''} • ${fmtDate(a.date)}</div></div>
        <span class="pill ${pill}">${esc(a.status)}</span>
        <div style="display:flex; gap:8px; width:100%; margin-top:8px">
          <button class="btn btn-ghost btn-sm" style="flex:1" data-open-admission="${a.id}">Details</button>
          ${a.status === 'Pending' || a.status === 'Approved' ? `<button class="btn btn-emerald btn-sm" style="flex:1" data-approve-adm="${a.id}">✅ Approve</button>` : ''}
          ${a.status === 'Pending' ? `<button class="btn btn-ghost btn-sm" style="flex:1" data-reject-adm="${a.id}">❌ Reject</button>` : ''}
        </div>
      </div>`; }).join('') || '<div class="empty">No applications</div>'}
  </div>`;
}

function openAdmissionDetail(id){
  const a = DB.admissions.find(x => x.id === id);
  if (!a) return;
  openSheet('Application ' + a.appNo,
    `<div class="kv"><span class="k">Child's name</span><span class="v">${esc(a.studentName)}</span></div>
    <div class="kv"><span class="k">Father</span><span class="v">${esc(a.fatherName)}</span></div>
    <div class="kv"><span class="k">Gender</span><span class="v">${esc(a.gender)}</span></div>
    <div class="kv"><span class="k">Class</span><span class="v">${esc(a.classApplied)}</span></div>
    <div class="kv"><span class="k">Phone</span><span class="v">${esc(a.phone)}</span></div>
    <div class="kv"><span class="k">Parent email</span><span class="v">${esc(a.parentEmail || '—')}</span></div>
    <div class="kv"><span class="k">Previous school</span><span class="v">${esc(a.prevSchool)}</span></div>
    <div class="kv"><span class="k">Address</span><span class="v">${esc(a.address)}</span></div>
    <div class="kv"><span class="k">Status</span><span class="v">${esc(a.status)}</span></div>
    <div style="margin-top:16px; display:flex; gap:8px; flex-wrap:wrap">
      ${a.status === 'Pending' || a.status === 'Approved' ? `<button class="btn btn-emerald" data-approve-adm="${a.id}">✅ Approve — Enrol as Student</button>` : ''}
      <a class="btn btn-ghost" href="${waLink(a.phone, 'Hello, this is to inform you from Sunrise School System, I-14 Islamabad that the admission application ' + a.appNo + ' for ' + a.studentName + ' is: ' + a.status + '. Thank you.')}" target="_blank" rel="noopener">💬 WhatsApp</a>
      ${a.parentEmail ? `<a class="btn btn-ghost" href="mailto:${encodeURIComponent(a.parentEmail)}?subject=${encodeURIComponent('Admission ' + a.appNo + ' — ' + a.studentName)}&body=${encodeURIComponent('Hello,\n\nThis is to inform you from Sunrise School System, I-14 Islamabad that the admission application ' + a.appNo + ' for ' + a.studentName + ' is: ' + a.status + '.\n\nThank you.')}">✉️ Email</a>` : ''}
    </div>`);
}

async function approveAdmission(id){
  const a = DB.admissions.find(x => x.id === id);
  if (!a) return;
  const sameClass = DB.students.filter(s => s.className === a.classApplied);
  const nextRoll = String(sameClass.length + 1).padStart(2,'0');
  const nid = 'S' + String(DB.students.length + 1).padStart(2,'0') + '-' + Date.now().toString().slice(-4);
  const ns = { id:nid, name:a.studentName, fatherName:a.fatherName, gender:a.gender, className:a.classApplied, rollNo:nextRoll, phone:a.phone, parentEmail:a.parentEmail || '', address:a.address, admissionDate:todayISO(), status:'Active' };
  const nf = { id:'F' + nid, studentId:nid, month:'2026-12', fee:FEE_BY_CLASS[a.classApplied], paid:0, receipt:null, method:null, paidOn:null, txnRef:'' };
  if (!await sbInsert('students', unmapStudent(ns))) return;
  await sbInsert('fees', unmapFee(nf));
  a.status = 'Enrolled';
  await sbUpdate('admissions', { status:'Enrolled', decided_at:new Date().toISOString() }, { id: a.id });
  DB.students.push(ns);
  DB.fees.push(nf);
  saveDB(); closeSheet(); render();
  toast(a.studentName + ' enrolled — ' + a.classApplied + ', Roll ' + nextRoll);
}
// Decline asks for a reason and saves it as decision_note.
function openRejectAdmission(id){
  const a = DB.admissions.find(x => x.id === id);
  if (!a) return;
  openSheet('Decline Application ' + a.appNo,
    `<p class="sub">${esc(a.studentName)} • ${esc(a.classApplied)} • Father: ${esc(a.fatherName)}</p>
    <form id="rejectAdmForm">
      <label class="field">Reason for declining (saved with the application)<textarea name="reason" required placeholder="E.g. Class is full for this session"></textarea></label>
      <button class="btn btn-gold btn-block" type="submit">Decline Application</button>
    </form>`);
  $('#rejectAdmForm').addEventListener('submit', async e => {
    e.preventDefault();
    const reason = new FormData(e.target).get('reason').trim();
    if (!reason) { toast('Please write a reason', true); return; }
    a.status = 'Rejected'; a.decisionNote = reason;
    await sbUpdate('admissions', { status:'Rejected', decision_note:reason, decided_at:new Date().toISOString() }, { id: a.id });
    saveDB(); closeSheet(); render(); toast('Application rejected');
  });
}

/* ================= CERTIFICATE REQUESTS (Stage 2 inbox) ================= */
function vCertRequests(){
  const order = { pending:0, approved:1, rejected:2, delivered:3 };
  const list = (DB.certRequests || []).filter(c => F.certStatus === 'All' || c.status === F.certStatus)
    .slice().sort((a,b) => (order[a.status] - order[b.status]) || String(b.requestedAt || '').localeCompare(String(a.requestedAt || '')));
  return `
  <div class="sec-head" style="margin-top:0"><h2>Certificate Requests (${(DB.certRequests || []).length})</h2><span class="sub">Parent requests — Pending first</span></div>
  <div class="sec-head"><h2>Requests</h2>
    <select id="certStatus" style="max-width:170px"><option value="All">All</option>${['pending','approved','rejected','delivered'].map(x => `<option value="${x}" ${F.certStatus===x ? 'selected' : ''}>${x[0].toUpperCase() + x.slice(1)}</option>`).join('')}</select>
  </div>
  <div class="glass">
    ${list.map(c => { const pill = c.status === 'approved' || c.status === 'delivered' ? 'green' : c.status === 'pending' ? 'amber' : 'red';
      return `<div class="row-item" style="flex-wrap:wrap">
        <div class="avatar" style="background:#1d7a52">📄</div>
        <div class="grow"><div class="nm">${esc(c.studentName)} — ${esc(CERT_TYPE_LABEL[c.requestType] || c.requestType)}</div><div class="meta">Roll ${esc(c.rollNo || '—')} • Parent: ${esc(c.parentName || '—')} • ${esc(c.parentPhone || '')}${c.parentEmail ? ' • ' + esc(c.parentEmail) : ''} • ${fmtDate((c.requestedAt || '').slice(0,10))}</div>${c.decisionNote ? `<div class="meta">Note: ${esc(c.decisionNote)}</div>` : ''}</div>
        <span class="pill ${pill}">${esc(c.status)}</span>
        <div style="display:flex; gap:8px; width:100%; margin-top:8px">
          <button class="btn btn-ghost btn-sm" style="flex:1" data-open-certreq="${c.id}">Details</button>
          ${c.status === 'pending' ? `<button class="btn btn-emerald btn-sm" style="flex:1" data-approve-cert="${c.id}">✅ Approve</button>` : ''}
          ${c.status === 'pending' ? `<button class="btn btn-ghost btn-sm" style="flex:1" data-reject-cert="${c.id}">❌ Decline</button>` : ''}
          ${c.status === 'approved' && c.documentUrl ? `<a class="btn btn-gold btn-sm" style="flex:1; text-align:center" href="${esc(c.documentUrl)}" target="_blank" rel="noopener">📥 Download PDF</a>` : ''}
          ${c.status === 'approved' && !c.documentUrl ? `<button class="btn btn-gold btn-sm" style="flex:1" data-generate-cert="${c.id}">🔄 Generate PDF</button>` : ''}
        </div>
      </div>`; }).join('') || '<div class="empty">No certificate requests yet</div>'}
  </div>
  <p style="color:var(--muted); font-size:13px; margin-top:12px">Approving generates the certificate PDF automatically and stores its link here — the parent downloads it from the public site's status check.</p>`;
}
function openCertReqDetail(id){
  const c = (DB.certRequests || []).find(x => x.id === id);
  if (!c) return;
  openSheet('Certificate Request — ' + (CERT_TYPE_LABEL[c.requestType] || c.requestType),
    `<div class="kv"><span class="k">Student</span><span class="v">${esc(c.studentName)}</span></div>
    <div class="kv"><span class="k">Roll No</span><span class="v">${esc(c.rollNo || '—')}</span></div>
    <div class="kv"><span class="k">Request</span><span class="v">${esc(CERT_TYPE_LABEL[c.requestType] || c.requestType)}</span></div>
    <div class="kv"><span class="k">Parent</span><span class="v">${esc(c.parentName || '—')}</span></div>
    <div class="kv"><span class="k">Parent phone</span><span class="v">${esc(c.parentPhone || '—')}</span></div>
    <div class="kv"><span class="k">Parent email</span><span class="v">${esc(c.parentEmail || '—')}</span></div>
    <div class="kv"><span class="k">Requested</span><span class="v">${fmtDate((c.requestedAt || '').slice(0,10))}</span></div>
    <div class="kv"><span class="k">Status</span><span class="v">${esc(c.status)}</span></div>
    ${c.decisionNote ? `<div class="kv"><span class="k">Decision note</span><span class="v">${esc(c.decisionNote)}</span></div>` : ''}
    <div style="margin-top:16px; display:flex; gap:8px; flex-wrap:wrap">
      ${c.status === 'pending' ? `<button class="btn btn-emerald" data-approve-cert="${c.id}">✅ Approve</button>` : ''}
      ${c.status === 'approved' && c.documentUrl ? `<a class="btn btn-gold" href="${esc(c.documentUrl)}" target="_blank" rel="noopener">📥 Download Certificate (PDF)</a>` : ''}
      ${c.status === 'approved' && !c.documentUrl ? `<button class="btn btn-gold" data-generate-cert="${c.id}">🔄 Generate PDF</button>` : ''}
      ${c.parentPhone ? `<a class="btn btn-ghost" href="${waLink(c.parentPhone, 'Hello, this is to inform you from Sunrise School System, I-14 Islamabad that the certificate request for ' + c.studentName + ' (' + (CERT_TYPE_LABEL[c.requestType] || c.requestType) + ') is: ' + c.status + '. Thank you.')}" target="_blank" rel="noopener">💬 WhatsApp</a>` : ''}
      ${c.parentEmail ? `<a class="btn btn-ghost" href="mailto:${encodeURIComponent(c.parentEmail)}?subject=${encodeURIComponent('Certificate request — ' + c.studentName)}&body=${encodeURIComponent('Hello,\n\nThis is to inform you from Sunrise School System, I-14 Islamabad that the certificate request for ' + c.studentName + ' (' + (CERT_TYPE_LABEL[c.requestType] || c.requestType) + ') is: ' + c.status + '.\n\nThank you.')}">✉️ Email</a>` : ''}
    </div>`);
}
/* ================= CERTIFICATE PDF (Stage 5) ================= */
// Generates a real PDF certificate with jsPDF (vendored, no CDN) and uploads
// it to the public 'certificates' Storage bucket. The public URL is stored
// in certificate_requests.document_url so the parent can download it from
// the public site's status check.
function certNumber(c){
  return 'SUN-2026-' + String(c.id || '').replace(/-/g, '').slice(0, 8).toUpperCase();
}
function buildCertPDF(c){
  const s = studentById(c.studentId) || { name:c.studentName, fatherName:'', gender:'', className:'', rollNo:c.rollNo || '', admissionDate:'', address:'' };
  const school = (DB.school || {});
  const doc = new window.jspdf.jsPDF({ unit:'pt', format:'a4' });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const cx = W / 2;
  let y = 64;
  // Border
  doc.setDrawColor(15, 61, 46); doc.setLineWidth(2);
  doc.rect(28, 28, W - 56, H - 56);
  doc.setLineWidth(0.5); doc.rect(34, 34, W - 68, H - 68);
  // Header
  doc.setFont('times', 'bold'); doc.setFontSize(26); doc.setTextColor(15, 61, 46);
  doc.text(school.name || 'Sunrise School System', cx, y, { align:'center' });
  y += 22;
  doc.setFont('helvetica', 'normal'); doc.setFontSize(11); doc.setTextColor(80, 80, 80);
  doc.text((school.address || 'I-14, Islamabad') + '  •  Principal: ' + (school.principal || 'Nouman Asif') + '  •  Session ' + (school.session || '2026–2027'), cx, y, { align:'center' });
  y += 14;
  doc.setDrawColor(180, 140, 40); doc.setLineWidth(1.5); doc.line(60, y, W - 60, y);
  y += 44;
  // Title
  doc.setFont('times', 'bold'); doc.setFontSize(22); doc.setTextColor(30, 30, 30);
  doc.text(CERT_TYPE_LABEL[c.requestType] || 'Certificate', cx, y, { align:'center' });
  y += 26;
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(110, 110, 110);
  doc.text('Certificate No: ' + certNumber(c) + '    •    Date of Issue: ' + fmtDate(todayISO()), cx, y, { align:'center' });
  y += 40;
  // Body
  doc.setFont('times', 'normal'); doc.setFontSize(13); doc.setTextColor(30, 30, 30);
  const sonDaughter = s.gender === 'Female' ? 'daughter' : 'son';
  const lines = doc.splitTextToSize(
    'This is to certify that ' + s.name + ', ' + sonDaughter + ' of ' + (s.fatherName || '—') + ', a student of ' + (s.className || '—') + ' (Roll No ' + (s.rollNo || c.rollNo || '—') + ') at Sunrise School System, I-14 Islamabad, ' +
    (c.requestType === 'character_certificate'
      ? 'has remained a student of good character. During their time at the school, their conduct and behaviour remained excellent. This certificate is issued on their request.'
      : c.requestType === 'leaving_certificate'
      ? 'is leaving our school. Admission date: ' + fmtDate(s.admissionDate) + '. This certificate is issued on their request.'
      : 'has appeared in the ' + (school.term || 'Mid Term Exam 2026') + '. The result is shown below.'),
    W - 140);
  doc.text(lines, 70, y);
  y += lines.length * 20 + 18;
  // Result table (result_card only, when marks exist)
  if (c.requestType === 'result_card') {
    const res = (DB.results || []).find(r => r.studentId === s.id);
    if (res && res.subjects && Object.keys(res.subjects).length) {
      const entries = Object.entries(res.subjects);
      const total = entries.reduce((a, [, v]) => a + Number(v || 0), 0);
      const pct = total / (entries.length * 100) * 100;
      const grade = pct >= 80 ? 'A' : pct >= 70 ? 'B' : pct >= 60 ? 'C' : pct >= 50 ? 'D' : 'F';
      doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(30, 30, 30);
      doc.text('Subject', 90, y); doc.text('Marks (out of 100)', W - 190, y);
      y += 6; doc.setDrawColor(200, 200, 200); doc.setLineWidth(0.5); doc.line(70, y, W - 70, y); y += 18;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(12);
      entries.forEach(([sub, marks]) => { doc.text(sub, 90, y); doc.text(String(marks), W - 190, y); y += 18; });
      doc.setDrawColor(200, 200, 200); doc.line(70, y, W - 70, y); y += 18;
      doc.setFont('helvetica', 'bold');
      doc.text('Total: ' + total + ' / ' + (entries.length * 100) + '    •    ' + pct.toFixed(1) + '%    •    Grade ' + grade, 70, y);
      y += 30;
    } else {
      doc.setFont('helvetica', 'italic'); doc.setFontSize(12); doc.setTextColor(90, 90, 90);
      doc.text('No marks recorded for this student yet.', 70, y);
      y += 30;
    }
  }
  // Signatures
  y = Math.max(y, 560);
  doc.setDrawColor(30, 30, 30); doc.setLineWidth(0.75);
  doc.line(70, y + 24, 190, y + 24);
  doc.line(W - 190, y + 24, W - 70, y + 24);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(12); doc.setTextColor(30, 30, 30);
  doc.text('Class Teacher', 90, y + 42);
  doc.text('Principal', W - 170, y + 42);
  doc.setFont('helvetica', 'bold');
  doc.text(school.principal || 'Nouman Asif', W - 170, y + 58);
  // Footer
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(130, 130, 130);
  doc.text('This is a computer-generated certificate from Sunrise School System, I-14 Islamabad.', cx, H - 52, { align:'center' });
  return doc;
}
async function uploadCertPDF(c){
  if (!window.jspdf) { toast('PDF library not loaded — cannot generate the certificate', true); return null; }
  try {
    const doc = buildCertPDF(c);
    const blob = doc.output('blob');
    const path = 'cert-' + c.id + '.pdf';
    const { error } = await sb.storage.from('certificates').upload(path, blob, { contentType:'application/pdf', upsert:true });
    if (error) throw new Error(error.message);
    const { data } = sb.storage.from('certificates').getPublicUrl(path);
    const url = data.publicUrl;
    await sbUpdate('certificate_requests', { document_url:url }, { id:c.id });
    c.documentUrl = url; saveDB();
    return url;
  } catch (e) {
    toast('PDF upload failed: ' + e.message, true);
    return null;
  }
}
async function regenerateCertPDF(id){
  const c = (DB.certRequests || []).find(x => x.id === id);
  if (!c) return;
  toast('Generating certificate PDF…');
  const url = await uploadCertPDF(c);
  if (url) { render(); toast('Certificate PDF ready — the parent can download it'); }
  else { render(); }
}
async function approveCertReq(id, note){
  const c = (DB.certRequests || []).find(x => x.id === id);
  if (!c) return;
  c.status = 'approved'; if (note) c.decisionNote = note;
  await sbUpdate('certificate_requests', { status:'approved', decided_at:new Date().toISOString(), decision_note:note || null }, { id: c.id });
  saveDB(); closeSheet(); render();
  toast('Certificate request approved — generating PDF…');
  const url = await uploadCertPDF(c);
  if (url) { render(); toast('Certificate approved — PDF ready for the parent'); }
  else { render(); toast('Approved, but the PDF could not be generated — use "Generate PDF" to retry', true); }
}
function openRejectCertReq(id){
  const c = (DB.certRequests || []).find(x => x.id === id);
  if (!c) return;
  openSheet('Decline Certificate Request',
    `<p class="sub">${esc(c.studentName)} • ${esc(CERT_TYPE_LABEL[c.requestType] || c.requestType)}</p>
    <form id="rejectCertForm">
      <label class="field">Reason for declining (saved with the request)<textarea name="reason" required placeholder="E.g. Fee dues are pending"></textarea></label>
      <button class="btn btn-gold btn-block" type="submit">Decline Request</button>
    </form>`);
  $('#rejectCertForm').addEventListener('submit', async e => {
    e.preventDefault();
    const reason = new FormData(e.target).get('reason').trim();
    if (!reason) { toast('Please write a reason', true); return; }
    c.status = 'rejected'; c.decisionNote = reason;
    await sbUpdate('certificate_requests', { status:'rejected', decision_note:reason, decided_at:new Date().toISOString() }, { id: c.id });
    saveDB(); closeSheet(); render(); toast('Certificate request declined');
  });
}

/* ================= NOTICES ================= */
function vNotices(){
  return `
  <div class="sec-head" style="margin-top:0"><h2>Notices (${DB.notices.length})</h2><span class="sub">School news</span></div>
  <div class="glass card-pad">
    <div class="sec-head" style="margin:0 0 12px"><h2 style="font-size:17px">New Notice</h2></div>
    <form id="noticeForm">
      <label class="field">Title<input type="text" name="title" required placeholder="Notice title" /></label>
      <label class="field">Details<textarea name="body" required placeholder="Write the notice details…"></textarea></label>
      <div class="searchbar" style="margin-bottom:0">
        <select name="audience" style="flex:1"><option>All</option><option>Parents</option><option>Teachers</option></select>
        <button class="btn btn-gold" type="submit">Post Notice</button>
      </div>
    </form>
  </div>
  <div class="glass" style="margin-top:14px">
    ${DB.notices.map(n => `<div class="notice-item"><h4>${esc(n.title)}</h4><p>${esc(n.body)}</p><div class="meta">${fmtDate(n.date)} • ${esc(n.audience)}</div></div>`).join('')}
  </div>`;
}

/* ================= TEACHERS ================= */
function vTeachers(){
  const isPrincipal = mode === 'Principal';
  return `
  <div class="sec-head" style="margin-top:0"><h2>Teachers (${DB.teachers.length})</h2><span class="sub">${isPrincipal ? 'Principal mode — salary is visible' : 'Teacher mode — salary is hidden'}</span></div>
  <div class="glass">
    ${DB.teachers.map(t => `<div class="row-item" style="flex-wrap:wrap">
      <div class="avatar" style="background:${avatarColor(t.name)}">${initials(t.name)}</div>
      <div class="grow"><div class="nm">${esc(t.name)}</div><div class="meta">${esc(t.subject)} • ${esc(t.classAssigned)} • ${esc(t.qualification)}</div>
      <div class="meta">📞 ${esc(t.phone)} • Joining: ${fmtDate(t.joiningDate)}</div></div>
      <span class="pill gold">${isPrincipal ? rs(t.salary) + ' / month' : 'Salary — visible in Principal mode'}</span>
      <div style="width:100%; margin-top:6px"><a class="btn btn-emerald btn-sm" href="${waLink(t.phone, 'Hello ' + t.name + ', this is a message from Sunrise School System.')}" target="_blank" rel="noopener">💬 WhatsApp</a></div>
    </div>`).join('')}
  </div>`;
}

/* ================= CERTIFICATES ================= */
function certHTML(kind, s){
  const isChar = kind === 'Character';
  return `<div class="doc">
    <div class="doc-head"><h2>Sunrise School System</h2><p>I-14, Islamabad • Principal: Nouman Asif • Session 2026–2027</p></div>
    <h3 class="doctitle">${isChar ? 'Character Certificate' : 'Leaving Certificate'}</h3>
    <p>This is to certify that <b>${esc(s.name)}</b> ${s.gender === 'Female' ? 'daughter' : 'son'} <b>${esc(s.fatherName)}</b>, ${esc(s.className)} (Roll No ${esc(s.rollNo)}) ${isChar ? 'is a student of our school' : 'is leaving our school'}.</p>
    ${isChar
      ? `<p>During their time at the school, their conduct and behaviour remained excellent. This certificate is issued on their request.</p>`
      : `<p>Admission date: ${fmtDate(s.admissionDate)} • Address: ${esc(s.address)} • Date of leaving: ${fmtDate(todayISO())}.</p>`}
    <p>Date: ${fmtDate(todayISO())}</p>
    <div class="sig"><div>Class Teacher</div><div>Principal<br/>Nouman Asif</div></div>
  </div>`;
}
function vCertificates(){
  const s = certStudentId ? studentById(certStudentId) : null;
  return `
  <div class="sec-head" style="margin-top:0"><h2>Certificates</h2><span class="sub">Printable</span></div>
  <div class="glass card-pad">
    <label class="field">Select a student
      <select id="certStudent"><option value="">— Select —</option>${DB.students.map(x => `<option value="${x.id}" ${certStudentId===x.id ? 'selected' : ''}>${esc(x.name)} — ${esc(x.className)} (Roll ${esc(x.rollNo)})</option>`).join('')}</select>
    </label>
    ${s ? `<div style="display:flex; gap:8px; flex-wrap:wrap">
      <button class="btn btn-gold" id="charCertBtn">🏅 Character Certificate</button>
      <button class="btn btn-emerald" id="leaveCertBtn">📜 Leaving Certificate</button>
    </div><div id="certOut" style="margin-top:16px"></div>` : '<p style="color:var(--muted)">Select a student first, then create a certificate.</p>'}
  </div>`;
}

/* ================= WEBSITE ================= */
function vWebsite(){
  const tab = F.webTab;
  const tabs = [['home','Home'],['about','About'],['academics','Academics'],['admissions','Admissions'],['contact','Contact'],['result','Result Check']];
  let body = '';
  if (tab === 'home') body = `
    <div class="web-hero"><h1>Sunrise School System</h1><p>☀️ Towards a bright future — I-14, Islamabad</p><p>Nursery to Class 10 • Session 2026–2027 • Mid Term Exam 2026</p>
    <div style="margin-top:16px; display:flex; gap:8px; justify-content:center; flex-wrap:wrap">
      <button class="btn btn-gold" data-webtab="admissions">Apply for Admission</button>
      <button class="btn btn-ghost" data-webtab="result" style="color:#f2ecd9; border-color:rgba(255,255,255,.4)">Check Result</button>
    </div></div>
    <div class="stat-cards" style="margin-top:14px">
      <div class="glass stat-card"><div class="k">Students</div><div class="v">${DB.students.length}</div></div>
      <div class="glass stat-card"><div class="k">Teachers</div><div class="v">${DB.teachers.length}</div></div>
      <div class="glass stat-card"><div class="k">Classes</div><div class="v">${CLASSES.length}</div></div>
      <div class="glass stat-card"><div class="k">Session</div><div class="v" style="font-size:20px">2026–27</div></div>
    </div>
    <div class="sec-head"><h2>Latest Notices</h2></div>
    <div class="glass">${DB.notices.slice(0,3).map(n => `<div class="notice-item"><h4>${esc(n.title)}</h4><p>${esc(n.body)}</p><div class="meta">${fmtDate(n.date)}</div></div>`).join('')}</div>`;
  else if (tab === 'about') body = `
    <div class="glass card-pad"><h2 style="margin-top:0">About Us</h2>
    <p>Sunrise School System is an excellent educational institution located in I-14, Islamabad. Our aim is to give every child a good education, good character and a bright future.</p>
    <div class="kv"><span class="k">Principal</span><span class="v">Nouman Asif</span></div>
    <div class="kv"><span class="k">Address</span><span class="v">I-14, Islamabad</span></div>
    <div class="kv"><span class="k">Session</span><span class="v">2026–2027</span></div>
    <div class="kv"><span class="k">Classes</span><span class="v">Nursery – Class 10</span></div>
    <div class="kv"><span class="k">Term</span><span class="v">Mid Term Exam 2026</span></div></div>`;
  else if (tab === 'academics') body = `
    <div class="glass card-pad"><h2 style="margin-top:0">Academics</h2><p>From Nursery to Class 10 — English, Urdu, Maths, Science, Islamiyat and Pakistan Studies.</p></div>
    <div class="glass" style="margin-top:14px">${CLASSES.map(c => { const n = DB.students.filter(s => s.className === c).length; const t = DB.teachers.find(x => x.classAssigned === c) || DB.teachers.find(x => x.classAssigned.includes(c));
      return `<div class="row-item"><div class="avatar" style="background:#1d7a52">📚</div><div class="grow"><div class="nm">${esc(c)}</div><div class="meta">${n} students • ${t ? esc(t.name) + ' (' + esc(t.subject) + ')' : 'Class teacher'}</div></div></div>`; }).join('')}</div>`;
  else if (tab === 'admissions') body = `
    <div class="glass card-pad"><h2 style="margin-top:0">Admissions — Session 2026–2027</h2>
    <p>Admissions are open! Apply for Nursery to Class 10. Fill in the form — you will get an Application No. right away.</p>
    <button class="btn btn-gold btn-block" data-nav="admissions">Fill Admission Form</button>
    <div class="kv" style="margin-top:14px"><span class="k">School</span><span class="v">I-14, Islamabad</span></div>
    <div class="kv"><span class="k">Principal</span><span class="v">Nouman Asif</span></div>
    <div class="kv"><span class="k">Applications so far</span><span class="v">${DB.admissions.length}</span></div></div>`;
  else if (tab === 'contact') body = `
    <div class="glass card-pad"><h2 style="margin-top:0">Contact Us</h2>
    <div class="kv"><span class="k">School</span><span class="v">Sunrise School System</span></div>
    <div class="kv"><span class="k">Address</span><span class="v">I-14, Islamabad</span></div>
    <div class="kv"><span class="k">Principal</span><span class="v">Nouman Asif</span></div>
    <div class="kv"><span class="k">Session</span><span class="v">2026–2027</span></div>
    <p style="color:var(--muted)">School timings: 8:30 AM – 1:30 PM (winter timings). For admissions or fees, please contact the school office.</p>
    <a class="btn btn-emerald btn-block" href="${waLink('03001234567', 'Hello, I would like to contact Sunrise School System.')}" target="_blank" rel="noopener">💬 Contact on WhatsApp</a></div>`;
  else body = `
    <div class="glass card-pad"><h2 style="margin-top:0">Result Check — Mid Term Exam 2026</h2>
    <p style="color:var(--muted)">Check your result using your class and roll number.</p>
    <div class="searchbar" style="margin-bottom:0">
      <select id="webClass" style="flex:1">${CLASSES.map(c => `<option ${F.webClass===c ? 'selected' : ''}>${c}</option>`).join('')}</select>
      <input type="text" id="webRoll" placeholder="Roll No" value="${esc(F.webRoll)}" style="flex:1" />
      <button class="btn btn-gold" id="webCheckBtn">Check</button>
    </div><div id="webResOut" style="margin-top:12px"></div></div>`;
  return `
  <div class="sec-head" style="margin-top:0"><h2>School Website</h2><span class="sub">Sunrise School System • I-14, Islamabad</span></div>
  <div class="web-nav">${tabs.map(([id,label]) => `<button class="chip ${tab===id ? 'on' : ''}" data-webtab="${id}">${label}</button>`).join('')}</div>
  ${body}`;
}

/* ================= MORE / SETTINGS ================= */
function vMore(){
  return `
  <div class="sec-head" style="margin-top:0"><h2>More</h2><span class="sub">All sections</span></div>
  <div class="more-grid">
    ${NAV.filter(n => !TABS.includes(n.id) && n.id !== 'more').map(n => `<button class="glass more-tile" data-nav="${n.id}"><span class="tic">${n.icon}</span><b>${n.label}</b><span>Open</span></button>`).join('')}
  </div>
  <div class="sec-head"><h2>Settings</h2><span class="sub">School information</span></div>
  <div class="glass card-pad">
    <div class="kv"><span class="k">School</span><span class="v">${esc(DB.school.name)}</span></div>
    <div class="kv"><span class="k">Address</span><span class="v">${esc(DB.school.address)}</span></div>
    <div class="kv"><span class="k">Principal</span><span class="v">${esc(DB.school.principal)}</span></div>
    <div class="kv"><span class="k">Session</span><span class="v">${esc(DB.school.session)}</span></div>
    <div class="kv"><span class="k">Term</span><span class="v">${esc(DB.school.term)}</span></div>
    <div class="kv"><span class="k">Mode</span><span class="v">${esc(mode)}</span></div>
    <div class="kv"><span class="k">Data</span><span class="v">Supabase (synced) — this browser keeps a read-only cache</span></div>
    <div class="kv"><span class="k">Signed in as</span><span class="v">nodrits@gmail.com (Principal)</span></div>
    <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:16px">
      <button class="btn btn-ghost" id="modeToggleBtn">Switch Mode (${mode === 'Principal' ? 'Teacher' : 'Principal'})</button>
      <button class="btn btn-ghost" id="themeToggleBtn">Switch Theme</button>
      <button class="btn btn-ghost" id="resetBtn" style="border-color:var(--red); color:var(--red-fg)">🔄 Reload Data from Supabase</button>
      <button class="btn btn-ghost" id="signOutBtn">🚪 Sign Out</button>
    </div>
    <p style="color:var(--muted); font-size:13px; margin-top:12px">Reloading re-downloads the live data from Supabase and discards any unsynced local edits. The demo seed data in Supabase is never wiped.</p>
  </div>`;
}

/* ================= SHEET / PRINT ================= */
function openSheet(title, html){
  $('#sheetBody').innerHTML = '<h3>' + esc(title) + '</h3>' + html;
  $('#sheet').classList.add('open'); $('#sheetBack').classList.add('open');
}
function closeSheet(){ $('#sheet').classList.remove('open'); $('#sheetBack').classList.remove('open'); }
function printDoc(html){
  const root = $('#printRoot');
  root.innerHTML = html + '<div class="no-print" style="text-align:center; margin-top:18px"><button onclick="window.print()" style="padding:12px 24px; font-size:16px; border-radius:12px; background:#1d7a52; color:#fff; border:0; cursor:pointer">🖨️ Print</button> <button onclick="document.body.classList.remove(\'printing\'); document.getElementById(\'printRoot\').innerHTML=\'\'" style="padding:12px 24px; font-size:16px; border-radius:12px; cursor:pointer">Close</button></div>';
  document.body.classList.add('printing');
  window.scrollTo({ top:0 });
}
function showDoc(html){
  openSheet('Print Preview', '<div style="margin-bottom:12px"><button class="btn btn-gold btn-block" id="doPrintBtn">🖨️ Print</button></div>' + html);
  $('#doPrintBtn').addEventListener('click', ()=> { closeSheet(); printDoc(html); });
}

/* ================= BINDINGS ================= */
function bindView(){
  document.querySelectorAll('[data-nav]').forEach(b => { if (!b.closest('#sidebar') && !b.closest('#tabbar')) b.addEventListener('click', ()=> go(b.dataset.nav)); });
  document.querySelectorAll('[data-webtab]').forEach(b => b.addEventListener('click', ()=> { F.webTab = b.dataset.webtab; render(); }));

  const ss = $('#studentSearch');
  if (ss) ss.addEventListener('input', e => { F.q = e.target.value; const pos = e.target.selectionStart; render(); const n = $('#studentSearch'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } });
  const addBtn = $('#addStudentBtn'); if (addBtn) addBtn.addEventListener('click', ()=> openStudentForm(null));
  document.querySelectorAll('[data-student]').forEach(b => b.addEventListener('click', ()=> { studentDetailId = b.dataset.student; render(); window.scrollTo({ top:0 }); }));
  const editBtn = $('#editStudentBtn'); if (editBtn) editBtn.addEventListener('click', ()=> openStudentForm(editBtn.dataset.id));
  const certBtn = $('#certBtn'); if (certBtn) certBtn.addEventListener('click', ()=> { certStudentId = certBtn.dataset.id; go('certificates'); });
  const prBtn = $('#printReportBtn'); if (prBtn) prBtn.addEventListener('click', ()=> showDoc(reportCardHTML(prBtn.dataset.id)));

  const attClass = $('#attClass'); if (attClass) attClass.addEventListener('change', e => { F.attClass = e.target.value; render(); });
  const attDate = $('#attDate'); if (attDate) attDate.addEventListener('change', e => { F.attDate = e.target.value || todayISO(); render(); });
  document.querySelectorAll('[data-att]').forEach(b => b.addEventListener('click', ()=> { const [id, st] = b.dataset.att.split('|'); setAtt(id, st); }));
  const allP = $('#markAllP'); if (allP) allP.addEventListener('click', async ()=> { const list = DB.students.filter(s => F.attClass === 'All' || s.className === F.attClass); list.forEach(s => { DB.attendance[F.attDate] = DB.attendance[F.attDate] || {}; DB.attendance[F.attDate][s.id] = 'P'; }); saveDB(); render(); toast('All marked present'); await sbUpsert('attendance', list.map(s => ({ student_id:s.id, att_date:F.attDate, status:'P' })), 'student_id,att_date'); });
  const allA = $('#markAllA'); if (allA) allA.addEventListener('click', async ()=> { const list = DB.students.filter(s => F.attClass === 'All' || s.className === F.attClass); list.forEach(s => { DB.attendance[F.attDate] = DB.attendance[F.attDate] || {}; DB.attendance[F.attDate][s.id] = 'A'; }); saveDB(); render(); toast('All marked absent'); await sbUpsert('attendance', list.map(s => ({ student_id:s.id, att_date:F.attDate, status:'A' })), 'student_id,att_date'); });

  const fm = $('#feeMonth'); if (fm) fm.addEventListener('change', e => { F.feeMonth = e.target.value; render(); });
  const fs = $('#feeSearch'); if (fs) fs.addEventListener('input', e => { F.feeQ = e.target.value; const pos = e.target.selectionStart; render(); const n = $('#feeSearch'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } });
  document.querySelectorAll('[data-pay]').forEach(b => b.addEventListener('click', ()=> openPaymentForm(b.dataset.pay)));

  const rc = $('#resClass'); if (rc) rc.addEventListener('change', e => { F.resClass = e.target.value; render(); });
  const rr = $('#resRoll'); if (rr) rr.addEventListener('input', e => { F.resRoll = e.target.value; });
  const rcb = $('#resCheckBtn'); if (rcb) rcb.addEventListener('click', ()=> checkResult(F.resClass, $('#resRoll').value));
  document.querySelectorAll('[data-marks]').forEach(b => b.addEventListener('click', ()=> openMarksForm(b.dataset.marks)));

  const admForm = $('#admForm');
  if (admForm) admForm.addEventListener('submit', async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const nums = DB.admissions.map(a => Number(a.appNo.replace('SUN-2026-','')));
    const appNo = 'SUN-2026-' + String((nums.length ? Math.max(...nums) : 0) + 1).padStart(4,'0');
    const na = { id:'A' + Date.now().toString().slice(-4), appNo:appNo, studentName:fd.get('studentName').trim(), fatherName:fd.get('fatherName').trim(), gender:fd.get('gender'), classApplied:fd.get('classApplied'), phone:fd.get('phone').trim(), parentEmail:(fd.get('parentEmail') || '').trim(), prevSchool:fd.get('prevSchool').trim() || '—', address:fd.get('address').trim(), status:'Pending', date:todayISO() };
    if (await sbInsert('admissions', unmapAdmission(na))) {
      DB.admissions.unshift(na);
      saveDB(); render();
      toast('Application submitted — ' + appNo);
    }
  });
  const admStatus = $('#admStatus'); if (admStatus) admStatus.addEventListener('change', e => { F.admStatus = e.target.value; render(); });

  const nf = $('#noticeForm');
  if (nf) nf.addEventListener('submit', async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const nn = { id:'N' + Date.now().toString().slice(-4), title:fd.get('title').trim(), body:fd.get('body').trim(), audience:fd.get('audience'), date:todayISO() };
    if (await sbInsert('notices', unmapNotice(nn))) {
      DB.notices.unshift(nn);
      saveDB(); render(); toast('Notice posted');
    }
  });

  const certStatus = $('#certStatus'); if (certStatus) certStatus.addEventListener('change', e => { F.certStatus = e.target.value; render(); });
  // NOTE: data-open-certreq / data-approve-cert / data-reject-cert buttons are
  // handled by the document-level delegation in init (same as admissions),
  // so they are NOT bound here — binding both would fire twice.

  const cs = $('#certStudent'); if (cs) cs.addEventListener('change', e => { certStudentId = e.target.value || null; render(); });
  const cc = $('#charCertBtn'); if (cc) cc.addEventListener('click', ()=> { const s = studentById(certStudentId); if (s) showDoc(certHTML('Character', s)); });
  const lc = $('#leaveCertBtn'); if (lc) lc.addEventListener('click', ()=> { const s = studentById(certStudentId); if (s) showDoc(certHTML('Leaving', s)); });

  const wc = $('#webClass'); if (wc) wc.addEventListener('change', e => { F.webClass = e.target.value; });
  const wr = $('#webRoll'); if (wr) wr.addEventListener('input', e => { F.webRoll = e.target.value; });
  const wb = $('#webCheckBtn'); if (wb) wb.addEventListener('click', ()=> checkResult(F.webClass, $('#webRoll').value));

  const mt = $('#modeToggleBtn'); if (mt) mt.addEventListener('click', toggleMode);
  const tt = $('#themeToggleBtn'); if (tt) tt.addEventListener('click', toggleTheme);
  const rb = $('#resetBtn'); if (rb) rb.addEventListener('click', ()=> { if (confirm('Reload all data from Supabase? Any unsynced local edits will be discarded.')) resetDB(); });
  const so = $('#signOutBtn'); if (so) so.addEventListener('click', ()=> { if (confirm('Sign out of Sunrise School System?')) signOut(); });
}

/* ================= INIT ================= */
function toggleMode(){
  mode = mode === 'Principal' ? 'Teacher' : 'Principal';
  localStorage.setItem('sss-mode', mode);
  render();
  toast(mode === 'Principal' ? 'Principal mode on — salary is visible' : 'Teacher mode on — salary is hidden');
}
function toggleTheme(){
  const root = document.documentElement;
  const cur = root.getAttribute('data-theme') || 'dark';
  const next = cur === 'dark' ? 'light' : 'dark';
  root.setAttribute('data-theme', next);
  localStorage.setItem('sss-theme', next);
}
(async function init(){
  const savedTheme = localStorage.getItem('sss-theme');
  if (savedTheme) document.documentElement.setAttribute('data-theme', savedTheme);
  $('#modeChip').addEventListener('click', toggleMode);
  $('#themeBtn').addEventListener('click', toggleTheme);
  $('#sheetBack').addEventListener('click', closeSheet);
  // Delegation: these buttons are injected later into the sheet or result-check output
  document.addEventListener('click', e => {
    const rep = e.target.closest('[data-report]');
    if (rep) { showDoc(reportCardHTML(rep.dataset.id)); return; }
    const oa = e.target.closest('[data-open-admission]');
    if (oa) { openAdmissionDetail(oa.dataset.openAdmission); return; }
    const ap = e.target.closest('[data-approve-adm]');
    if (ap) { approveAdmission(ap.dataset.approveAdm); return; }
    const rj = e.target.closest('[data-reject-adm]');
    if (rj) { openRejectAdmission(rj.dataset.rejectAdm); return; }
    const oc = e.target.closest('[data-open-certreq]');
    if (oc) { openCertReqDetail(oc.dataset.openCertreq); return; }
    const ac = e.target.closest('[data-approve-cert]');
    if (ac) { approveCertReq(ac.dataset.approveCert); return; }
    const rc2 = e.target.closest('[data-reject-cert]');
    if (rc2) { openRejectCertReq(rc2.dataset.rejectCert); return; }
    const gc = e.target.closest('[data-generate-cert]');
    if (gc) { regenerateCertPDF(gc.dataset.generateCert); return; }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
  // Sign in first: anon has no access to students/teachers/attendance/fees/results.
  try {
    const { data } = await sb.auth.getSession();
    authed = !!data.session;
  } catch(e) { authed = false; }
  // Password-reset link (email) lands here with #access_token=…&type=recovery — show the set-new-password screen.
  const hashParams = new URLSearchParams(location.hash.slice(1));
  if (hashParams.get('type') === 'recovery') { showResetPassword(); return; }
  if (!authed) { showLogin(); return; }
  await loadDB();
  render();
})();
