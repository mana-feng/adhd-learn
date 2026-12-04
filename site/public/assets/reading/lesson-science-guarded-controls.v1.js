(function(){try{var t=localStorage.getItem('recsys-theme');
if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t);}catch(e){}})();

window.initializeScienceGuardedLessonControls = function (progressKey, progressFile) {
  var KEY = progressKey, FILE = progressFile;
  var memoryProgress=null;
  function storageNote(message){var n=document.querySelector('.donebar .hint');if(n){n.setAttribute('role','status');n.textContent=message;}}
  function load(){if(memoryProgress!==null)return memoryProgress;
    try{var value=JSON.parse(localStorage.getItem(KEY));
      if(value===null)return {};
      if(typeof value==='object'&&!Array.isArray(value))return value;
      storageNote('旧进度格式无法读取；本页仍可阅读和打卡。');return {};
    }catch(e){storageNote('当前浏览器无法读取进度；本页仍可阅读和打卡。');return {};}}

  function refresh(){var d=!!load()[FILE];
    document.querySelectorAll('.js-done-btn').forEach(function(b){b.classList.toggle('done',d);
      b.textContent=d?(b.dataset.long?'✅ 已完成本章（点击撤销）':'✅ 已完成')
                     :(b.dataset.long?'完成了？点这里打卡 ✔':'☐ 打卡');});}
  document.querySelectorAll('.js-done-btn').forEach(function(b){b.addEventListener('click',function(){
    var p=load(); if(p[FILE]){delete p[FILE]}else{p[FILE]=Date.now()}
    memoryProgress=p;
    try{localStorage.setItem(KEY,JSON.stringify(p));storageNote('打卡记录已写入当前浏览器。');}
    catch(e){storageNote('本页打卡仅本次有效：浏览器无法保存，刷新或关闭后不会保留。');}
    refresh();});});
  refresh();

  var tt=document.getElementById('themeToggle');
  if(tt)tt.addEventListener('click',function(){
    var cur=document.documentElement.getAttribute('data-theme');
    var dark=cur?cur==='dark':matchMedia('(prefers-color-scheme: dark)').matches;
    var next=dark?'light':'dark';
    document.documentElement.setAttribute('data-theme',next);
    try{localStorage.setItem('recsys-theme',next);}catch(e){storageNote('主题已切换；当前浏览器无法保存，下次打开可能恢复默认。');}});
  var bar=document.getElementById('scrollbar');
  addEventListener('scroll',function(){var h=document.documentElement,
    m=h.scrollHeight-h.clientHeight;bar.style.width=(m>0?(h.scrollTop/m*100):0)+'%';},{passive:true});
};
