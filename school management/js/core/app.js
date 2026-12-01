/* =========================================================
   EDUMANAGE - COMPLETE FRONT-END SCHOOL MANAGEMENT APP
   HTML + CSS + Vanilla JavaScript + LocalStorage
   Demo application: use a real backend for production.
========================================================= */

const $ = (id) => document.getElementById(id);
const DEFAULT_PHOTO = "images/default-avatar.png";
const STUDENTS_KEY = "eduManageStudents";
const PER_PAGE = 8;
let studentPage = 1;
let selectedPhoto = "";
let activeModule = "dashboard";

const read = (key, fallback = []) => {
    try { const value = JSON.parse(localStorage.getItem(key)); return value ?? fallback; }
    catch { return fallback; }
};
const write = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (error) { console.error(error); toast("Could not save. Browser storage may be full; reduce photo sizes."); return false; }
};
const esc = (value) => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function toast(message) {
    const host = $("toastContainer"); if (!host) { alert(message); return; }
    const item = document.createElement("div"); item.className = "toast"; item.textContent = message; host.append(item);
    setTimeout(() => item.remove(), 3500);
}
function recordActivity(message) {
    const items = read("eduManageActivity", []); items.unshift({ message, date: new Date().toISOString() });
    write("eduManageActivity", items.slice(0, 30)); renderActivity();
}
function renderActivity() {
    const host = $("activityList"); if (!host) return;
    const items = read("eduManageActivity", []);
    host.innerHTML = items.length ? items.slice(0, 6).map(x => `<div class="activity-item"><span>${esc(x.message)}</span><small>${new Date(x.date).toLocaleString()}</small></div>`).join("") : '<p class="muted">No recent activity yet.</p>';
}
function getStudents() { return read(STUDENTS_KEY, []); }
function saveStudents(data) { return write(STUDENTS_KEY, data); }
function nextStudentCode() {
    const ids = getStudents().map(x => Number(String(x.studentId || "").replace(/\D/g, ""))).filter(Number.isFinite);
    return `STU-${String(Math.max(0, ...ids) + 1).padStart(4, "0")}`;
}

// ---------------- STUDENT MANAGEMENT ----------------
function openStudentModal(id = "") {
    const form = $("studentForm"); form.reset(); selectedPhoto = "";
    $("studentRecordId").value = ""; $("studentPhotoPreview").src = DEFAULT_PHOTO;
    $("studentModalTitle").textContent = id ? "Edit Student" : "Add New Student";
    if (id) {
        const s = getStudents().find(x => x.id === id); if (!s) return toast("Student not found.");
        const fields = { studentRecordId:"id", studentId:"studentId", fullName:"fullName", gender:"gender", dateOfBirth:"dateOfBirth", email:"email", phone:"phone", address:"address", department:"department", program:"program", academicYear:"academicYear", enrollmentDate:"enrollmentDate", studentStatus:"status" };
        Object.entries(fields).forEach(([element, key]) => { if ($(element)) $(element).value = s[key] || ""; });
        selectedPhoto = s.photo || ""; $("studentPhotoPreview").src = selectedPhoto || DEFAULT_PHOTO;
    } else {
        $("studentId").value = nextStudentCode();
        $("enrollmentDate").value = new Date().toISOString().slice(0,10);
    }
    $("studentModal").style.display = "flex";
}
function closeStudentModal() { $("studentModal").style.display = "none"; $("studentForm").reset(); selectedPhoto = ""; $("studentPhotoPreview").src = DEFAULT_PHOTO; }
function studentDetails(id) {
    const s = getStudents().find(x => x.id === id); if (!s) return toast("Student not found.");
    const values = { detailsStudentName:s.fullName, detailsStudentId:s.studentId, detailsStudentStatus:s.status, detailsGender:s.gender, detailsDateOfBirth:s.dateOfBirth, detailsEmail:s.email, detailsPhone:s.phone, detailsAddress:s.address, detailsDepartment:s.department, detailsProgram:s.program, detailsAcademicYear:s.academicYear, detailsEnrollmentDate:s.enrollmentDate };
    Object.entries(values).forEach(([key, value]) => { if ($(key)) $(key).textContent = value || "-"; });
    const img = $("detailsStudentPhoto"); img.src = s.photo || DEFAULT_PHOTO; img.onerror = () => { img.onerror = null; img.src = DEFAULT_PHOTO; };
    $("studentDetailsModal").hidden = false;
}
function closeStudentDetails() { if ($("studentDetailsModal")) $("studentDetailsModal").hidden = true; }
function filteredStudents() {
    const q = ($("studentSearchInput")?.value || "").trim().toLowerCase();
    const status = $("studentStatusFilter")?.value || "All", gender = $("studentGenderFilter")?.value || "All", sort = $("studentSort")?.value || "newest";
    const rows = getStudents().filter(s => [s.fullName,s.studentId,s.email,s.department,s.program,s.phone].join(" ").toLowerCase().includes(q) && (status === "All" || s.status === status) && (gender === "All" || s.gender === gender));
    rows.sort((a,b) => ({ newest:()=>new Date(b.enrollmentDate)-new Date(a.enrollmentDate), oldest:()=>new Date(a.enrollmentDate)-new Date(b.enrollmentDate), "name-asc":()=>String(a.fullName).localeCompare(String(b.fullName)), "name-desc":()=>String(b.fullName).localeCompare(String(a.fullName)), "id-asc":()=>String(a.studentId).localeCompare(String(b.studentId),undefined,{numeric:true}), "id-desc":()=>String(b.studentId).localeCompare(String(a.studentId),undefined,{numeric:true}) }[sort] || (()=>0))());
    return rows;
}
function renderStudents() {
    const body = $("studentsTableBody"); if (!body) return;
    const rows = filteredStudents(), pages = Math.max(1, Math.ceil(rows.length / PER_PAGE)); studentPage = Math.min(studentPage, pages);
    body.replaceChildren();
    rows.slice((studentPage-1)*PER_PAGE, studentPage*PER_PAGE).forEach(s => {
        const tr = document.createElement("tr");
        const photo = esc(s.photo || DEFAULT_PHOTO);
        tr.innerHTML = `<td><div class="student-name-cell"><img class="student-table-photo" src="${photo}" alt="" onerror="this.onerror=null;this.src='${DEFAULT_PHOTO}'"><span>${esc(s.fullName)}</span></div></td><td>${esc(s.studentId)}</td><td>${esc(s.gender)}</td><td>${esc(s.department)}</td><td>${esc(s.program)}</td><td>${esc(s.status)}</td><td>${esc(s.enrollmentDate)}</td><td class="action-buttons"><button type="button" class="icon-button" title="View" data-action="view" data-id="${esc(s.id)}"><i class="fa-solid fa-eye"></i></button><button type="button" class="icon-button" title="Edit" data-action="edit" data-id="${esc(s.id)}"><i class="fa-solid fa-pen"></i></button><button type="button" class="icon-button" title="Delete" data-action="delete" data-id="${esc(s.id)}"><i class="fa-solid fa-trash"></i></button></td>`;
        body.append(tr);
    });
    $("studentsEmptyState").hidden = rows.length > 0;
    $("studentsTotalCount").textContent = getStudents().length;
    $("studentsActiveCount").textContent = getStudents().filter(s=>s.status === "Active").length;
    $("studentsInactiveCount").textContent = getStudents().filter(s=>s.status === "Inactive").length;
    $("studentsPageInfo").textContent = `Page ${studentPage} of ${pages}`;
    $("studentsPreviousPage").disabled = studentPage <= 1; $("studentsNextPage").disabled = studentPage >= pages;
}
function saveStudent(event) {
    event.preventDefault(); const rows = getStudents(), id = $("studentRecordId").value;
    const email = $("email").value.trim().toLowerCase();
    if (rows.some(s => String(s.email).toLowerCase() === email && s.id !== id)) return toast("That student email is already registered.");
    const old = rows.find(s=>s.id===id);
    const s = { id:id || crypto.randomUUID(), studentId:$("studentId").value, fullName:$("fullName").value.trim(), gender:$("gender").value, dateOfBirth:$("dateOfBirth").value, email, phone:$("phone").value.trim(), address:$("address").value.trim(), department:$("department").value, program:$("program").value.trim(), academicYear:$("academicYear").value, enrollmentDate:$("enrollmentDate").value, status:$("studentStatus").value, photo:selectedPhoto || old?.photo || "", createdAt:old?.createdAt || new Date().toISOString() };
    if (id) rows[rows.findIndex(x=>x.id===id)] = s; else rows.push(s);
    if (!saveStudents(rows)) return; closeStudentModal(); studentPage=1; refreshDashboard(); renderStudents(); recordActivity(`${id ? "Updated" : "Added"} student ${s.fullName}`); toast(id ? "Student updated." : "Student added.");
}
function exportCSV(filename, rows, columns) {
    if (!rows.length) return toast("There are no records to export.");
    const cell = v => `"${String(v ?? "").replace(/"/g,'""')}"`;
    const csv = [columns.map(c=>cell(c.label)).join(","), ...rows.map(r=>columns.map(c=>cell(r[c.key])).join(","))].join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF"+csv], {type:"text/csv;charset=utf-8;"}));
    const a = document.createElement("a"); a.href=url; a.download=filename; a.click(); URL.revokeObjectURL(url);
}

// ---------------- GENERAL MODULES ----------------
const MODULES = {
 teachers: { title:"Teachers", singular:"Teacher", icon:"fa-chalkboard-user", fields:[ ["name","Full name","text",true], ["employeeId","Employee ID","text",true], ["email","Email","email",true], ["phone","Phone","tel"], ["department","Department","text"], ["qualification","Qualification","text"], ["hireDate","Hire date","date"], ["status","Status","select",["Active","Inactive","On Leave"]] ] },
 users:{title:"Users & Roles", singular:"User", icon:"fa-users", fields:[['name','Full name','text',true],['email','Email','email',true],['role','Role','select',['Admin','Teacher','Student']],['status','Status','select',['Active','Inactive']]], note:"Administrator-managed login accounts. Passwords are hashed in this browser demo."},
 departments:{title:"Departments", singular:"Department", icon:"fa-building", fields:[['name','Department name','text',true],['code','Department code','text',true],['head','Head of department','text'],['description','Description','textarea']]},
 courses:{title:"Courses", singular:"Course", icon:"fa-book-open", fields:[['name','Course name','text',true],['code','Course code','text',true],['department','Department','text'],['credits','Credit hours','number'],['description','Description','textarea']]},
 classes:{title:"Classes & Sections", singular:"Class", icon:"fa-school", fields:[['name','Class name','text',true],['section','Section','text'],['academicYear','Academic year','text'],['room','Room','text'],['capacity','Capacity','number'],['teacher','Teacher','text']]},
 subjects:{title:"Subjects", singular:"Subject", icon:"fa-book", fields:[['name','Subject name','text',true],['code','Subject code','text',true],['course','Course','text'],['teacher','Teacher','text'],['credits','Credit hours','number']]},
 enrollments:{title:"Enrollments", singular:"Enrollment", icon:"fa-user-plus", fields:[['student','Student name / ID','text',true],['course','Course','text',true],['academicYear','Academic year','text'],['semester','Semester','select',['Semester 1','Semester 2','Summer']],['date','Enrollment date','date'],['status','Status','select',['Enrolled','Completed','Withdrawn']]]},
 attendance:{title:"Attendance", singular:"Attendance record", icon:"fa-calendar-check", fields:[['student','Student name / ID','text',true],['date','Date','date',true],['course','Course / Class','text'],['status','Attendance status','select',['Present','Absent','Late','Excused']],['remarks','Remarks','textarea']]},
 examinations:{title:"Examinations", singular:"Examination", icon:"fa-file-lines", fields:[['name','Exam name','text',true],['course','Course / Subject','text',true],['date','Exam date','date'],['type','Exam type','select',['Quiz','Midterm','Final','Practical']],['totalMarks','Total marks','number'],['status','Status','select',['Planned','Completed','Cancelled']]]},
 grades:{title:"Grades", singular:"Grade", icon:"fa-chart-line", fields:[['student','Student name / ID','text',true],['course','Course / Subject','text',true],['exam','Examination','text'],['score','Score','number',true],['outOf','Out of','number'],['letter','Letter grade','select',['A','B','C','D','F']],['remarks','Remarks','textarea']]},
 payments:{title:"Fees & Payments", singular:"Payment", icon:"fa-money-bill-wave", fields:[['student','Student name / ID','text',true],['description','Fee description','text',true],['amount','Amount (ETB)','number',true],['date','Payment date','date'],['method','Payment method','select',['Cash','Bank Transfer','Mobile Money','Other']],['reference','Reference number','text'],['status','Status','select',['Paid','Pending','Overdue']]]},
 timetable:{title:"Timetable", singular:"Timetable entry", icon:"fa-clock", fields:[['day','Day','select',['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']],['start','Start time','time'],['end','End time','time'],['course','Course / Subject','text',true],['class','Class / Room','text'],['teacher','Teacher','text']]},
 announcements:{title:"Announcements", singular:"Announcement", icon:"fa-bullhorn", fields:[['title','Title','text',true],['audience','Audience','select',['Everyone','Students','Teachers','Administrators']],['date','Publish date','date'],['message','Message','textarea',true],['status','Status','select',['Published','Draft']]]},
 notifications:{title:"Notifications", singular:"Notification", icon:"fa-bell", fields:[['title','Title','text',true],['recipient','Recipient','text'],['date','Date','date'],['message','Message','textarea',true],['status','Status','select',['Unread','Read']]]},
 reports:{title:"Reports & Analytics", singular:"Report", icon:"fa-chart-pie", fields:[['name','Report name','text',true],['type','Report type','select',['Student','Attendance','Academic','Financial']],['date','Generated date','date'],['description','Description','textarea']], report:true},
 settings:{title:"Settings", singular:"Setting", icon:"fa-gear", settings:true},
 profile:{title:"My Profile", singular:"Profile", icon:"fa-user", profile:true}
};
function moduleKey(name) { return `eduManage_${name}`; }
function moduleRows(name) { return name === "users" ? read("eduManageUsers", []) : read(moduleKey(name), []); }
function saveModuleRows(name, rows) { return name === "users" ? write("eduManageUsers", rows) : write(moduleKey(name), rows); }
async function hashAccountPassword(password, salt) {
    const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({name:"PBKDF2", salt:new TextEncoder().encode(salt), iterations:100000, hash:"SHA-256"}, material, 256);
    return Array.from(new Uint8Array(bits)).map(b=>b.toString(16).padStart(2,"0")).join("");
}
function createModulePage(name) {
    if ($(name+"Page")) return;
    const cfg = MODULES[name]; if (!cfg) return;
    const section = document.createElement("section"); section.id=name+"Page"; section.className="page-content module-page"; section.hidden=true;
    section.innerHTML = `<div class="page-header"><div><h2>${cfg.title}</h2><p>Manage and maintain ${cfg.title.toLowerCase()} records.</p></div><div class="module-header-actions">${!cfg.settings&&!cfg.profile?`<button class="secondary-button" data-module-export="${name}"><i class="fa-solid fa-file-csv"></i> Export CSV</button><button class="primary-button" data-module-add="${name}"><i class="fa-solid fa-plus"></i> Add ${cfg.singular}</button>`:''}</div></div><div class="content-card"><div class="module-toolbar"><input type="search" data-module-search="${name}" placeholder="Search ${cfg.title.toLowerCase()}..."><span class="module-count" id="${name}Count">0 records</span></div><div class="table-responsive"><table class="data-table"><thead id="${name}Head"></thead><tbody id="${name}Body"></tbody></table></div><div class="empty-state" id="${name}Empty" hidden><i class="fa-solid ${cfg.icon}"></i><p>No records yet. Add your first record.</p></div></div>`;
    $("toastContainer").before(section);
    if (cfg.settings) renderSettings(section);
    else if (cfg.profile) renderProfile(section);
    else renderModule(name);
}
function renderModule(name) {
    const cfg=MODULES[name]; if (!cfg || cfg.settings || cfg.profile) return;
    const head=$(name+"Head"), body=$(name+"Body"); if (!head || !body) return;
    const cols=cfg.fields.map(f=>f[1]); head.innerHTML=`<tr>${cols.map(x=>`<th>${esc(x)}</th>`).join("")}<th>Actions</th></tr>`;
    const rows=moduleRows(name); body.replaceChildren();
    rows.forEach(r=>{ const tr=document.createElement("tr"); tr.innerHTML=cfg.fields.map(f=>`<td>${esc(r[f[0]])}</td>`).join("")+`<td class="action-buttons"><button class="icon-button" title="Edit" data-module-edit="${esc(r.id)}" data-module="${name}"><i class="fa-solid fa-pen"></i></button><button class="icon-button" title="Delete" data-module-delete="${esc(r.id)}" data-module="${name}"><i class="fa-solid fa-trash"></i></button></td>`; body.append(tr); });
    $(name+"Count").textContent=`${rows.length} record${rows.length===1?'':'s'}`; $(name+"Empty").hidden=rows.length>0;
}
function moduleForm(name, existing={}) {
    const cfg=MODULES[name]; const overlay=document.createElement("div"); overlay.className="generic-modal-overlay"; overlay.id="genericModuleModal";
    const fields=cfg.fields.map(f=>{ const [key,label,type,requiredOrOptions,maybeOptions]=f; const required=requiredOrOptions===true || maybeOptions===true; const options=Array.isArray(requiredOrOptions)?requiredOrOptions:Array.isArray(maybeOptions)?maybeOptions:null; let control;
        if(options) control=`<select name="${key}" ${required?'required':''}><option value="">Select ${label.toLowerCase()}</option>${options.map(o=>`<option ${existing[key]===o?'selected':''}>${esc(o)}</option>`).join("")}</select>`;
        else if(type==="textarea") control=`<textarea name="${key}" rows="3" ${required?'required':''}>${esc(existing[key]||"")}</textarea>`;
        else control=`<input name="${key}" type="${type}" value="${esc(existing[key]||"")}" ${required?'required':''} ${type==='number'?'min="0"':''}>`;
        return `<label class="generic-field"><span>${label}${required?' *':''}</span>${control}</label>`;
    }).join("");
    const accountFields = name === "users" ? `<label class="generic-field"><span>Password ${existing.id ? "(leave blank to keep current)" : "*"}</span><input name="password" type="password" minlength="8" ${existing.id ? "" : "required"} autocomplete="new-password"></label>` : "";
    overlay.innerHTML=`<div class="generic-modal-card" role="dialog" aria-modal="true"><div class="generic-modal-heading"><h2>${existing.id?'Edit':'Add'} ${cfg.singular}</h2><button type="button" class="icon-button" data-modal-close aria-label="Close"><i class="fa-solid fa-xmark"></i></button></div><form id="genericModuleForm"><div class="generic-form-grid">${fields}${accountFields}</div><div class="modal-footer"><button type="button" class="secondary-button" data-modal-close>Cancel</button><button class="primary-button" type="submit">Save ${cfg.singular}</button></div></form></div>`;
    document.body.append(overlay);
    overlay.querySelectorAll("[data-modal-close]").forEach(b=>b.addEventListener("click",()=>overlay.remove()));
    overlay.addEventListener("click",e=>{if(e.target===overlay)overlay.remove();});
    overlay.querySelector("form").addEventListener("submit",async e=>{e.preventDefault(); const data=Object.fromEntries(new FormData(e.currentTarget).entries()); cfg.fields.forEach(f=>{if(f[2]==="number") data[f[0]]=data[f[0]]===""?"":Number(data[f[0]]);}); const rows=moduleRows(name);
        if(name==="grades" && data.outOf!=="" && data.outOf!==undefined && Number(data.score)>Number(data.outOf))return toast("Score cannot be greater than the maximum marks.");
        if(name==="timetable" && data.start && data.end && data.start>=data.end)return toast("End time must be later than start time.");
        if(name==="payments" && Number(data.amount)<=0)return toast("Payment amount must be greater than zero.");
        if(name==="attendance" && rows.some(r=>r.student===data.student&&r.date===data.date&&r.course===data.course&&r.id!==existing.id))return toast("An attendance record already exists for this student, date and course.");
        if(name==="users"){const email=data.email.trim().toLowerCase();if(rows.some(u=>u.email===email&&u.id!==existing.id))return toast("That email already has an account.");data.email=email;const password=data.password;delete data.password;if(!existing.id&&!password)return toast("Password is required.");if(password){if(password.length<8)return toast("Password must be at least 8 characters.");const salt=Array.from(crypto.getRandomValues(new Uint8Array(16))).map(b=>b.toString(16).padStart(2,"0")).join("");data.salt=salt;data.passwordHash=await hashAccountPassword(password,salt);}}
        if(existing.id){const i=rows.findIndex(x=>x.id===existing.id);if(i>=0)rows[i]={...rows[i],...data};}else rows.unshift({id:name==="users"?"USR-"+Date.now():crypto.randomUUID(),createdAt:new Date().toISOString(),...data});if(saveModuleRows(name,rows)){overlay.remove();renderModule(name);refreshDashboard();recordActivity(`${existing.id?"Updated":"Added"} ${cfg.singular.toLowerCase()}`);toast(`${cfg.singular} saved successfully.`);}});
}
function renderSettings(section) {
    section.querySelector(".content-card").innerHTML=`<div class="settings-grid"><div class="settings-panel"><h3>Appearance</h3><p>Choose your preferred dashboard theme.</p><button class="secondary-button" id="settingsThemeButton">Toggle light / dark mode</button></div><div class="settings-panel"><h3>Data backup</h3><p>Export all EduManage records into one JSON backup file.</p><button class="primary-button" id="backupDataButton">Download backup</button><label class="generic-field"><span>Restore backup JSON</span><input type="file" id="restoreDataInput" accept="application/json"></label></div><div class="settings-panel danger-panel"><h3>Reset demo data</h3><p>Delete all EduManage records from this browser. This cannot be undone.</p><button class="danger-button" id="resetDataButton">Reset all data</button></div></div>`;
    $("settingsThemeButton").onclick=toggleTheme;
    $("backupDataButton").onclick=()=>{const data={}; for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith("eduManage"))data[k]=read(k,null);} const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="edumanage-backup.json";a.click();URL.revokeObjectURL(url);};
    $("restoreDataInput").onchange=async e=>{const file=e.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text());Object.entries(data).forEach(([k,v])=>{if(k.startsWith("eduManage"))localStorage.setItem(k,JSON.stringify(v));});toast("Backup restored. Reloading...");location.reload();}catch{toast("Invalid backup file.");}};
    $("resetDataButton").onclick=()=>{if(!confirm("Permanently clear all EduManage demo records from this browser?"))return;Object.keys(localStorage).filter(k=>k.startsWith("eduManage_")||k===STUDENTS_KEY||k==="eduManageActivity").forEach(k=>localStorage.removeItem(k));toast("Demo records cleared.");location.reload();};
}
function readSessionStorage(){try{return JSON.parse(sessionStorage.getItem("eduManageSession")||"null");}catch{return null;}}
function renderProfile(section) {
    const session=read("eduManageSession",null)||readSessionStorage()||{};
    const user=read("eduManageUsers",[]).find(u=>u.id===session.id)||session;
    section.querySelector(".content-card").innerHTML=`<div class="profile-summary"><div class="profile-avatar-large">${esc((user.name||"U").charAt(0).toUpperCase())}</div><div><h3>${esc(user.name||"User")}</h3><p>${esc(user.email||"")}</p><span>${esc(user.role||"Member")}</span></div></div><p>Your account details are managed by the administrator.</p>`;
}
function showModule(name) {
    activeModule=name;
    document.querySelectorAll(".dashboard-content,.page-content").forEach(p=>p.hidden=true);
    if(name!=="dashboard" && name!=="students") createModulePage(name);
    const target=name==="dashboard"?$("dashboard"):name==="students"?$("studentsPage") : $(name+"Page");
    if(target)target.hidden=false;
    const cfg=MODULES[name]; $("pageTitle").textContent=name==="dashboard"?"Dashboard":name==="students"?"Students":cfg?.title||name;
    document.querySelectorAll(".nav-link").forEach(a=>a.classList.toggle("active",a.dataset.page===name));
    if(name==="students")renderStudents(); else if(MODULES[name]&&!MODULES[name].settings&&!MODULES[name].profile)renderModule(name);
    if(name==="dashboard")refreshDashboard();
    $("sidebar")?.classList.remove("active"); $("profileDropdown")?.style.setProperty("display","none");
}

// ---------------- DASHBOARD, REPORTS AND CHARTS ----------------
function setText(id,value){if($(id))$(id).textContent=value;}
function drawCanvas(id, values, labels) {
    const canvas=$(id); if(!canvas)return; const ctx=canvas.getContext("2d"); if(!ctx)return;
    const w=canvas.clientWidth||canvas.width||500,h=canvas.clientHeight||canvas.height||220; const ratio=window.devicePixelRatio||1; canvas.width=w*ratio;canvas.height=h*ratio;ctx.scale(ratio,ratio);ctx.clearRect(0,0,w,h);
    const max=Math.max(1,...values), pad=28, barW=(w-pad*2)/Math.max(1,values.length)*.55;
    values.forEach((v,i)=>{const x=pad+i*((w-pad*2)/Math.max(1,values.length))+barW*.4;const bh=(h-55)*(v/max);ctx.fillStyle="#3978e8";ctx.fillRect(x,h-30-bh,barW,bh);ctx.fillStyle=getComputedStyle(document.body).color;ctx.font="11px sans-serif";ctx.textAlign="center";ctx.fillText(labels[i]||"",x+barW/2,h-10);});
}
function refreshDashboard() {
    const students=getStudents(), teachers=moduleRows("teachers"), courses=moduleRows("courses"), departments=moduleRows("departments"), attendance=moduleRows("attendance");
    setText("totalStudents",students.length);setText("activeStudents",students.filter(s=>s.status==="Active").length);setText("inactiveStudents",students.filter(s=>s.status==="Inactive").length);
    setText("totalTeachers",teachers.length);setText("totalCourses",courses.length);setText("totalDepartments",departments.length);
    const present=attendance.filter(a=>a.status==="Present"||a.status==="Late").length;setText("attendanceRate",attendance.length?`${Math.round(present/attendance.length*100)}%`:"0%");
    const byYear={};students.forEach(s=>{const y=(s.enrollmentDate||"").slice(0,4)||"Unknown";byYear[y]=(byYear[y]||0)+1;});const years=Object.keys(byYear).sort().slice(-6);drawCanvas("enrollmentChart",years.map(y=>byYear[y]),years);
    const byStatus=["Present","Absent","Late","Excused"].map(st=>attendance.filter(a=>a.status===st).length);drawCanvas("attendanceChart",byStatus,["Present","Absent","Late","Excused"]);
    const recent=$("recentStudentsTable");if(recent){recent.replaceChildren();students.slice().sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt))).slice(0,5).forEach(s=>{const tr=document.createElement("tr");[s.fullName,s.studentId,s.department,s.program,s.status,s.enrollmentDate].forEach(v=>{const td=document.createElement("td");td.textContent=v||"-";tr.append(td);});recent.append(tr);});if($("recentStudentsEmpty"))$("recentStudentsEmpty").style.display=students.length?"none":"block";}
    renderActivity();
}

// ---------------- UI EVENTS ----------------
function toggleTheme(){const dark=document.body.classList.toggle("dark-theme");localStorage.setItem("eduManageTheme",dark?"dark":"light");const b=$("themeToggle");if(b)b.innerHTML=dark?'<i class="fa-solid fa-sun"></i>':'<i class="fa-solid fa-moon"></i>';}
function applyTheme(){const dark=localStorage.getItem("eduManageTheme")==="dark";document.body.classList.toggle("dark-theme",dark);const b=$("themeToggle");if(b)b.innerHTML=dark?'<i class="fa-solid fa-sun"></i>':'<i class="fa-solid fa-moon"></i>';}
function initApp(){
    // Apply role-based navigation visibility (client-side demo permissions).
    const activeSession = read("eduManageSession", null) || readSessionStorage() || {};
    const role = activeSession.role || "Admin";
    const rolePages = {
        Admin: ["dashboard","students","teachers","users","departments","courses","classes","subjects","enrollments","attendance","examinations","grades","payments","timetable","announcements","notifications","reports","settings","profile"],
        Teacher: ["dashboard","students","courses","subjects","attendance","examinations","grades","timetable","announcements","notifications","reports","profile"],
        Student: ["dashboard","attendance","grades","timetable","announcements","notifications","profile"]
    };
    const allowed = rolePages[role] || rolePages.Student;
    document.querySelectorAll("[data-page]").forEach(link => { if (!allowed.includes(link.dataset.page)) link.hidden = true; });
    // Dynamic navigation: every sidebar module now opens a working page.
    document.querySelectorAll("[data-page]").forEach(link=>link.addEventListener("click",e=>{e.preventDefault();showModule(link.dataset.page);}));
    ["addStudentButton","studentsAddButton","quickAddStudent"].forEach(id=>$(id)?.addEventListener("click",()=>openStudentModal()));
    $("studentForm")?.addEventListener("submit",saveStudent);
    ["closeStudentModal","cancelStudentForm"].forEach(id=>$(id)?.addEventListener("click",closeStudentModal));
    $("studentModal")?.addEventListener("click",e=>{if(e.target.id==="studentModal")closeStudentModal();});
    $("studentPhoto")?.addEventListener("change",e=>{const f=e.target.files[0];if(!f)return;if(!["image/jpeg","image/png","image/webp"].includes(f.type)||f.size>1024*1024){toast("Choose JPG, PNG or WebP up to 1 MB.");e.target.value="";return;}const r=new FileReader();r.onload=()=>{selectedPhoto=r.result;$("studentPhotoPreview").src=selectedPhoto;};r.readAsDataURL(f);});
    $("studentsTableBody")?.addEventListener("click",e=>{const b=e.target.closest("button[data-action]");if(!b)return;const {action,id}=b.dataset;if(action==="view")studentDetails(id);if(action==="edit")openStudentModal(id);if(action==="delete"){const s=getStudents().find(x=>x.id===id);if(s&&confirm(`Delete ${s.fullName}?`)){saveStudents(getStudents().filter(x=>x.id!==id));renderStudents();refreshDashboard();recordActivity(`Deleted student ${s.fullName}`);toast("Student deleted.");}}});
    $("closeStudentDetails")?.addEventListener("click",closeStudentDetails);$("closeStudentDetailsFooter")?.addEventListener("click",closeStudentDetails);$("studentDetailsModal")?.addEventListener("click",e=>{if(e.target.id==="studentDetailsModal")closeStudentDetails();});
    document.addEventListener("keydown",e=>{if(e.key==="Escape"){closeStudentDetails();if($("genericModuleModal"))$("genericModuleModal").remove();}});
    ["studentSearchInput","studentStatusFilter","studentGenderFilter","studentSort"].forEach(id=>$(id)?.addEventListener("input",()=>{studentPage=1;renderStudents();}));
    $("studentsPreviousPage")?.addEventListener("click",()=>{studentPage=Math.max(1,studentPage-1);renderStudents();});$("studentsNextPage")?.addEventListener("click",()=>{studentPage++;renderStudents();});
    $("exportStudentsButton")?.addEventListener("click",()=>exportCSV("edumanage-students.csv",getStudents(),[{key:"studentId",label:"Student ID"},{key:"fullName",label:"Full name"},{key:"gender",label:"Gender"},{key:"dateOfBirth",label:"Date of birth"},{key:"email",label:"Email"},{key:"phone",label:"Phone"},{key:"department",label:"Department"},{key:"program",label:"Program"},{key:"academicYear",label:"Academic year"},{key:"status",label:"Status"},{key:"enrollmentDate",label:"Enrollment date"}]));
    $("globalSearch")?.addEventListener("input",e=>{const q=e.target.value.toLowerCase();if(q){showModule("students");$("studentSearchInput").value=q;renderStudents();}});
    $("themeToggle")?.addEventListener("click",toggleTheme);applyTheme();
    $("menuToggle")?.addEventListener("click",()=>$("sidebar")?.classList.add("active"));$("sidebarClose")?.addEventListener("click",()=>$("sidebar")?.classList.remove("active"));
    $("profileButton")?.addEventListener("click",()=>{const d=$("profileDropdown");d.style.display=d.style.display==="block"?"none":"block";});
    document.addEventListener("click",e=>{const profile=document.querySelector(".topbar-profile");if(profile&&!profile.contains(e.target)&&$("profileDropdown"))$("profileDropdown").style.display="none";});
    document.addEventListener("click",e=>{const add=e.target.closest("[data-module-add]");if(add){const n=add.dataset.moduleAdd;moduleForm(n);}const edit=e.target.closest("[data-module-edit]");if(edit){const n=edit.dataset.module;moduleForm(n,moduleRows(n).find(x=>x.id===edit.dataset.moduleEdit)||{});}const del=e.target.closest("[data-module-delete]");if(del){const n=del.dataset.module;const cfg=MODULES[n];if(confirm(`Delete this ${cfg.singular.toLowerCase()} record?`)){saveModuleRows(n,moduleRows(n).filter(x=>x.id!==del.dataset.moduleDelete));renderModule(n);refreshDashboard();toast("Record deleted.");}}});
    document.addEventListener("input",e=>{const search=e.target.closest("[data-module-search]");if(search){const n=search.dataset.moduleSearch,q=search.value.toLowerCase();$(n+"Body").querySelectorAll("tr").forEach(tr=>tr.hidden=!tr.textContent.toLowerCase().includes(q));}});
    document.addEventListener("click",e=>{const exportBtn=e.target.closest("[data-module-export]");if(exportBtn){const n=exportBtn.dataset.moduleExport;const rows=moduleRows(n);if(rows.length)exportCSV(`${n}.csv`,rows,Object.keys(rows[0]).filter(k=>k!=="id"&&k!=="createdAt").map(k=>({key:k,label:k})));else toast("No records to export.");}});
    document.addEventListener("click",e=>{const logout=e.target.closest("#logoutButton,#dropdownLogoutButton");if(!logout)return;e.preventDefault();if(confirm("Are you sure you want to log out?")){localStorage.removeItem("eduManageSession");sessionStorage.removeItem("eduManageSession");location.replace("login.html");}});
    refreshDashboard();renderStudents();showModule("dashboard");
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded",initApp); else initApp();
