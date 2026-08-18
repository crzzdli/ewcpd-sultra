let DATA=[], FILTERED=[];

const $=id=>document.getElementById(id);
const fmt=n=>new Intl.NumberFormat("id-ID").format(Math.round(n||0));
const pct=n=>(n*100).toFixed(1)+"%";

async function loadData(){
  $("loading").classList.remove("hidden"); $("error").classList.add("hidden");
  try{
    const res=await fetch("data/pengaduan.csv?ts="+Date.now());
    if(!res.ok) throw new Error("CSV tidak dapat dibaca.");
    const text=await res.text();
    DATA=parseCSV(text).map((r,i)=>({...r,_id:i,date:new Date(r.tanggal)})).filter(r=>!isNaN(r.date));
    populateFilters(); applyFilters();
  }catch(e){
    $("error").textContent="Gagal membaca CSV. Jalankan project menggunakan VS Code Live Server, bukan double-click index.html. Detail: "+e.message;
    $("error").classList.remove("hidden");
  }finally{$("loading").classList.add("hidden")}
}
function parseCSV(text){
  const rows=[]; let row=[], cell="", quote=false;
  for(let i=0;i<text.length;i++){let ch=text[i],n=text[i+1];
    if(ch=='"'){if(quote&&n=='"'){cell+='"';i++}else quote=!quote}
    else if(ch==","&&!quote){row.push(cell);cell=""}
    else if((ch=="\n"||ch=="\r")&&!quote){if(ch=="\r"&&n=="\n")i++;row.push(cell);if(row.some(x=>x!==""))rows.push(row);row=[];cell=""}
    else cell+=ch;
  }
  if(cell||row.length){row.push(cell);rows.push(row)}
  const h=rows.shift().map(x=>x.trim());
  return rows.map(a=>Object.fromEntries(h.map((k,i)=>[k,(a[i]||"").trim()])));
}
function uniq(key,arr=DATA){return [...new Set(arr.map(x=>x[key]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"id"))}
function populateFilters(){
  fill("yearFilter",["all",...uniqYears()],"Semua Tahun");
  fill("sourceFilter",["all",...uniq("sumber")],"Semua Sumber");
  fill("regionFilter",["all",...uniq("wilayah").filter(x=>x!="")],"Semua Wilayah");
  fill("issueFilter",["all",...uniq("masalah")],"Semua Permasalahan");
}
function fill(id,vals,allLabel){
  const s=$(id); s.innerHTML=vals.map(v=>`<option value="${esc(v)}">${v==="all"?allLabel:esc(v)}</option>`).join("");
}
function uniqYears(){return [...new Set(DATA.map(x=>x.date.getFullYear()))].sort((a,b)=>a-b).map(String)}
function applyFilters(){
  const y=$("yearFilter").value,s=$("sourceFilter").value,r=$("regionFilter").value,i=$("issueFilter").value;
  FILTERED=DATA.filter(x=>(y==="all"||String(x.date.getFullYear())===y)&&(s==="all"||x.sumber===s)&&(r==="all"||x.wilayah===r)&&(i==="all"||x.masalah===i));
  renderAll();
}
function renderAll(){
  $("kTotal").textContent=fmt(FILTERED.length); $("kAppk").textContent=fmt(FILTERED.filter(x=>x.sumber==="APPK").length); $("kWalk").textContent=fmt(FILTERED.filter(x=>x.sumber==="Walk-in").length);
  const gr=regionRisk(FILTERED); $("kHigh").textContent=fmt(gr.filter(x=>x.level==="HIGH").length);
  renderTrend(); renderRiskVolume(gr); renderIssue(); renderRegions(); renderSnapshot(gr); renderSourceTrend(); renderPUJK(); renderRegionIssue(); renderEWS(gr); renderRegionTable(gr); renderEducation(gr); renderDecision(gr); renderData();
}
function monthKey(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")}
function trendData(arr=FILTERED){
  const m={}; arr.forEach(x=>{const k=monthKey(x.date);m[k]=(m[k]||0)+1}); return Object.entries(m).sort((a,b)=>a[0].localeCompare(b[0]));
}
function renderTrend(){
  const t=trendData(),max=Math.max(...t.map(x=>x[1]),1);
  $("trendInfo").textContent=t.length?`${t[0][0]} → ${t[t.length-1][0]}`:"";
  $("trendChart").innerHTML=`<div class="spark">${t.map(([m,n])=>`<div class="spark-col" title="${m}: ${n}"><div class="spark-bar" style="height:${Math.max(2,n/max*170)}px"></div><small>${m.slice(2)}</small></div>`).join("")}</div>`;
}
function counts(key,arr=FILTERED){const o={};arr.forEach(x=>{let v=x[key]||"Tidak tercatat";o[v]=(o[v]||0)+1});return Object.entries(o).sort((a,b)=>b[1]-a[1])}
function renderBars(id,items,limit=10){
  const top=items.slice(0,limit),max=top[0]?.[1]||1;
  $(id).innerHTML=top.map(([n,v])=>`<div class="bar-row"><div class="bar-label"><span>${esc(n)}</span><b>${fmt(v)}</b></div><div class="bar-bg"><div class="bar-fill" style="width:${v/max*100}%"></div></div></div>`).join("")||"<p>Tidak ada data.</p>";
}

function renderRiskVolume(gr){
  const box=$("riskVolumeChart");
  if(!gr.length){box.innerHTML="<p>Tidak ada data wilayah APPK.</p>";return}
  const maxVol=Math.max(...gr.map(x=>x.total),1), maxScore=100;
  box.innerHTML=gr.map(x=>{
    const left=8+(x.total/maxVol)*86, bottom=5+(x.score/maxScore)*86;
    const cls=x.level.toLowerCase();
    return `<div class="rv-dot ${cls}" style="left:${left}%;bottom:${bottom}%;" title="${esc(x.wilayah)} — Volume ${x.total}, Risk ${x.score}">
      <span>${esc(x.wilayah)} (${x.score})</span></div>`;
  }).join("")+`<div class="rv-axis-x">Volume pengaduan →</div><div class="rv-axis-y">Risk Score →</div><div class="rv-note">Semakin ke kanan = volume lebih banyak · semakin ke atas = sinyal risiko lebih tinggi</div>`;
}

function renderIssue(){renderBars("issueChart",counts("masalah"),10)}
function regionRisk(arr){
  const appk=arr.filter(x=>x.sumber==="APPK"&&x.wilayah);
  const by={}; appk.forEach(x=>{const m=monthKey(x.date);by[x.wilayah]??={total:0,months:{}};by[x.wilayah].total++;by[x.wilayah].months[m]=(by[x.wilayah].months[m]||0)+1});
  const keys=Object.keys(by), allMonths=[...new Set(appk.map(x=>monthKey(x.date)))].sort();
  const latest=allMonths[allMonths.length-1], prev=allMonths[allMonths.length-2], recent=allMonths.slice(-3);
  const vals=keys.map(k=>by[k].total), min=Math.min(...vals,0),max=Math.max(...vals,1);
  return keys.map(k=>{
    const z=by[k],cur=z.months[latest]||0,p=z.months[prev]||0,growth=p>0?(cur-p)/p:(cur>0?1:0);
    const persistence=recent.length?recent.every(m=>(z.months[m]||0)>0)?1:0:0;
    const avg=recent.reduce((s,m)=>s+(z.months[m]||0),0)/(recent.length||1);
    const trend=avg>0?Math.min(100,cur/avg*100):0;
    const vol=max===min?50:(z.total-min)/(max-min)*100, gs=Math.max(0,Math.min(100,growth*100));
    const score=.4*vol+.3*gs+.2*persistence*100+.1*trend;
    return {wilayah:k,total:z.total,latest:cur,previous:p,growth,persistence,trend,score:+score.toFixed(1),level:EWCPD_EWS.level(score)};
  }).sort((a,b)=>b.score-a.score||b.total-a.total);
}
function renderRegions(){renderBars("regionChart",regionRisk(FILTERED).map(x=>[x.wilayah,x.total]),8)}
function renderSnapshot(gr){
  const top=gr.slice(0,5),max=top[0]?.score||1;
  $("ewsInfo").textContent=top.length?`${top.length} wilayah teratas`:"";
  $("riskSnapshot").innerHTML=top.map(x=>`<div class="bar-row"><div class="bar-label"><span>${esc(x.wilayah)}</span><b><span class="pill ${x.level.toLowerCase()}">${x.level}</span> ${x.score}</b></div><div class="bar-bg"><div class="bar-fill ${x.level.toLowerCase()}" style="width:${x.score/max*100}%"></div></div></div>`).join("")||"Tidak ada EWS.";
}
function renderSourceTrend(){
  const m={}; FILTERED.forEach(x=>{const k=monthKey(x.date);m[k]??={};m[k][x.sumber]=(m[k][x.sumber]||0)+1});
  const rows=Object.entries(m).sort();
  const max=Math.max(1,...rows.flatMap(([_,o])=>Object.values(o)));
  $("sourceTrend").innerHTML=`<div class="spark">${rows.map(([k,o])=>`<div class="spark-col" title="${k} | APPK ${o.APPK||0} | Walk-in ${o["Walk-in"]||0}"><div style="display:flex;gap:2px;align-items:flex-end;height:170px"><div class="spark-bar" style="height:${(o.APPK||0)/max*150}px;background:#2f75b5"></div><div class="spark-bar" style="height:${(o["Walk-in"]||0)/max*150}px;background:#2f8f9d"></div></div><small>${k.slice(2)}</small></div>`).join("")}</div><p class="muted">Biru = APPK · Teal = Walk-in</p>`;
}
function renderPUJK(){renderBars("pujkChart",counts("pujk"),10)}
function renderRegionIssue(){
  const gr=regionRisk(FILTERED).slice(0,8), regions=gr.map(x=>x.wilayah);
  const map={}; FILTERED.filter(x=>x.sumber==="APPK"&&regions.includes(x.wilayah)).forEach(x=>{map[x.wilayah]??={};map[x.wilayah][x.masalah]=(map[x.wilayah][x.masalah]||0)+1});
  $("regionIssueTable").innerHTML=`<div class="table-wrap"><table><thead><tr><th>Wilayah</th><th>Risk</th><th>Isu Dominan</th><th>Jumlah</th></tr></thead><tbody>${gr.map(g=>{let e=Object.entries(map[g.wilayah]||{}).sort((a,b)=>b[1]-a[1])[0]||["-",0];return `<tr><td>${esc(g.wilayah)}</td><td><span class="pill ${g.level.toLowerCase()}">${g.level} ${g.score}</span></td><td>${esc(e[0])}</td><td>${e[1]}</td></tr>`}).join("")}</tbody></table></div>`;
}
function renderEWS(gr){
  const top=gr[0]; $("overallRisk").textContent=top?`${top.level} · ${top.score}`:"-";
  if(!top){$("ewsComponents").innerHTML="Tidak ada data";return}
  $("ewsComponents").innerHTML=[
    ["Volume",Math.min(100,top.total/Math.max(...gr.map(x=>x.total))*100), "40%"],
    ["Growth",Math.min(100,Math.max(0,top.growth*100)), "30%"],
    ["Persistence",top.persistence*100,"20%"],
    ["Trend",top.trend,"10%"]
  ].map(x=>`<div class="metric"><div class="metric-top"><span>${x[0]}</span><b>${x[1].toFixed(1)} · bobot ${x[2]}</b></div><div class="metric-bg"><div class="metric-fill" style="width:${x[1]}%"></div></div></div>`).join("");
  $("ewsRegionChart").innerHTML=gr.slice(0,10).map((x,idx)=>`<div class="bar-row risk-clickable" data-risk-index="${idx}" title="Klik untuk melihat alasan Risk Score">
    <div class="bar-label"><span>🔎 ${esc(x.wilayah)}</span><b>${x.score} <span class="pill ${x.level.toLowerCase()}">${x.level}</span></b></div>
    <div class="bar-bg"><div class="bar-fill ${x.level.toLowerCase()}" style="width:${x.score}%"></div></div>
  </div>`).join("");
  document.querySelectorAll("#ewsRegionChart .risk-clickable").forEach(el=>{
    el.addEventListener("click",()=>showRiskDetail(gr[Number(el.dataset.riskIndex)]));
  });
  $("alerts").innerHTML=gr.filter(x=>x.level!=="LOW").slice(0,8).map(x=>`<div class="alert ${x.level==="HIGH"?"high":""}"><b>⚠ ${esc(x.wilayah)} — ${x.level} (${x.score})</b> Total ${fmt(x.total)} · bulan terbaru ${fmt(x.latest)} · growth ${pct(x.growth)}. Sinyal perlu diverifikasi sebelum tindakan pengawasan.</div>`).join("")||"<div class='alert'>Tidak ada wilayah HIGH/WATCH pada filter saat ini.</div>";
}
function dominantIssue(region,arr){
  const c=counts("masalah",arr.filter(x=>x.sumber==="APPK"&&x.wilayah===region)); return c[0]||["Tidak ada",0];
}

function showRiskDetail(x){
  if(!x) return;
  const appk=FILTERED.filter(r=>r.sumber==="APPK"&&r.wilayah===x.wilayah);
  const issueCounts=counts("masalah",appk);
  const issue=issueCounts[0]?.[0]||"Tidak tercatat";
  const issueN=issueCounts[0]?.[1]||0;
  const maxVol=Math.max(...regionRisk(FILTERED).map(r=>r.total),1);
  const volumeScore=maxVol===0?0:Math.min(100,(x.total/maxVol)*100);
  const growthScore=Math.min(100,Math.max(0,x.growth*100));
  const persistenceScore=x.persistence*100;
  const trendScore=Math.min(100,Math.max(0,x.trend));
  const weighted=volumeScore*.4+growthScore*.3+persistenceScore*.2+trendScore*.1;
  const level=x.level;
  const levelClass=level.toLowerCase();

  const growthText=x.previous>0
    ? `${pct(x.growth)} dibanding periode sebelumnya (${fmt(x.previous)} → ${fmt(x.latest)})`
    : (x.latest>0 ? "Muncul pada periode terbaru sementara periode sebelumnya tidak memiliki pengaduan." : "Belum ada pengaduan pada periode terbaru.");

  const reasons=[];
  if(volumeScore>=60) reasons.push(`Volume pengaduan relatif tinggi (${fmt(x.total)} pengaduan APPK).`);
  else reasons.push(`Volume belum menjadi faktor dominan (${fmt(x.total)} pengaduan APPK).`);
  if(x.growth>0.2) reasons.push(`Terdapat sinyal pertumbuhan: ${growthText}`);
  else if(x.growth<0) reasons.push(`Jumlah periode terbaru menurun: ${growthText}`);
  else reasons.push(`Belum terlihat pertumbuhan kuat: ${growthText}`);
  if(persistenceScore>=100) reasons.push("Pengaduan muncul secara berulang pada periode pengamatan terakhir.");
  else reasons.push("Persistence belum menunjukkan kemunculan pada seluruh periode pengamatan terakhir.");
  if(trendScore>=60) reasons.push("Posisi periode terbaru relatif tinggi dibanding pola beberapa periode terakhir.");
  else reasons.push("Trend belum menjadi faktor dominan dalam skor saat ini.");

  const action=EWCPD_DECISION.action(level);
  const theme=EWCPD_DECISION.theme(issue);

  $("riskDetail").innerHTML=`
    <div class="risk-detail-head">
      <div><h2>${esc(x.wilayah)}</h2><p class="muted">Detail Early Warning wilayah · APPK</p></div>
      <div class="risk-score-big ${levelClass}">${x.score}<div><span class="pill ${levelClass}">${level}</span></div></div>
    </div>

    <div class="component-grid">
      ${componentCard("VOLUME",volumeScore,`${fmt(x.total)} pengaduan`, "40%")}
      ${componentCard("GROWTH",growthScore,growthText, "30%")}
      ${componentCard("PERSISTENCE",persistenceScore,persistenceScore>=100?"Muncul berulang":"Belum konsisten", "20%")}
      ${componentCard("TREND",trendScore,trendScore>=60?"Relatif tinggi":"Belum dominan", "10%")}
    </div>

    <div class="detail-section">
      <h3>🔎 MENGAPA ${level}?</h3>
      <ul class="reason-list">${reasons.map(r=>`<li>${esc(r)}</li>`).join("")}</ul>
    </div>

    <div class="detail-section">
      <h3>🎓 ISU & TEMA EDUKASI</h3>
      <div class="recommend-box">
        <b>Isu dominan:</b> ${esc(issue)} (${fmt(issueN)} pengaduan)<br>
        <b>Tema edukasi:</b> ${esc(theme)}
      </div>
    </div>

    <div class="detail-section">
      <h3>⚡ REKOMENDASI TINDAKAN</h3>
      <div class="recommend-box">${esc(action)}</div>
    </div>

    <div class="audit-box">
      <b>Audit Risk Score</b>
      <div class="audit-line"><span>40% × Volume</span><b>${(volumeScore*.4).toFixed(1)}</b></div>
      <div class="audit-line"><span>30% × Growth</span><b>${(growthScore*.3).toFixed(1)}</b></div>
      <div class="audit-line"><span>20% × Persistence</span><b>${(persistenceScore*.2).toFixed(1)}</b></div>
      <div class="audit-line"><span>10% × Trend</span><b>${(trendScore*.1).toFixed(1)}</b></div>
      <div class="audit-line" style="border-top:1px solid #dbe3ec;margin-top:5px;padding-top:7px"><span>Risk Score</span><b>${weighted.toFixed(1)}</b></div>
    </div>
    <p class="detail-note">Catatan: Risk Score adalah model prototype. Status HIGH/WATCH/LOW merupakan sinyal prioritas untuk validasi dan pengambilan keputusan, bukan bukti bahwa telah terjadi pelanggaran atau kerugian.</p>
  `;
  $("riskModal").classList.remove("hidden");
}
function componentCard(label,value,detail,weight){
  return `<div class="component-card">
    <div class="component-top"><span>${label}</span><span>Bobot ${weight}</span></div>
    <div class="component-value">${value.toFixed(1)}</div>
    <div class="component-bar"><div style="width:${Math.min(100,Math.max(0,value))}%"></div></div>
    <div class="muted" style="margin-top:6px">${esc(detail)}</div>
  </div>`;
}

function renderRegionTable(gr){
  $("regionTable").innerHTML=`<div class="table-wrap"><table><thead><tr><th>Wilayah</th><th>Total</th><th>Terbaru</th><th>Growth</th><th>Risk</th><th>Level</th><th>Prioritas</th></tr></thead><tbody>${gr.map(x=>`<tr><td>${esc(x.wilayah)}</td><td>${fmt(x.total)}</td><td>${x.latest}</td><td>${pct(x.growth)}</td><td><b>${x.score}</b></td><td><span class="pill ${x.level.toLowerCase()}">${x.level}</span></td><td class="priority">${x.level==="HIGH"?"P1":x.level==="WATCH"?"P2":"P3"}</td></tr>`).join("")}</tbody></table></div>`;
}
function renderEducation(gr){
  $("educationTable").innerHTML=`<div class="table-wrap"><table><thead><tr><th>Wilayah</th><th>Risk</th><th>Isu Dominan</th><th>Tema Edukasi</th><th>Tindakan</th></tr></thead><tbody>${gr.map(x=>{const [issue,n]=dominantIssue(x.wilayah,FILTERED);return `<tr><td><b>${esc(x.wilayah)}</b></td><td><span class="pill ${x.level.toLowerCase()}">${x.level} ${x.score}</span></td><td>${esc(issue)} (${n})</td><td><div class="edu">${esc(EWCPD_DECISION.theme(issue))}</div></td><td>${esc(EWCPD_DECISION.action(x.level))}</td></tr>`}).join("")}</tbody></table></div>`;
}
function renderDecision(gr){
  $("decisionList").innerHTML=gr.slice(0,10).map(x=>{const [issue,n]=dominantIssue(x.wilayah,FILTERED);return `<div class="alert ${x.level==="HIGH"?"high":""}"><b>${esc(x.wilayah)} · ${x.level} · ${x.score}</b><div>Isu: ${esc(issue)} (${n})</div><div>${esc(EWCPD_DECISION.action(x.level))}</div></div>`}).join("");
  const t=trendData(FILTERED), nums=t.map(x=>x[1]);
  if(nums.length>=4){
    const recent=nums.slice(-6), slope=(recent[recent.length-1]-recent[0])/Math.max(1,recent.length-1), base=recent[recent.length-1];
    const cards=[1,2,3].map(i=>Math.max(0,base+slope*i));
    $("forecast").innerHTML=`<p class="muted">Statistical outlook prototype berbasis tren linear sederhana. Ini sinyal awal, bukan kepastian operasional.</p><div class="forecast-card">${cards.map((v,i)=>`<div class="forecast-item"><small>M+${i+1}</small><b>${v.toFixed(0)}</b></div>`).join("")}</div>`;
  }else $("forecast").innerHTML="<p>Data historis belum cukup untuk outlook.</p>";
}
function renderData(){
  $("dataCount").textContent=`${FILTERED.length} baris`;
  const cols=["tanggal","sumber","wilayah","pujk","masalah","produk","jenis_pujk","status"];
  $("dataHead").innerHTML="<tr>"+cols.map(c=>`<th>${c}</th>`).join("")+"</tr>";
  $("dataBody").innerHTML=FILTERED.slice(0,300).map(x=>"<tr>"+cols.map(c=>`<td>${esc(x[c])}</td>`).join("")+"</tr>").join("");
}
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[c]))}

document.querySelectorAll(".nav-btn").forEach(btn=>btn.addEventListener("click",()=>{
  document.querySelectorAll(".nav-btn").forEach(x=>x.classList.remove("active"));btn.classList.add("active");
  document.querySelectorAll(".page").forEach(x=>x.classList.remove("active"));$(btn.dataset.page).classList.add("active");
  $("pageTitle").textContent=btn.textContent.replace(/^[^\wÀ-ÿ]+/,"").trim();
}));
["yearFilter","sourceFilter","regionFilter","issueFilter"].forEach(id=>$(id).addEventListener("change",applyFilters));
$("refreshBtn").addEventListener("click",loadData);
$("closeRiskModal").addEventListener("click",()=>$("riskModal").classList.add("hidden"));
$("riskModalBackdrop").addEventListener("click",()=>$("riskModal").classList.add("hidden"));
document.addEventListener("keydown",e=>{if(e.key==="Escape") $("riskModal").classList.add("hidden")});
loadData();
