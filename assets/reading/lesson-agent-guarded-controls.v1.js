(function () {
  var lesson = window.ADHDLearnLesson = window.ADHDLearnLesson || {};
  lesson.initAgentGuardedControls = function (KEY, FILE) {
  var memoryProgress=null, memoryOnly=false;
  function storageNotice(message){var n=document.querySelector('.ae-storage-status');if(n)n.textContent=message;}
  function load(){if(memoryOnly)return memoryProgress||{};var raw;try{raw=localStorage.getItem(KEY);}catch(e){memoryOnly=true;memoryProgress=memoryProgress||{};storageNotice('无法读取浏览器存储；当前页打卡仅本次有效。');return memoryProgress;}try{var p=JSON.parse(raw);memoryProgress=p&&typeof p==='object'&&!Array.isArray(p)?p:{};}catch(e){memoryProgress={};storageNotice('打卡数据格式损坏；本次从空白进度开始。');}return memoryProgress;}
  function refresh(){var d=!!load()[FILE];
    document.querySelectorAll('.js-done-btn').forEach(function(b){b.classList.toggle('done',d);
      b.textContent=d?(b.dataset.long?'✅ 已完成本章（点击撤销）':'✅ 已完成')
                     :(b.dataset.long?'完成了？点这里打卡 ✔':'☐ 打卡');});}
  document.querySelectorAll('.js-done-btn').forEach(function(b){b.addEventListener('click',function(){
    var p=load(); if(p[FILE]){delete p[FILE]}else{p[FILE]=Date.now()}
    memoryProgress=p;if(!memoryOnly){try{localStorage.setItem(KEY,JSON.stringify(p));storageNotice('');}catch(e){memoryOnly=true;}}if(memoryOnly)storageNotice('未保存：浏览器存储不可用；当前页打卡仅本次有效。');refresh();});});
  refresh();

  var tt=document.getElementById('themeToggle');
  if(tt)tt.addEventListener('click',function(){
    var cur=document.documentElement.getAttribute('data-theme');
    var dark=cur?cur==='dark':matchMedia('(prefers-color-scheme: dark)').matches;
    var next=dark?'light':'dark';
    document.documentElement.setAttribute('data-theme',next);
    try{localStorage.setItem('recsys-theme',next);}catch(e){storageNotice('主题已切换；无法保存，关闭页面后可能不保留。');}});
  var bar=document.getElementById('scrollbar');
  addEventListener('scroll',function(){var h=document.documentElement,
    m=h.scrollHeight-h.clientHeight;bar.style.width=(m>0?(h.scrollTop/m*100):0)+'%';},{passive:true});
  };
})();

(function(){try{var t=localStorage.getItem('recsys-theme');if(t)document.documentElement.setAttribute('data-theme',t);}catch(e){}})();
