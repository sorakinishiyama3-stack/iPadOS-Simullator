const $ = (id) => document.getElementById(id);
const state = {
  setupComplete: localStorage.getItem("sim.setupComplete") === "true",
  language: localStorage.getItem("sim.language") || "ja",
  wifi: true, bluetooth: true, focus: false, dark: false,
  brightness: 100, version: "27.3"
};

const greetings = ["こんにちは","Hello","你好","안녕하세요","Bonjour","Hola","Ciao","Hallo","Olá","مرحبا","Привет"];
let greetingIndex = 0;
let greetingTimer;

function showScreen(name) {
  ["welcome","setup","home"].forEach(id => $(id).classList.toggle("hidden", id !== name));
}
function beginWelcome() {
  showScreen("welcome");
  const word = $("hello-word");
  greetingIndex = 0;
  word.textContent = greetings[0];
  clearInterval(greetingTimer);
  greetingTimer = setInterval(() => {
    word.animate([{opacity:1,filter:"blur(0)",transform:"translateY(0)"},{opacity:0,filter:"blur(8px)",transform:"translateY(-8px)"}],{duration:330,fill:"forwards",easing:"ease-in"});
    setTimeout(() => {
      greetingIndex = (greetingIndex + 1) % greetings.length;
      word.textContent = greetings[greetingIndex];
      word.animate([{opacity:0,filter:"blur(8px)",transform:"translateY(8px)"},{opacity:1,filter:"blur(0)",transform:"translateY(0)"}],{duration:600,fill:"forwards",easing:"ease-out"});
    },330);
  },1500);
}
function startSetup() {
  clearInterval(greetingTimer);
  showScreen("setup");
  renderSetupStep(0);
}
let setupStep = 0;
function renderSetupStep(step) {
  setupStep = step;
  const titles = ["こんにちは。","ネットワーク","パスコード","準備完了"];
  const descriptions = ["言語と地域を選択してください。","接続するネットワークを選択します。","このシミュレーター用のパスコードを設定できます。","初期設定が完了しました。ホーム画面へ進みます。"];
  $("setup-title").textContent = titles[step];
  $("setup-description").textContent = descriptions[step];
  $("setup-back").classList.toggle("hidden", step === 0);
  $("setup-next").innerHTML = step === 3 ? "ホーム画面へ ›" : "続ける ›";
  $("step-dots").innerHTML = titles.map((_,i)=>`<i class="${i===step?'active':''}"></i>`).join("");
  const content = $("setup-content");
  if(step===0) content.innerHTML = `<label class="field-label" for="language">言語</label><select id="language" class="glass-field"><option value="ja">日本語</option><option value="en">English</option><option value="fr">Français</option><option value="de">Deutsch</option></select><label class="field-label" for="region">地域</label><select id="region" class="glass-field"><option>日本</option><option>United States</option><option>France</option><option>Deutschland</option></select>`;
  if(step===1) content.innerHTML = `<div class="setting-row"><div>Wi-Fi<small>ワイヤレスネットワーク</small></div><strong>オン</strong></div><div class="setting-row"><div>Simulator-WiFi<small>接続可能</small></div><button class="pill">接続</button></div>`;
  if(step===2) content.innerHTML = `<label class="field-label" for="passcode">パスコード（任意・4桁）</label><input id="passcode" class="glass-field" inputmode="numeric" maxlength="4" placeholder="新しいパスコード"><small style="color:#ffffffa8">実際の端末やアカウントのパスコードは使用しないでください。</small>`;
  if(step===3) content.innerHTML = `<div class="version-card"><strong>iPadOS Simulator 27.3</strong><p>設定内容を保存してホーム画面を準備しました。</p></div>`;
}
$("start-setup").addEventListener("click", startSetup);
let touchStartY = 0;
$("welcome").addEventListener("touchstart",e=>touchStartY=e.touches[0].clientY,{passive:true});
$("welcome").addEventListener("touchend",e=>{if(touchStartY-e.changedTouches[0].clientY>35)startSetup()},{passive:true});
$("setup-next").addEventListener("click",()=>{
  if(setupStep===0){const lang=$("language")?.value||"ja";state.language=lang;localStorage.setItem("sim.language",lang);}
  if(setupStep===2){const code=$("passcode")?.value||"";if(code&&!/^\d{4}$/.test(code)){toast("4桁の数字を入力してください");return;}if(code)localStorage.setItem("sim.demoPasscode",code);}
  if(setupStep<3)renderSetupStep(setupStep+1);
  else {state.setupComplete=true;localStorage.setItem("sim.setupComplete","true");showScreen("home");}
});
$("setup-back").addEventListener("click",()=>renderSetupStep(Math.max(0,setupStep-1)));
function toast(message){const el=document.createElement("div");el.className="toast";el.textContent=message;$("home").append(el);setTimeout(()=>el.remove(),1800);}
function openApp(name){
  $("app-panel").classList.remove("hidden");
  const area=$("app-panel-content");
  const views={
    "設定": settingsView,
    "アップデート": updateView,
    "写真": ()=>`<div class="app-content"><h2>写真</h2><p>写真ライブラリ</p><div class="version-card">写真はまだありません</div></div>`,
    "メモ": ()=>`<div class="app-content"><h2>メモ</h2><textarea class="note-area" placeholder="メモを入力…"></textarea></div>`,
    "カレンダー": ()=>`<div class="app-content"><h2>カレンダー</h2><div class="calendar-big">16</div><p>水曜日 · 12月</p></div>`,
    "ファイル": ()=>`<div class="app-content"><h2>ファイル</h2><div class="version-card">このiPad内</div><div class="version-card">最近使った項目</div></div>`,
    "Safari": ()=>`<div class="app-content"><h2>Safari</h2><input class="glass-field" placeholder="検索またはWebサイト名を入力"><p>このプロトタイプでは外部サイトへの遷移は未実装です。</p></div>`,
    "時計": ()=>`<div class="app-content"><h2>時計</h2><div class="calendar-big" id="live-clock">9:41</div><p>世界時計 · アラーム · タイマー</p></div>`
  };
  area.innerHTML=(views[name]||(()=>`<h2>${name}</h2>`))();
  if(name==="設定")wireSettings();
  if(name==="アップデート")$("check-update")?.addEventListener("click",()=>{const b=$("update-status");b.textContent="最新の状態です（シミュレーター内の表示）";});
}
function settingsView(){return `<div class="app-content"><h2>設定</h2>
  <div class="setting-row"><div>Wi-Fi<small>ネットワーク接続</small></div><input id="set-wifi" type="checkbox" ${state.wifi?"checked":""}></div>
  <div class="setting-row"><div>Bluetooth<small>周辺機器との接続</small></div><input id="set-bt" type="checkbox" ${state.bluetooth?"checked":""}></div>
  <div class="setting-row"><div>ダークモード<small>外観</small></div><input id="set-dark" type="checkbox" ${state.dark?"checked":""}></div>
  <div class="setting-row"><div>バージョン<small>システム情報</small></div><strong>27.3</strong></div>
  <div class="setting-row"><div>パスコード<small>デモ用ロック設定</small></div><button class="pill" id="change-passcode">設定</button></div>
  <div class="setting-row"><div>ソフトウェアアップデート<small>システム更新</small></div><button class="pill" id="go-update">開く</button></div>
  <div class="setting-row"><div>すべてのコンテンツと設定を消去<small>このブラウザ内のデモデータを初期化</small></div><button class="pill" id="reset-sim">初期化</button></div>
  </div>`}
function wireSettings(){
  $("set-wifi").onchange=e=>{state.wifi=e.target.checked;toast("Wi-Fi "+(state.wifi?"オン":"オフ"));};
  $("set-bt").onchange=e=>{state.bluetooth=e.target.checked;toast("Bluetooth "+(state.bluetooth?"オン":"オフ"));};
  $("set-dark").onchange=e=>{state.dark=e.target.checked;document.body.classList.toggle("dark-mode",state.dark);toast("外観を変更しました");};
  $("go-update").onclick=()=>openApp("アップデート");
  $("change-passcode").onclick=()=>{const code=prompt("デモ用の新しい4桁パスコード（空欄で解除）");if(code===null)return;if(code&&!/^\d{4}$/.test(code)){toast("4桁の数字を入力してください");return;}if(code)localStorage.setItem("sim.demoPasscode",code);else localStorage.removeItem("sim.demoPasscode");toast("パスコード設定を更新しました");};
  $("reset-sim").onclick=()=>{if(confirm("このシミュレーターの保存データを初期化しますか？")){localStorage.clear();location.reload();}};
}
function updateView(){return `<div class="app-content"><h2>ソフトウェアアップデート</h2><div class="version-card"><div class="eyebrow">CURRENT VERSION</div><h2>iPadOS Simulator 27.3</h2><p>お使いのシステムは最新です。</p></div><button class="glass-button" id="check-update">アップデートを確認</button><p id="update-status" aria-live="polite">最終確認：たった今</p><small>これはシミュレーター内のデモ機能です。実際のiPadOSは更新しません。</small></div>`}
document.querySelectorAll("[data-app]").forEach(button=>button.addEventListener("click",()=>openApp(button.dataset.app)));
$("close-app").addEventListener("click",()=>$("app-panel").classList.add("hidden"));
$("control-center").addEventListener("click",()=>$("cc-panel").classList.toggle("hidden"));
document.querySelectorAll("[data-toggle]").forEach(button=>button.addEventListener("click",()=>{const key=button.dataset.toggle;state[key]=!state[key];button.classList.toggle("active",state[key]);if(key==="dark"){document.body.classList.toggle("dark-mode",state.dark);} }));
$("brightness").addEventListener("input",e=>{$("home").style.filter=`brightness(${e.target.value/100})`;});
function updateClock(){const now=new Date();$("clock").textContent=now.toLocaleTimeString("ja-JP",{hour:"2-digit",minute:"2-digit"});}
updateClock();setInterval(updateClock,30000);
if(state.setupComplete)showScreen("home");else beginWelcome();
