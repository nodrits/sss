/* Sunrise School System — I-14, Islamabad
   Standalone static app. Data sirf browser localStorage mein save hota hai (key: sss-db-v1).
   Koi backend / Supabase nahi. Seed data: Session 2026-2027, Mid Term Exam 2026. */
'use strict';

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
  // Dec 2026: kul fee Rs 101,500 — collected Rs 76,750, due Rs 24,750 (4 Unpaid + 5 Partial = 9 challan baqi)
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
  // 18 results — Mid Term Exam 2026. Subjects total 100 each.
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
    { title:"Winter Holidays", body:"School 24 December se 1 January tak winter holidays ki wajah se band rahega. Classes 2 January se dobara shuru hongi.", audience:"All", date:"2026-12-04" },
    { title:"Parent Teacher Meeting (PTM)", body:"Saturday ko subah 9 se 12 baje tak PTM hogi. Tamam walidain se guzarish hai ke lazmi tashreef layein aur bachon ki progress par baat karein.", audience:"Parents", date:"2026-12-04" },
    { title:"Mid Term Result Day", body:"Mid Term Exam ka result Saturday ko announce hoga. Report cards bachon ke haath bheje jayenge; walidain roll number se online result bhi check kar sakte hain.", audience:"All", date:"2026-12-04" },
    { title:"Fees Jama Karwane ki Yaad Dehani", body:"Is month ki fees ki aakhri tareekh 10 hai. JazzCash / Easypaisa / Bank / Cash se jama karwa kar receipt lazmi hasil karein.", audience:"Parents", date:"2026-12-04" }
  ].map((r,i)=>({ id:'N'+String(i+1).padStart(2,'0'), title:r.title, body:r.body, audience:r.audience, date:r.date }));
}

function seedAttendance(){
  // 4 Dec 2026: 22 hazir, 3 ghair hazir (Ahmed Raza, Iqra Aslam, Eman Fatima), 2 leave (Mahnoor Fatima, Talha Mehmood)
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
    attendance: seedAttendance()
  };
}

/* ================= DB (localStorage) ================= */
const DB_KEY = 'sss-db-v1';
let DB = null;
function loadDB(){
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) { DB = JSON.parse(raw); return; }
  } catch(e) { /* corrupt ho to seed dobara */ }
  DB = buildSeed();
  saveDB();
}
function saveDB(){ try { localStorage.setItem(DB_KEY, JSON.stringify(DB)); } catch(e){ toast('Storage full — save nahi ho saka', true); } }
function resetDB(){ DB = buildSeed(); saveDB(); render(); toast('Demo data reset ho gaya'); }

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

/* ================= STATE / NAV ================= */
let view = 'dashboard';
let mode = localStorage.getItem('sss-mode') || 'Principal';
let studentDetailId = null;
let certStudentId = null;
const F = { q:'', attClass:'All', attDate:todayISO(), feeMonth:'2026-12', feeQ:'', resClass:'Class 1', resRoll:'', webClass:'Class 1', webRoll:'', webTab:'home', admStatus:'All' };

const NAV = [
  { id:'dashboard', label:'Dashboard', icon:'🏠' },
  { id:'students', label:'Talaba', icon:'🎓' },
  { id:'attendance', label:'Rozana Hazri', icon:'✅' },
  { id:'fees', label:'Fees', icon:'💰' },
  { id:'results', label:'Results', icon:'📊' },
  { id:'admissions', label:'Dakhla', icon:'📝' },
  { id:'notices', label:'Notices', icon:'📢' },
  { id:'teachers', label:'Asatza', icon:'👩‍🏫' },
  { id:'certificates', label:'Certificates', icon:'🏅' },
  { id:'website', label:'Website', icon:'🌐' },
  { id:'more', label:'More', icon:'⋯' }
];
const TABS = ['dashboard','students','attendance','fees','more'];

function go(v){ view = v; studentDetailId = null; render(); window.scrollTo({ top:0 }); }
function renderNav(){
  $('#sidebar').innerHTML = '<div class="side-label">Sunrise School System</div>' + NAV.map(n =>
    '<button class="' + (view === n.id ? 'on' : '') + '" data-nav="' + n.id + '"><span class="tic">' + n.icon + '</span>' + n.label + '</button>').join('');
  $('#tabbar').innerHTML = TABS.map(id => { const n = NAV.find(x => x.id === id);
    return '<button class="' + (view === id ? 'on' : '') + '" data-nav="' + id + '"><span class="tic">' + n.icon + '</span>' + n.label + '</button>'; }).join('');
  document.querySelectorAll('[data-nav]').forEach(b => b.addEventListener('click', ()=> go(b.dataset.nav)));
  $('#modeChip').textContent = mode;
}

function render(){
  renderNav();
  const v = $('#view');
  if (view === 'dashboard') v.innerHTML = vDashboard();
  else if (view === 'students') v.innerHTML = studentDetailId ? vStudentDetail(studentDetailId) : vStudents();
  else if (view === 'attendance') v.innerHTML = vAttendance();
  else if (view === 'fees') v.innerHTML = vFees();
  else if (view === 'results') v.innerHTML = vResults();
  else if (view === 'admissions') v.innerHTML = vAdmissions();
  else if (view === 'notices') v.innerHTML = vNotices();
  else if (view === 'teachers') v.innerHTML = vTeachers();
  else if (view === 'certificates') v.innerHTML = vCertificates();
  else if (view === 'website') v.innerHTML = vWebsite();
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
    <h1>Assalam-o-Alaikum, ${esc(mode === 'Principal' ? 'Principal Nouman Asif' : 'Teacher')} 👋</h1>
    <p>Sunrise School System • I-14, Islamabad • Session 2026–2027 • ${esc(DB.school.term)}</p>
    <div class="hero-stats">
      <div class="hero-stat"><b>${DB.students.length}</b><span>Talaba</span></div>
      <div class="hero-stat"><b>${DB.teachers.length}</b><span>Asatza</span></div>
      <div class="hero-stat"><b>${CLASSES.length}</b><span>Classes</span></div>
    </div>
  </section>

  <div class="sec-head"><h2>Fees — December 2026</h2><span class="sub">${pct}% jama</span></div>
  <div class="stat-cards">
    <div class="glass stat-card"><div class="k">Jama (Collected)</div><div class="v">${rs(mt.collected)}</div><div class="s">Is mahine</div></div>
    <div class="glass stat-card"><div class="k">Baqi (Due)</div><div class="v">${rs(mt.due)}</div><div class="s">${mt.unpaid} challan baqi</div></div>
    <div class="glass stat-card"><div class="k">Aaj Hazir</div><div class="v">${att.p} / ${DB.students.length}</div><div class="s">4 Dec 2026</div></div>
    <div class="glass stat-card"><div class="k">Pending Dakhle</div><div class="v">${pending.length}</div><div class="s">Dakhla section dekhein</div></div>
  </div>
  <div class="glass card-pad" style="margin-top:14px">
    <div class="kv"><span class="k">Aaj ki hazri — 4 Dec 2026</span><span class="v">✅ ${att.p} Hazir &nbsp; ❌ ${att.a} Ghair Hazir &nbsp; 🟡 ${att.l} Leave</span></div>
    <div class="bar"><i style="width:${Math.round(att.p / DB.students.length * 100)}%"></i></div>
    <div style="margin-top:14px"><button class="btn btn-gold" data-nav="attendance">Rozana Hazri Kholein</button></div>
  </div>

  <div class="sec-head"><h2>Recent Receipts</h2><span class="sub">December 2026</span></div>
  <div class="glass">
    ${paidFees.map(f => { const s = studentById(f.studentId); if (!s) return '';
      return `<div class="row-item"><div class="avatar" style="background:${avatarColor(s.name)}">${initials(s.name)}</div>
      <div class="grow"><div class="nm">${esc(s.name)}</div><div class="meta">${esc(s.className)} • ${esc(f.receipt || '')} • ${fmtDate(f.paidOn)}</div></div>
      <span class="pill green">${rs(f.paid)}</span></div>`; }).join('') || '<div class="empty">Koi receipt nahi</div>'}
  </div>

  <div class="sec-head"><h2>Pending Dakhle</h2><span class="sub">${pending.length} darkhwastein</span></div>
  <div class="glass">
    ${pending.map(a => `<div class="row-item"><div class="avatar" style="background:#7a5a1f">📝</div>
      <div class="grow"><div class="nm">${esc(a.studentName)}</div><div class="meta">${esc(a.appNo)} • ${esc(a.classApplied)} • Walid: ${esc(a.fatherName)}</div></div>
      <button class="btn btn-ghost btn-sm" data-open-admission="${a.id}">Dekhein</button></div>`).join('') || '<div class="empty">Koi pending dakhla nahi</div>'}
  </div>

  <div class="sec-head"><h2>Notices</h2><span class="sub">Taza tareen</span></div>
  <div class="glass">
    ${DB.notices.slice(0,3).map(n => `<div class="notice-item"><h4>${esc(n.title)}</h4><p>${esc(n.body)}</p><div class="meta">${fmtDate(n.date)} • ${esc(n.audience)}</div></div>`).join('')}
    <div style="padding:14px"><button class="btn btn-ghost btn-block" data-nav="notices">Tamam Notices Dekhein</button></div>
  </div>`;
}

/* ================= TALABA ================= */
function vStudents(){
  const q = F.q.trim().toLowerCase();
  const list = DB.students.filter(s => !q || s.name.toLowerCase().includes(q) || s.className.toLowerCase().includes(q) || s.rollNo.includes(q) || s.fatherName.toLowerCase().includes(q));
  return `
  <div class="sec-head" style="margin-top:0"><h2>Talaba (${DB.students.length})</h2><span class="sub">Nursery – Class 10</span></div>
  <div class="searchbar">
    <input class="search-input" id="studentSearch" type="text" placeholder="Naam, class ya roll no se talash karein…" value="${esc(F.q)}" />
    <button class="btn btn-gold" id="addStudentBtn">+ Naya Talib Ilm</button>
  </div>
  <div class="glass">
    ${list.map(s => `<button class="row-item" data-student="${s.id}">
      <div class="avatar" style="background:${avatarColor(s.name)}">${initials(s.name)}</div>
      <div class="grow"><div class="nm">${esc(s.name)}</div><div class="meta">${esc(s.className)} • Roll ${esc(s.rollNo)} • Walid: ${esc(s.fatherName)}</div></div>
      <span class="chev">›</span></button>`).join('') || '<div class="empty"><span class="big">🔍</span>Koi talib ilm nahi mila</div>'}
  </div>`;
}

function vStudentDetail(id){
  const s = studentById(id);
  if (!s) return '<div class="empty">Talib ilm nahi mila</div>';
  const fee = feeFor(id, '2026-12');
  const res = DB.results.find(r => r.studentId === id);
  const msg = `Assalam-o-Alaikum, main Sunrise School System, I-14 Islamabad se baat kar raha hoon. ${s.name} (${s.className}, Roll ${s.rollNo}) ke baray mein maloomat darkar hain. Shukriya.`;
  return `
  <button class="btn btn-ghost btn-sm" data-nav="students">← Wapas Talaba List</button>
  <div class="glass card-pad" style="margin-top:14px; text-align:center">
    <div class="avatar" style="background:${avatarColor(s.name)}; width:72px; height:72px; font-size:24px; margin:0 auto 10px">${initials(s.name)}</div>
    <h2 style="margin:0">${esc(s.name)}</h2>
    <p style="color:var(--muted); margin:6px 0 0">${esc(s.className)} • Roll No ${esc(s.rollNo)} • ${esc(s.gender)} • ${esc(s.status)}</p>
  </div>
  <div class="glass card-pad" style="margin-top:14px">
    <div class="kv"><span class="k">Walid ka naam</span><span class="v">${esc(s.fatherName)}</span></div>
    <div class="kv"><span class="k">Walid ka phone</span><span class="v">${esc(s.phone)}</span></div>
    <div class="kv"><span class="k">Pata</span><span class="v">${esc(s.address)}</span></div>
    <div class="kv"><span class="k">Dakhla tareekh</span><span class="v">${fmtDate(s.admissionDate)}</span></div>
    <div class="kv"><span class="k">December 2026 fee</span><span class="v">${fee ? rs(fee.fee) + ' • ' + feeStatus(fee) + (fee.paid ? ' • Jama ' + rs(fee.paid) : '') : '—'}</span></div>
    ${res ? (() => { const t = resultTotals(res); return `<div class="kv"><span class="k">Mid Term result</span><span class="v">${t.total}/${t.max} (${t.pct.toFixed(1)}%) • Grade ${t.grade}</span></div>`; })() : '<div class="kv"><span class="k">Mid Term result</span><span class="v">Abhi darj nahi</span></div>'}
  </div>
  <div class="grid2" style="margin-top:14px">
    <a class="btn btn-emerald" href="${waLink(s.phone, msg)}" target="_blank" rel="noopener">💬 WhatsApp Karein</a>
    <button class="btn btn-gold" id="editStudentBtn" data-id="${s.id}">✏️ Edit Karein</button>
    ${res ? `<button class="btn btn-ghost" id="printReportBtn" data-id="${s.id}">🖨️ Report Card Print Karein</button>` : ''}
    <button class="btn btn-ghost" id="certBtn" data-id="${s.id}">🏅 Certificate Banayein</button>
  </div>`;
}

function openStudentForm(editId){
  const s = editId ? studentById(editId) : null;
  openSheet((s ? 'Talib Ilm Edit Karein' : 'Naya Talib Ilm Dakhil Karein'),
    `<form id="studentForm">
      <label class="field">Talib ilm ka naam<input type="text" name="name" required value="${esc(s ? s.name : '')}" placeholder="Masalan: Ahmed Raza" /></label>
      <div class="form2">
        <label class="field">Walid ka naam<input type="text" name="fatherName" required value="${esc(s ? s.fatherName : '')}" /></label>
        <label class="field">Gender<select name="gender"><option ${s && s.gender==='Male' ? 'selected' : ''}>Male</option><option ${s && s.gender==='Female' ? 'selected' : ''}>Female</option></select></label>
        <label class="field">Class<select name="className">${CLASSES.map(c => `<option ${s && s.className===c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
        <label class="field">Roll No<input type="text" name="rollNo" required value="${esc(s ? s.rollNo : '')}" placeholder="01" /></label>
        <label class="field">Walid ka phone<input type="tel" name="phone" required value="${esc(s ? s.phone : '')}" placeholder="03xx-xxxxxxx" /></label>
        <label class="field">Dakhla tareekh<input type="date" name="admissionDate" value="${esc(s ? s.admissionDate : todayISO())}" /></label>
      </div>
      <label class="field">Pata<textarea name="address" placeholder="Ghar ka pata">${esc(s ? s.address : '')}</textarea></label>
      <button class="btn btn-gold btn-block" type="submit">${s ? 'Save Karein' : 'Dakhil Karein'}</button>
    </form>`);
  $('#studentForm').addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const data = { name:fd.get('name').trim(), fatherName:fd.get('fatherName').trim(), gender:fd.get('gender'), className:fd.get('className'), rollNo:fd.get('rollNo').trim(), phone:fd.get('phone').trim(), address:fd.get('address').trim(), admissionDate:fd.get('admissionDate') || todayISO(), status:'Active' };
    if (!data.name || !data.fatherName || !data.rollNo || !data.phone) { toast('Tamam zaroori fields bharein', true); return; }
    if (s) { Object.assign(s, data); toast('Talib ilm update ho gaya'); }
    else {
      const id = 'S' + String(DB.students.length + 1).padStart(2,'0') + '-' + Date.now().toString().slice(-4);
      DB.students.push({ id:id, ...data });
      DB.fees.push({ id:'F' + id, studentId:id, month:'2026-12', fee:FEE_BY_CLASS[data.className], paid:0, receipt:null, method:null, paidOn:null, txnRef:'' });
      DB.attendance['2026-12-04'] = DB.attendance['2026-12-04'] || {};
      toast('Naya talib ilm dakhil ho gaya');
    }
    saveDB(); closeSheet(); render();
  });
}

/* ================= ROZANA HAZRI ================= */
function vAttendance(){
  const cls = F.attClass, date = F.attDate;
  const list = DB.students.filter(s => cls === 'All' || s.className === cls);
  const day = DB.attendance[date] || {};
  let p=0,a=0,l=0;
  list.forEach(s => { const st = day[s.id] || 'P'; if (st==='P') p++; else if (st==='A') a++; else l++; });
  const absent = list.filter(s => (day[s.id] || 'P') === 'A');
  return `
  <div class="sec-head" style="margin-top:0"><h2>Rozana Hazri</h2><span class="sub">${fmtDate(date)}</span></div>
  <div class="glass card-pad">
    <div class="searchbar" style="margin-bottom:0">
      <select id="attClass" style="flex:1"><option value="All" ${cls==='All' ? 'selected' : ''}>Tamam Classes</option>${CLASSES.map(c => `<option ${cls===c ? 'selected' : ''}>${c}</option>`).join('')}</select>
      <input type="date" id="attDate" value="${esc(date)}" style="flex:1" />
    </div>
    <div class="sum-box">
      <div class="cell"><b style="color:var(--green)">✅ ${p}</b><span>Hazir</span></div>
      <div class="cell"><b style="color:var(--red)">❌ ${a}</b><span>Ghair Hazir</span></div>
      <div class="cell"><b style="color:var(--amber)">🟡 ${l}</b><span>Leave</span></div>
    </div>
    <div style="display:flex; gap:8px; flex-wrap:wrap">
      <button class="btn btn-emerald btn-sm" id="markAllP">Sab Hazir Karein</button>
      <button class="btn btn-ghost btn-sm" id="markAllA">Sab Ghair Hazir</button>
    </div>
  </div>
  <div class="glass" style="margin-top:14px">
    ${list.map(s => { const st = day[s.id] || 'P';
      return `<div class="att-row">
        <div class="avatar" style="background:${avatarColor(s.name)}; width:40px; height:40px; font-size:13px">${initials(s.name)}</div>
        <div class="grow"><div class="nm">${esc(s.name)}</div><div class="meta">${esc(s.className)} • Roll ${esc(s.rollNo)}</div></div>
        <div class="att3">
          <button class="${st==='P' ? 'on-P' : ''}" data-att="${s.id}|P">Hazir</button>
          <button class="${st==='A' ? 'on-A' : ''}" data-att="${s.id}|A">Ghair</button>
          <button class="${st==='L' ? 'on-L' : ''}" data-att="${s.id}|L">Leave</button>
        </div>
        ${st==='A' ? `<a class="btn btn-emerald btn-sm" href="${waLink(s.phone, 'Assalam-o-Alaikum, Sunrise School System, I-14 Islamabad se ittila hai ke aapka bacha ' + s.name + ' (' + s.className + ', Roll ' + s.rollNo + ') aaj ' + fmtDate(date) + ' ko school nahi aaya. Baraye meharbani school se rabta karein. Shukriya.')}" target="_blank" rel="noopener" title="Walid ko WhatsApp alert bhejein">📩</a>` : ''}
      </div>`; }).join('') || '<div class="empty">Is class mein koi talib ilm nahi</div>'}
  </div>
  ${absent.length ? `<div class="glass card-pad" style="margin-top:14px"><b>Ghair hazir talaba (${absent.length})</b><p style="color:var(--muted); margin:6px 0 12px">Har ghair hazir bache ke walid ko aik tap mein WhatsApp alert bhejein.</p>
    <a class="btn btn-emerald btn-block" href="${waLink(absent[0].phone, 'Assalam-o-Alaikum, Sunrise School System se ittila hai ke aapka bacha ' + absent[0].name + ' aaj school nahi aaya. Baraye meharbani rabta karein.')}" target="_blank" rel="noopener">📩 Pehle ghair hazir walid ko alert bhejein</a></div>` : ''}`;
}

function setAtt(id, st){
  const date = F.attDate;
  DB.attendance[date] = DB.attendance[date] || {};
  DB.attendance[date][id] = st;
  saveDB(); render();
}

/* ================= FEES ================= */
function vFees(){
  const month = F.feeMonth;
  const q = F.feeQ.trim().toLowerCase();
  const mt = monthTotals(month);
  const rows = DB.fees.filter(f => f.month === month).map(f => ({ f:f, s:studentById(f.studentId) })).filter(r => r.s && (!q || r.s.name.toLowerCase().includes(q) || r.s.className.toLowerCase().includes(q) || r.s.rollNo.includes(q)));
  return `
  <div class="sec-head" style="margin-top:0"><h2>Fees — Challan</h2><span class="sub">Session 2026–2027</span></div>
  <div class="stat-cards">
    <div class="glass stat-card"><div class="k">Jama</div><div class="v">${rs(mt.collected)}</div></div>
    <div class="glass stat-card"><div class="k">Baqi</div><div class="v">${rs(mt.due)}</div><div class="s">${mt.unpaid} challan baqi</div></div>
  </div>
  <div class="searchbar" style="margin-top:14px">
    <select id="feeMonth" style="flex:0 0 170px">
      <option value="2026-12" ${month==='2026-12' ? 'selected' : ''}>December 2026</option>
      <option value="2026-11" ${month==='2026-11' ? 'selected' : ''}>November 2026</option>
    </select>
    <input class="search-input" id="feeSearch" type="text" placeholder="Naam, class ya roll no…" value="${esc(F.feeQ)}" />
  </div>
  <div class="glass">
    ${rows.map(({f,s}) => { const st = feeStatus(f); const due = f.fee - f.paid;
      const pill = st === 'Paid' ? 'green' : st === 'Partial' ? 'amber' : 'red';
      const reminder = `Assalam-o-Alaikum, Sunrise School System, I-14 Islamabad se fee reminder: ${s.name} (${s.className}, Roll ${s.rollNo}) ki December 2026 ki fee ${rs(f.fee)} mein se ${rs(due)} baqi hai. Baraye meharbani 10 December tak jama karwa dein. Shukriya.`;
      return `<div class="row-item" style="flex-wrap:wrap">
        <div class="avatar" style="background:${avatarColor(s.name)}">${initials(s.name)}</div>
        <div class="grow"><div class="nm">${esc(s.name)}</div><div class="meta">${esc(s.className)} • Roll ${esc(s.rollNo)} • Fee ${rs(f.fee)} • ${f.receipt ? 'Receipt ' + esc(f.receipt) : 'Koi receipt nahi'}</div></div>
        <span class="pill ${pill}">${st === 'Paid' ? 'Paid' : st === 'Partial' ? 'Partial' : 'Unpaid'}</span>
        <div style="display:flex; gap:8px; width:100%; margin-top:8px">
          <button class="btn btn-gold btn-sm" style="flex:1" data-pay="${f.id}">💰 Payment Darj Karein</button>
          ${due > 0 ? `<a class="btn btn-emerald btn-sm" style="flex:1" href="${waLink(s.phone, reminder)}" target="_blank" rel="noopener">📩 Reminder</a>` : `<span class="pill green" style="align-self:center">Jama ${rs(f.paid)}</span>`}
        </div>
      </div>`; }).join('') || '<div class="empty"><span class="big">💰</span>Is mahine ka koi challan nahi</div>'}
  </div>`;
}

function openPaymentForm(feeId){
  const f = DB.fees.find(x => x.id === feeId);
  const s = studentById(f.studentId);
  const due = f.fee - f.paid;
  openSheet('Payment Darj Karein',
    `<p class="sub">${esc(s.name)} • ${esc(s.className)} • Roll ${esc(s.rollNo)} — Fee ${rs(f.fee)}, Jama ${rs(f.paid)}, Baqi ${rs(due)}</p>
    <form id="payForm">
      <label class="field">Raqam (Rs)<input type="number" name="amount" required min="1" max="${due}" value="${due}" /></label>
      <label class="field">Tareeqa<select name="method"><option>JazzCash</option><option>Easypaisa</option><option>Bank</option><option>Cash</option></select></label>
      <label class="field">Transaction Ref (optional)<input type="text" name="txnRef" placeholder="Masalan: TXN12345" /></label>
      <label class="field">Tareekh<input type="date" name="paidOn" value="${todayISO()}" /></label>
      <button class="btn btn-gold btn-block" type="submit">Payment Save Karein</button>
    </form>`);
  $('#payForm').addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const amt = Number(fd.get('amount'));
    if (!amt || amt <= 0 || amt > due) { toast('Raqam baqi raqam se zyada nahi ho sakti', true); return; }
    if (!f.receipt) {
      const nums = DB.fees.map(x => x.receipt).filter(Boolean).map(r => Number(r.replace('REC-','')));
      f.receipt = 'REC-' + String((nums.length ? Math.max(...nums) : 0) + 1).padStart(5,'0');
    }
    f.paid += amt; f.method = fd.get('method'); f.txnRef = fd.get('txnRef').trim(); f.paidOn = fd.get('paidOn') || todayISO();
    saveDB(); closeSheet(); render();
    toast('Payment save ho gayi — Receipt ' + f.receipt);
  });
}

/* ================= RESULTS ================= */
function vResults(){
  const cls = F.resClass;
  const list = DB.students.filter(s => s.className === cls);
  return `
  <div class="sec-head" style="margin-top:0"><h2>Results — ${esc(DB.school.term)}</h2><span class="sub">Har subject 100 marks</span></div>
  <div class="glass card-pad">
    <div class="sec-head" style="margin:0 0 12px"><h2 style="font-size:17px">Result Check Karein</h2><span class="sub">Class + Roll No</span></div>
    <div class="searchbar" style="margin-bottom:0">
      <select id="resClass" style="flex:1">${CLASSES.map(c => `<option ${cls===c ? 'selected' : ''}>${c}</option>`).join('')}</select>
      <input type="text" id="resRoll" placeholder="Roll No (masalan 01)" value="${esc(F.resRoll)}" style="flex:1" />
      <button class="btn btn-gold" id="resCheckBtn">Check Karein</button>
    </div>
    <div id="resCheckOut" style="margin-top:12px"></div>
  </div>
  <div class="sec-head"><h2>${esc(cls)} — Marks</h2><span class="sub">${list.length} talaba</span></div>
  <div class="glass">
    ${list.map(s => { const r = DB.results.find(x => x.studentId === s.id);
      const t = r ? resultTotals(r) : null;
      return `<div class="row-item">
        <div class="avatar" style="background:${avatarColor(s.name)}">${initials(s.name)}</div>
        <div class="grow"><div class="nm">${esc(s.name)}</div><div class="meta">Roll ${esc(s.rollNo)} • ${t ? t.total + '/' + t.max + ' (' + t.pct.toFixed(1) + '%) • Grade ' + t.grade : 'Result darj nahi'}</div></div>
        <button class="btn btn-ghost btn-sm" data-marks="${s.id}">${t ? 'Edit Marks' : 'Marks Darj Karein'}</button>
        ${t ? `<button class="btn btn-gold btn-sm" data-report="${s.id}">Report Card</button>` : ''}
      </div>`; }).join('') || '<div class="empty">Is class mein koi talib ilm nahi</div>'}
  </div>
  <p style="color:var(--muted); font-size:13px; margin-top:12px">Grade: A+ 90%+, A 80%+, B 70%+, C 60%+, warna F.</p>`;
}

function openMarksForm(studentId){
  const s = studentById(studentId);
  const existing = DB.results.find(r => r.studentId === studentId);
  const subs = subjectsFor(s.className);
  openSheet('Marks Darj Karein — ' + s.name,
    `<p class="sub">${esc(s.className)} • Roll ${esc(s.rollNo)} • ${esc(DB.school.term)} • Har subject 100 marks</p>
    <form id="marksForm"><div class="marks-grid">
      ${subs.map(sub => `<label class="field">${esc(sub)}<input type="number" name="${esc(sub)}" min="0" max="100" required value="${existing ? (existing.subjects[sub] ?? '') : ''}" placeholder="0–100" /></label>`).join('')}
    </div><button class="btn btn-gold btn-block" type="submit">Result Save Karein</button></form>`);
  $('#marksForm').addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const subjects = {};
    for (const sub of subs) { const v = Number(fd.get(sub)); if (isNaN(v) || v < 0 || v > 100) { toast(sub + ' ke marks 0–100 honay chahiye', true); return; } subjects[sub] = v; }
    if (existing) existing.subjects = subjects;
    else DB.results.push({ id:'R' + String(DB.results.length + 1).padStart(2,'0') + '-' + Date.now().toString().slice(-4), studentId:studentId, term:DB.school.term, subjects:subjects });
    saveDB(); closeSheet(); render();
    const t = resultTotals({ subjects:subjects });
    toast('Result save ho gaya — ' + t.pct.toFixed(1) + '% • Grade ' + t.grade);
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
    <table><tr><td><b>Naam:</b> ${esc(s.name)}</td><td><b>Class:</b> ${esc(s.className)}</td></tr>
    <tr><td><b>Walid:</b> ${esc(s.fatherName)}</td><td><b>Roll No:</b> ${esc(s.rollNo)}</td></tr></table>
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
  if (!s) { out.innerHTML = '<div class="empty">Is class aur roll number ka koi talib ilm nahi mila</div>'; return; }
  const r = DB.results.find(x => x.studentId === s.id);
  if (!r) { out.innerHTML = '<div class="empty">' + esc(s.name) + ' (' + esc(cls) + ', Roll ' + esc(s.rollNo) + ') ka result abhi darj nahi hua.</div>'; return; }
  const t = resultTotals(r);
  out.innerHTML = `<div class="glass card-pad"><b>${esc(s.name)}</b> • ${esc(cls)} • Roll ${esc(s.rollNo)}<br/>Total: <b>${t.total}/${t.max}</b> • Percentage: <b>${t.pct.toFixed(1)}%</b> • Grade: <b>${t.grade}</b><div style="margin-top:12px"><button class="btn btn-gold btn-sm" data-report="${s.id}">Report Card Dekhein / Print Karein</button></div></div>`;
}

/* ================= DAKHLA ================= */
function vAdmissions(){
  const list = DB.admissions.filter(a => F.admStatus === 'All' || a.status === F.admStatus);
  return `
  <div class="sec-head" style="margin-top:0"><h2>Dakhla — Applications (${DB.admissions.length})</h2><span class="sub">Session 2026–2027</span></div>
  <div class="glass card-pad">
    <div class="sec-head" style="margin:0 0 12px"><h2 style="font-size:17px">Naya Dakhla Form</h2><span class="sub">Application No auto banay ga</span></div>
    <form id="admForm">
      <div class="form2">
        <label class="field">Bache ka naam<input type="text" name="studentName" required placeholder="Masalan: Emaan Fatima" /></label>
        <label class="field">Walid ka naam<input type="text" name="fatherName" required /></label>
        <label class="field">Gender<select name="gender"><option>Male</option><option>Female</option></select></label>
        <label class="field">Class (dakhla chahiye)<select name="classApplied">${CLASSES.map(c => `<option>${c}</option>`).join('')}</select></label>
        <label class="field">Walid ka phone<input type="tel" name="phone" required placeholder="03xx-xxxxxxx" /></label>
        <label class="field">Pichla school<input type="text" name="prevSchool" placeholder="Agar hai to" /></label>
      </div>
      <label class="field">Pata<textarea name="address" placeholder="Ghar ka pata"></textarea></label>
      <button class="btn btn-gold btn-block" type="submit">Application Jama Karein</button>
    </form>
  </div>
  <div class="sec-head"><h2>Applications</h2>
    <select id="admStatus" style="max-width:170px"><option value="All">Tamam</option>${['Pending','Approved','Enrolled','Rejected'].map(x => `<option ${F.admStatus===x ? 'selected' : ''}>${x}</option>`).join('')}</select>
  </div>
  <div class="glass">
    ${list.map(a => { const pill = a.status === 'Approved' || a.status === 'Enrolled' ? 'green' : a.status === 'Pending' ? 'amber' : 'red';
      return `<div class="row-item" style="flex-wrap:wrap">
        <div class="avatar" style="background:#7a5a1f">📝</div>
        <div class="grow"><div class="nm">${esc(a.studentName)}</div><div class="meta">${esc(a.appNo)} • ${esc(a.classApplied)} • Walid: ${esc(a.fatherName)} • ${esc(a.phone)} • ${fmtDate(a.date)}</div></div>
        <span class="pill ${pill}">${esc(a.status)}</span>
        <div style="display:flex; gap:8px; width:100%; margin-top:8px">
          <button class="btn btn-ghost btn-sm" style="flex:1" data-open-admission="${a.id}">Tafseel</button>
          ${a.status === 'Pending' || a.status === 'Approved' ? `<button class="btn btn-emerald btn-sm" style="flex:1" data-approve-adm="${a.id}">✅ Approve Karein</button>` : ''}
          ${a.status === 'Pending' ? `<button class="btn btn-ghost btn-sm" style="flex:1" data-reject-adm="${a.id}">❌ Reject Karein</button>` : ''}
        </div>
      </div>`; }).join('') || '<div class="empty">Koi application nahi</div>'}
  </div>`;
}

function openAdmissionDetail(id){
  const a = DB.admissions.find(x => x.id === id);
  if (!a) return;
  openSheet('Application ' + a.appNo,
    `<div class="kv"><span class="k">Bache ka naam</span><span class="v">${esc(a.studentName)}</span></div>
    <div class="kv"><span class="k">Walid</span><span class="v">${esc(a.fatherName)}</span></div>
    <div class="kv"><span class="k">Gender</span><span class="v">${esc(a.gender)}</span></div>
    <div class="kv"><span class="k">Class</span><span class="v">${esc(a.classApplied)}</span></div>
    <div class="kv"><span class="k">Phone</span><span class="v">${esc(a.phone)}</span></div>
    <div class="kv"><span class="k">Pichla school</span><span class="v">${esc(a.prevSchool)}</span></div>
    <div class="kv"><span class="k">Pata</span><span class="v">${esc(a.address)}</span></div>
    <div class="kv"><span class="k">Status</span><span class="v">${esc(a.status)}</span></div>
    <div style="margin-top:16px; display:flex; gap:8px; flex-wrap:wrap">
      ${a.status === 'Pending' || a.status === 'Approved' ? `<button class="btn btn-emerald" data-approve-adm="${a.id}">✅ Approve — Talib Ilm Banayein</button>` : ''}
      <a class="btn btn-ghost" href="${waLink(a.phone, 'Assalam-o-Alaikum, Sunrise School System, I-14 Islamabad se ittila hai ke ' + a.studentName + ' ki dakhla application ' + a.appNo + ' ki status: ' + a.status + ' hai. Shukriya.')}" target="_blank" rel="noopener">💬 WhatsApp</a>
    </div>`);
}

function approveAdmission(id){
  const a = DB.admissions.find(x => x.id === id);
  if (!a) return;
  a.status = 'Enrolled';
  const sameClass = DB.students.filter(s => s.className === a.classApplied);
  const nextRoll = String(sameClass.length + 1).padStart(2,'0');
  const nid = 'S' + String(DB.students.length + 1).padStart(2,'0') + '-' + Date.now().toString().slice(-4);
  DB.students.push({ id:nid, name:a.studentName, fatherName:a.fatherName, gender:a.gender, className:a.classApplied, rollNo:nextRoll, phone:a.phone, address:a.address, admissionDate:todayISO(), status:'Active' });
  DB.fees.push({ id:'F' + nid, studentId:nid, month:'2026-12', fee:FEE_BY_CLASS[a.classApplied], paid:0, receipt:null, method:null, paidOn:null, txnRef:'' });
  saveDB(); closeSheet(); render();
  toast(a.studentName + ' enroll ho gaya — ' + a.classApplied + ', Roll ' + nextRoll);
}

/* ================= NOTICES ================= */
function vNotices(){
  return `
  <div class="sec-head" style="margin-top:0"><h2>Notices (${DB.notices.length})</h2><span class="sub">School ki khabrein</span></div>
  <div class="glass card-pad">
    <div class="sec-head" style="margin:0 0 12px"><h2 style="font-size:17px">Naya Notice</h2></div>
    <form id="noticeForm">
      <label class="field">Title<input type="text" name="title" required placeholder="Notice ka title" /></label>
      <label class="field">Tafseel<textarea name="body" required placeholder="Notice ki tafseel likhein…"></textarea></label>
      <div class="searchbar" style="margin-bottom:0">
        <select name="audience" style="flex:1"><option>All</option><option>Parents</option><option>Teachers</option></select>
        <button class="btn btn-gold" type="submit">Notice Lagayein</button>
      </div>
    </form>
  </div>
  <div class="glass" style="margin-top:14px">
    ${DB.notices.map(n => `<div class="notice-item"><h4>${esc(n.title)}</h4><p>${esc(n.body)}</p><div class="meta">${fmtDate(n.date)} • ${esc(n.audience)}</div></div>`).join('')}
  </div>`;
}

/* ================= ASATZA ================= */
function vTeachers(){
  const isPrincipal = mode === 'Principal';
  return `
  <div class="sec-head" style="margin-top:0"><h2>Asatza (${DB.teachers.length})</h2><span class="sub">${isPrincipal ? 'Principal mode — salary nazar aa rahi hai' : 'Teacher mode — salary chhupi hui hai'}</span></div>
  <div class="glass">
    ${DB.teachers.map(t => `<div class="row-item" style="flex-wrap:wrap">
      <div class="avatar" style="background:${avatarColor(t.name)}">${initials(t.name)}</div>
      <div class="grow"><div class="nm">${esc(t.name)}</div><div class="meta">${esc(t.subject)} • ${esc(t.classAssigned)} • ${esc(t.qualification)}</div>
      <div class="meta">📞 ${esc(t.phone)} • Joining: ${fmtDate(t.joiningDate)}</div></div>
      <span class="pill gold">${isPrincipal ? rs(t.salary) + ' / mahina' : 'Salary — Principal mode mein'}</span>
      <div style="width:100%; margin-top:6px"><a class="btn btn-emerald btn-sm" href="${waLink(t.phone, 'Assalam-o-Alaikum ' + t.name + ', Sunrise School System se ittila hai.')}" target="_blank" rel="noopener">💬 WhatsApp</a></div>
    </div>`).join('')}
  </div>`;
}

/* ================= CERTIFICATES ================= */
function certHTML(kind, s){
  const isChar = kind === 'Character';
  return `<div class="doc">
    <div class="doc-head"><h2>Sunrise School System</h2><p>I-14, Islamabad • Principal: Nouman Asif • Session 2026–2027</p></div>
    <h3 class="doctitle">${isChar ? 'Character Certificate' : 'Leaving Certificate'}</h3>
    <p>Ye tasdeeq ki jati hai ke <b>${esc(s.name)}</b> ${s.gender === 'Female' ? 'bint' : 'walid'} <b>${esc(s.fatherName)}</b>, ${esc(s.className)} (Roll No ${esc(s.rollNo)}) ${isChar ? 'hamare school ka talib ilm hai' : 'hamare school se farigh ho raha hai'}.</p>
    ${isChar
      ? `<p>School mein is ke douran is ka ikhlaq aur bartao behtareen raha. Ye certificate is ki darkhwast par jari kiya ja raha hai.</p>`
      : `<p>Dakhla tareekh: ${fmtDate(s.admissionDate)} • Pata: ${esc(s.address)} • School chhorne ki tareekh: ${fmtDate(todayISO())}.</p>`}
    <p>Tareekh: ${fmtDate(todayISO())}</p>
    <div class="sig"><div>Class Teacher</div><div>Principal<br/>Nouman Asif</div></div>
  </div>`;
}
function vCertificates(){
  const s = certStudentId ? studentById(certStudentId) : null;
  return `
  <div class="sec-head" style="margin-top:0"><h2>Certificates</h2><span class="sub">Printable</span></div>
  <div class="glass card-pad">
    <label class="field">Talib ilm chunein
      <select id="certStudent"><option value="">— Chunein —</option>${DB.students.map(x => `<option value="${x.id}" ${certStudentId===x.id ? 'selected' : ''}>${esc(x.name)} — ${esc(x.className)} (Roll ${esc(x.rollNo)})</option>`).join('')}</select>
    </label>
    ${s ? `<div style="display:flex; gap:8px; flex-wrap:wrap">
      <button class="btn btn-gold" id="charCertBtn">🏅 Character Certificate</button>
      <button class="btn btn-emerald" id="leaveCertBtn">📜 Leaving Certificate</button>
    </div><div id="certOut" style="margin-top:16px"></div>` : '<p style="color:var(--muted)">Pehle talib ilm chunein, phir certificate banayein.</p>'}
  </div>`;
}

/* ================= WEBSITE ================= */
function vWebsite(){
  const tab = F.webTab;
  const tabs = [['home','Home'],['about','About'],['academics','Academics'],['admissions','Admissions'],['contact','Contact'],['result','Result Check']];
  let body = '';
  if (tab === 'home') body = `
    <div class="web-hero"><h1>Sunrise School System</h1><p>☀️ Roshan mustaqbil ki taraf — I-14, Islamabad</p><p>Nursery se Class 10 tak • Session 2026–2027 • Mid Term Exam 2026</p>
    <div style="margin-top:16px; display:flex; gap:8px; justify-content:center; flex-wrap:wrap">
      <button class="btn btn-gold" data-webtab="admissions">Dakhla Lein</button>
      <button class="btn btn-ghost" data-webtab="result" style="color:#f2ecd9; border-color:rgba(255,255,255,.4)">Result Check Karein</button>
    </div></div>
    <div class="stat-cards" style="margin-top:14px">
      <div class="glass stat-card"><div class="k">Talaba</div><div class="v">${DB.students.length}</div></div>
      <div class="glass stat-card"><div class="k">Asatza</div><div class="v">${DB.teachers.length}</div></div>
      <div class="glass stat-card"><div class="k">Classes</div><div class="v">${CLASSES.length}</div></div>
      <div class="glass stat-card"><div class="k">Session</div><div class="v" style="font-size:20px">2026–27</div></div>
    </div>
    <div class="sec-head"><h2>Taza Notices</h2></div>
    <div class="glass">${DB.notices.slice(0,3).map(n => `<div class="notice-item"><h4>${esc(n.title)}</h4><p>${esc(n.body)}</p><div class="meta">${fmtDate(n.date)}</div></div>`).join('')}</div>`;
  else if (tab === 'about') body = `
    <div class="glass card-pad"><h2 style="margin-top:0">Hamare Baray Mein</h2>
    <p>Sunrise School System, I-14 Islamabad mein waqeh aik behtareen taleemi idara hai. Hamara maqsad har bache ko achhi taleem, achha ikhlaq aur roshan mustaqbil dena hai.</p>
    <div class="kv"><span class="k">Principal</span><span class="v">Nouman Asif</span></div>
    <div class="kv"><span class="k">Pata</span><span class="v">I-14, Islamabad</span></div>
    <div class="kv"><span class="k">Session</span><span class="v">2026–2027</span></div>
    <div class="kv"><span class="k">Classes</span><span class="v">Nursery – Class 10</span></div>
    <div class="kv"><span class="k">Term</span><span class="v">Mid Term Exam 2026</span></div></div>`;
  else if (tab === 'academics') body = `
    <div class="glass card-pad"><h2 style="margin-top:0">Academics</h2><p>Nursery se Class 10 tak — English, Urdu, Maths, Science, Islamiat aur Pakistan Studies.</p></div>
    <div class="glass" style="margin-top:14px">${CLASSES.map(c => { const n = DB.students.filter(s => s.className === c).length; const t = DB.teachers.find(x => x.classAssigned === c) || DB.teachers.find(x => x.classAssigned.includes(c));
      return `<div class="row-item"><div class="avatar" style="background:#1d7a52">📚</div><div class="grow"><div class="nm">${esc(c)}</div><div class="meta">${n} talaba • ${t ? esc(t.name) + ' (' + esc(t.subject) + ')' : 'Class teacher'}</div></div></div>`; }).join('')}</div>`;
  else if (tab === 'admissions') body = `
    <div class="glass card-pad"><h2 style="margin-top:0">Dakhla — Session 2026–2027</h2>
    <p>Dakhle jari hain! Nursery se Class 10 tak dakhla lein. Form bharein — Application No. foran mil jaye ga.</p>
    <button class="btn btn-gold btn-block" data-nav="admissions">Dakhla Form Bharein</button>
    <div class="kv" style="margin-top:14px"><span class="k">School</span><span class="v">I-14, Islamabad</span></div>
    <div class="kv"><span class="k">Principal</span><span class="v">Nouman Asif</span></div>
    <div class="kv"><span class="k">Ab tak applications</span><span class="v">${DB.admissions.length}</span></div></div>`;
  else if (tab === 'contact') body = `
    <div class="glass card-pad"><h2 style="margin-top:0">Rabta Karein</h2>
    <div class="kv"><span class="k">School</span><span class="v">Sunrise School System</span></div>
    <div class="kv"><span class="k">Pata</span><span class="v">I-14, Islamabad</span></div>
    <div class="kv"><span class="k">Principal</span><span class="v">Nouman Asif</span></div>
    <div class="kv"><span class="k">Session</span><span class="v">2026–2027</span></div>
    <p style="color:var(--muted)">School timings: Subah 8:30 – Dopahar 1:30 (sardiyon ki timings). Dakhla ya fee ke baray mein school office se rabta karein.</p>
    <a class="btn btn-emerald btn-block" href="${waLink('03001234567', 'Assalam-o-Alaikum, Sunrise School System se rabta karna hai.')}" target="_blank" rel="noopener">💬 WhatsApp par Rabta Karein</a></div>`;
  else body = `
    <div class="glass card-pad"><h2 style="margin-top:0">Result Check — Mid Term Exam 2026</h2>
    <p style="color:var(--muted)">Apni class aur roll number se result check karein.</p>
    <div class="searchbar" style="margin-bottom:0">
      <select id="webClass" style="flex:1">${CLASSES.map(c => `<option ${F.webClass===c ? 'selected' : ''}>${c}</option>`).join('')}</select>
      <input type="text" id="webRoll" placeholder="Roll No" value="${esc(F.webRoll)}" style="flex:1" />
      <button class="btn btn-gold" id="webCheckBtn">Check Karein</button>
    </div><div id="webResOut" style="margin-top:12px"></div></div>`;
  return `
  <div class="sec-head" style="margin-top:0"><h2>School Website</h2><span class="sub">Sunrise School System • I-14, Islamabad</span></div>
  <div class="web-nav">${tabs.map(([id,label]) => `<button class="chip ${tab===id ? 'on' : ''}" data-webtab="${id}">${label}</button>`).join('')}</div>
  ${body}`;
}

/* ================= MORE / SETTINGS ================= */
function vMore(){
  return `
  <div class="sec-head" style="margin-top:0"><h2>More</h2><span class="sub">Tamam sections</span></div>
  <div class="more-grid">
    ${NAV.filter(n => !TABS.includes(n.id) && n.id !== 'more').map(n => `<button class="glass more-tile" data-nav="${n.id}"><span class="tic">${n.icon}</span><b>${n.label}</b><span>Kholein</span></button>`).join('')}
  </div>
  <div class="sec-head"><h2>Settings</h2><span class="sub">School ki maloomat</span></div>
  <div class="glass card-pad">
    <div class="kv"><span class="k">School</span><span class="v">${esc(DB.school.name)}</span></div>
    <div class="kv"><span class="k">Pata</span><span class="v">${esc(DB.school.address)}</span></div>
    <div class="kv"><span class="k">Principal</span><span class="v">${esc(DB.school.principal)}</span></div>
    <div class="kv"><span class="k">Session</span><span class="v">${esc(DB.school.session)}</span></div>
    <div class="kv"><span class="k">Term</span><span class="v">${esc(DB.school.term)}</span></div>
    <div class="kv"><span class="k">Mode</span><span class="v">${esc(mode)}</span></div>
    <div class="kv"><span class="k">Data</span><span class="v">Is browser mein save (localStorage)</span></div>
    <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:16px">
      <button class="btn btn-ghost" id="modeToggleBtn">Mode Badlein (${mode === 'Principal' ? 'Teacher' : 'Principal'})</button>
      <button class="btn btn-ghost" id="themeToggleBtn">Theme Badlein</button>
      <button class="btn btn-ghost" id="resetBtn" style="border-color:var(--red); color:var(--red-fg)">🔄 Demo Data Reset Karein</button>
    </div>
    <p style="color:var(--muted); font-size:13px; margin-top:12px">Demo data reset se tamam tabdeeliyan khatam ho jayein gi aur shuru wala seed data wapas aa jaye ga.</p>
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
  root.innerHTML = html + '<div class="no-print" style="text-align:center; margin-top:18px"><button onclick="window.print()" style="padding:12px 24px; font-size:16px; border-radius:12px; background:#1d7a52; color:#fff; border:0; cursor:pointer">🖨️ Print Karein</button> <button onclick="document.body.classList.remove(\'printing\'); document.getElementById(\'printRoot\').innerHTML=\'\'" style="padding:12px 24px; font-size:16px; border-radius:12px; cursor:pointer">Band Karein</button></div>';
  document.body.classList.add('printing');
  window.scrollTo({ top:0 });
}
function showDoc(html){
  openSheet('Print Preview', '<div style="margin-bottom:12px"><button class="btn btn-gold btn-block" id="doPrintBtn">🖨️ Print Karein</button></div>' + html);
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
  const allP = $('#markAllP'); if (allP) allP.addEventListener('click', ()=> { DB.students.filter(s => F.attClass === 'All' || s.className === F.attClass).forEach(s => { DB.attendance[F.attDate] = DB.attendance[F.attDate] || {}; DB.attendance[F.attDate][s.id] = 'P'; }); saveDB(); render(); toast('Sab hazir mark ho gaye'); });
  const allA = $('#markAllA'); if (allA) allA.addEventListener('click', ()=> { DB.students.filter(s => F.attClass === 'All' || s.className === F.attClass).forEach(s => { DB.attendance[F.attDate] = DB.attendance[F.attDate] || {}; DB.attendance[F.attDate][s.id] = 'A'; }); saveDB(); render(); toast('Sab ghair hazir mark ho gaye'); });

  const fm = $('#feeMonth'); if (fm) fm.addEventListener('change', e => { F.feeMonth = e.target.value; render(); });
  const fs = $('#feeSearch'); if (fs) fs.addEventListener('input', e => { F.feeQ = e.target.value; const pos = e.target.selectionStart; render(); const n = $('#feeSearch'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } });
  document.querySelectorAll('[data-pay]').forEach(b => b.addEventListener('click', ()=> openPaymentForm(b.dataset.pay)));

  const rc = $('#resClass'); if (rc) rc.addEventListener('change', e => { F.resClass = e.target.value; render(); });
  const rr = $('#resRoll'); if (rr) rr.addEventListener('input', e => { F.resRoll = e.target.value; });
  const rcb = $('#resCheckBtn'); if (rcb) rcb.addEventListener('click', ()=> checkResult(F.resClass, $('#resRoll').value));
  document.querySelectorAll('[data-marks]').forEach(b => b.addEventListener('click', ()=> openMarksForm(b.dataset.marks)));

  const admForm = $('#admForm');
  if (admForm) admForm.addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const nums = DB.admissions.map(a => Number(a.appNo.replace('SUN-2026-','')));
    const appNo = 'SUN-2026-' + String((nums.length ? Math.max(...nums) : 0) + 1).padStart(4,'0');
    DB.admissions.unshift({ id:'A' + Date.now().toString().slice(-4), appNo:appNo, studentName:fd.get('studentName').trim(), fatherName:fd.get('fatherName').trim(), gender:fd.get('gender'), classApplied:fd.get('classApplied'), phone:fd.get('phone').trim(), prevSchool:fd.get('prevSchool').trim() || '—', address:fd.get('address').trim(), status:'Pending', date:todayISO() });
    saveDB(); render();
    toast('Application jama ho gayi — ' + appNo);
  });
  const admStatus = $('#admStatus'); if (admStatus) admStatus.addEventListener('change', e => { F.admStatus = e.target.value; render(); });

  const nf = $('#noticeForm');
  if (nf) nf.addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    DB.notices.unshift({ id:'N' + Date.now().toString().slice(-4), title:fd.get('title').trim(), body:fd.get('body').trim(), audience:fd.get('audience'), date:todayISO() });
    saveDB(); render(); toast('Notice lag gaya');
  });

  const cs = $('#certStudent'); if (cs) cs.addEventListener('change', e => { certStudentId = e.target.value || null; render(); });
  const cc = $('#charCertBtn'); if (cc) cc.addEventListener('click', ()=> { const s = studentById(certStudentId); if (s) showDoc(certHTML('Character', s)); });
  const lc = $('#leaveCertBtn'); if (lc) lc.addEventListener('click', ()=> { const s = studentById(certStudentId); if (s) showDoc(certHTML('Leaving', s)); });

  const wc = $('#webClass'); if (wc) wc.addEventListener('change', e => { F.webClass = e.target.value; });
  const wr = $('#webRoll'); if (wr) wr.addEventListener('input', e => { F.webRoll = e.target.value; });
  const wb = $('#webCheckBtn'); if (wb) wb.addEventListener('click', ()=> checkResult(F.webClass, $('#webRoll').value));

  const mt = $('#modeToggleBtn'); if (mt) mt.addEventListener('click', toggleMode);
  const tt = $('#themeToggleBtn'); if (tt) tt.addEventListener('click', toggleTheme);
  const rb = $('#resetBtn'); if (rb) rb.addEventListener('click', ()=> { if (confirm('Demo data reset karein? Tamam tabdeeliyan khatam ho jayein gi.')) resetDB(); });
}

/* ================= INIT ================= */
function toggleMode(){
  mode = mode === 'Principal' ? 'Teacher' : 'Principal';
  localStorage.setItem('sss-mode', mode);
  render();
  toast(mode === 'Principal' ? 'Principal mode on — salary nazar aa rahi hai' : 'Teacher mode on — salary chhupi hui hai');
}
function toggleTheme(){
  const root = document.documentElement;
  const cur = root.getAttribute('data-theme') || 'dark';
  const next = cur === 'dark' ? 'light' : 'dark';
  root.setAttribute('data-theme', next);
  localStorage.setItem('sss-theme', next);
}
(function init(){
  const savedTheme = localStorage.getItem('sss-theme');
  if (savedTheme) document.documentElement.setAttribute('data-theme', savedTheme);
  loadDB();
  $('#modeChip').addEventListener('click', toggleMode);
  $('#themeBtn').addEventListener('click', toggleTheme);
  $('#sheetBack').addEventListener('click', closeSheet);
  // Delegation: ye buttons sheet ya result-check output mein baad mein inject hote hain
  document.addEventListener('click', e => {
    const rep = e.target.closest('[data-report]');
    if (rep) { showDoc(reportCardHTML(rep.dataset.id)); return; }
    const oa = e.target.closest('[data-open-admission]');
    if (oa) { openAdmissionDetail(oa.dataset.openAdmission); return; }
    const ap = e.target.closest('[data-approve-adm]');
    if (ap) { approveAdmission(ap.dataset.approveAdm); return; }
    const rj = e.target.closest('[data-reject-adm]');
    if (rj) { const a = DB.admissions.find(x => x.id === rj.dataset.rejectAdm); if (a) { a.status = 'Rejected'; saveDB(); closeSheet(); render(); toast('Application reject ho gayi'); } return; }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
  render();
})();
