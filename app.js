const $ = (selector) => document.querySelector(selector);
const panel = $("#calculator"), fields = $("#calcFields"), result = $("#result");
let activeTool = null, language = "sw";
const tools = {
  gpa: {
    title: {sw:"Kikokotoo cha GPA",en:"GPA Calculator"},
    note: {sw:"Weka grade points na credits za kila somo. Tumia mfumo wa grading wa chuo chako.",en:"Enter each course's grade points and credits. Use your institution's grading scale."},
    inputs: [["points1","Grade points — Somo la 1","number","4",0,5],["credits1","Credits — Somo la 1","number","3",0.1,30],["points2","Grade points — Somo la 2","number","3",0,5],["credits2","Credits — Somo la 2","number","3",0.1,30],["points3","Grade points — Somo la 3","number","4",0,5],["credits3","Credits — Somo la 3","number","2",0.1,30]],
    calc: v => {const credits=[v.credits1,v.credits2,v.credits3],points=[v.points1,v.points2,v.points3];if(credits.some(x=>x<=0)||points.some(x=>x<0||x>5))throw Error("Credits lazima ziwe zaidi ya sifuri na grade points ziwe 0–5.");return `GPA yako ya masomo haya ni ${(credits.reduce((s,c,i)=>s+c*points[i],0)/credits.reduce((a,b)=>a+b,0)).toFixed(2)}`;}
  },
  profit: {
    title:{sw:"Kikokotoo cha faida ya biashara",en:"Business Profit Calculator"},
    note:{sw:"Hesabu hii haijumuishi kodi au gharama ambazo hujaingiza.",en:"This estimate excludes taxes or expenses you have not entered."},
    inputs:[["revenue","Mapato yote (TZS)","number","500000",0,1e12],["cost","Gharama zote (TZS)","number","350000",0,1e12]],
    calc:v=>{const p=v.revenue-v.cost;return `${p>=0?"Faida":"Hasara"}: TZS ${Math.abs(p).toLocaleString("en-US")}`;}
  },
  loan: {
    title:{sw:"Kikokotoo cha riba rahisi",en:"Simple Interest Calculator"},
    note:{sw:"Huu ni mfano wa riba rahisi, si ratiba ya mkopo wa benki. Ada na riba changamani hazijajumuishwa.",en:"This is a simple-interest estimate, not a bank repayment schedule. Fees and compound interest are excluded."},
    inputs:[["principal","Kiasi cha mkopo (TZS)","number","1000000",1,1e12],["rate","Riba kwa mwaka (%)","number","12",0,1000],["years","Muda (miaka)","number","2",0.01,100]],
    calc:v=>{const interest=v.principal*(v.rate/100)*v.years;return `Riba: TZS ${interest.toLocaleString("en-US",{maximumFractionDigits:2})} · Jumla: TZS ${(v.principal+interest).toLocaleString("en-US",{maximumFractionDigits:2})}`;}
  }
};
function openTool(key){activeTool=key;const tool=tools[key];$("#calcTitle").textContent=tool.title[language];$("#calcNote").textContent=tool.note[language];fields.innerHTML=tool.inputs.map(([id,label,type,value,min,max])=>`<div class="field"><label for="${id}">${label}</label><input id="${id}" type="${type}" value="${value}" min="${min}" max="${max}" step="any" inputmode="decimal" required></div>`).join("");$("#calculate").textContent=language==="sw"?"Kokotoa":"Calculate";result.textContent=language==="sw"?"Jibu lako litaonekana hapa.":"Your result will appear here.";panel.hidden=false;panel.scrollIntoView({behavior:"smooth",block:"center"});}
document.querySelectorAll("[data-tool]").forEach(button=>button.addEventListener("click",()=>openTool(button.dataset.tool)));
$("#closeCalc").addEventListener("click",()=>{panel.hidden=true;});
$("#calculate").addEventListener("click",()=>{try{const values={};for(const input of fields.querySelectorAll("input")){if(!input.reportValidity())return;const value=Number(input.value);if(!Number.isFinite(value)||value<Number(input.min)||value>Number(input.max))throw Error("Tafadhali hakiki thamani ulizoingiza.");values[input.id]=value;}result.textContent=tools[activeTool].calc(values);}catch(error){result.textContent=error.message;}});
$("#langToggle").addEventListener("click",()=>{language=language==="sw"?"en":"sw";document.documentElement.lang=language;document.querySelectorAll("[data-sw]").forEach(el=>el.textContent=el.dataset[language]);$("#langToggle").textContent=language==="sw"?"English":"Kiswahili";if(activeTool&&!panel.hidden)openTool(activeTool);});
$("#year").textContent=new Date().getFullYear();