const STORAGE_KEY = "dailyQuest.v1";
const $ = (id) => document.getElementById(id);
const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
};
const defaultState = () => ({xp:0,tasks:[],lastDay:todayKey(),history:[]});
let state = loadState();
function loadState(){
  try { const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)); return saved && typeof saved === "object" ? {...defaultState(),...saved} : defaultState(); }
  catch { return defaultState(); }
}
function save(){ localStorage.setItem(STORAGE_KEY,JSON.stringify(state)); }
function dailyResetIfNeeded(){
  const today = todayKey();
  if(state.lastDay !== today){ state.tasks = []; state.lastDay = today; save(); }
}
function announce(msg){ $("notice").textContent=msg; }
function render(){
  dailyResetIfNeeded();
  $("xp").textContent=state.xp.toLocaleString();
  const pct=Math.min(100,state.xp/2000*100);
  $("progressFill").style.width=`${pct}%`;
  $("progressText").textContent=`${Math.floor(pct)}% complete`;
  $("remaining").textContent=state.xp>=2000?"Reward ready!":`${(2000-state.xp).toLocaleString()} XP to reward`;
  $("completedCount").textContent=state.tasks.filter(t=>t.done).length;
  $("dateLabel").textContent=new Date().toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric"});
  $("taskList").replaceChildren();
  $("emptyState").classList.toggle("hidden",state.tasks.length>0);
  for(const task of state.tasks){
    const li=document.createElement("li");li.className=`task${task.done?" done":""}`;
    const check=document.createElement("input");check.type="checkbox";check.checked=task.done;check.disabled=task.done;check.setAttribute("aria-label",`Complete ${task.name}`);
    check.addEventListener("change",()=>{if(!task.done){task.done=true;state.xp+=100;save();announce("Awesome! You earned 100 XP! 🎉");render();}});
    const name=document.createElement("span");name.className="task-name";name.textContent=task.name;
    const earned=document.createElement("span");earned.className="earned";earned.textContent=task.done?"Done":"100 XP";
    const del=document.createElement("button");del.className="delete";del.type="button";del.textContent="✕";del.setAttribute("aria-label",`Delete ${task.name}`);
    del.addEventListener("click",()=>{state.tasks=state.tasks.filter(t=>t.id!==task.id);save();render();});
    li.append(check,name,earned,del);$("taskList").append(li);
  }
  const unlocked=state.xp>=2000;
  $("lockedRewards").classList.toggle("hidden",unlocked);
  $("rewardChoices").classList.toggle("hidden",!unlocked);
  $("historyList").replaceChildren();
  $("noHistory").classList.toggle("hidden",state.history.length>0);
  for(const item of [...state.history].reverse().slice(0,20)){const li=document.createElement("li");li.textContent=`${item.reward} — ${item.date}`;$("historyList").append(li);}
}
$("taskForm").addEventListener("submit",e=>{
  e.preventDefault();const input=$("taskInput");const name=input.value.trim();if(!name)return;
  state.tasks.push({id:crypto.randomUUID?crypto.randomUUID():String(Date.now()+Math.random()),name,done:false});
  input.value="";save();render();announce("New quest added!");
});
$("rewardChoices").addEventListener("click",e=>{
  const button=e.target.closest("button[data-reward]");if(!button||state.xp<2000)return;
  const reward=button.dataset.reward;
  if(reward!=="Save XP")state.xp-=2000;
  state.history.push({reward,date:new Date().toLocaleDateString()});
  save();render();announce(reward==="Save XP"?"XP saved! Keep building toward your next reward. 💰":`${reward} reward chosen! 🎉`);
});
render();
let installPrompt=null;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e;$("installBtn").classList.remove("hidden");});
$("installBtn").addEventListener("click",async()=>{if(!installPrompt)return;installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;$("installBtn").classList.add("hidden");});
if("serviceWorker" in navigator && location.protocol.startsWith("http")){window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));}
