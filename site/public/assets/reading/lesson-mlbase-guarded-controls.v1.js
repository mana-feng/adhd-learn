(function () {
  var lesson = window.ADHDLearnLesson = window.ADHDLearnLesson || {};
  lesson.initMlbaseGuardedControls = function (KEY, FILE) {
  function load(){try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return{}}}
  function refresh(){var d=!!load()[FILE];
    document.querySelectorAll('.js-done-btn').forEach(function(b){b.classList.toggle('done',d);
      b.textContent=d?(b.dataset.long?'✅ 已完成本章（点击撤销）':'✅ 已完成')
                     :(b.dataset.long?'完成了？点这里打卡 ✔':'☐ 打卡');});}
  document.querySelectorAll('.js-done-btn').forEach(function(b){b.addEventListener('click',function(){
    var p=load(); if(p[FILE]){delete p[FILE]}else{p[FILE]=Date.now()}
    var hint=document.querySelector('.donebar .hint');try{localStorage.setItem(KEY,JSON.stringify(p));}catch(e){if(hint){hint.setAttribute('role','status');hint.textContent='浏览器暂时不能保存打卡，可以收藏本页。';}return;}if(hint){hint.setAttribute('role','status');hint.textContent='打卡记录已保存；可在本教程目录查看进度。';}refresh();});});
  refresh();

  var tt=document.getElementById('themeToggle');
  if(tt)tt.addEventListener('click',function(){
    var cur=document.documentElement.getAttribute('data-theme');
    var dark=cur?cur==='dark':matchMedia('(prefers-color-scheme: dark)').matches;
    var next=dark?'light':'dark';
    document.documentElement.setAttribute('data-theme',next);
    try{localStorage.setItem('recsys-theme',next);}catch(e){}});
  var bar=document.getElementById('scrollbar');
  addEventListener('scroll',function(){var h=document.documentElement,
    m=h.scrollHeight-h.clientHeight;bar.style.width=(m>0?(h.scrollTop/m*100):0)+'%';},{passive:true});
  };
})();

(function(){try{var t=localStorage.getItem('recsys-theme');if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t);}catch(e){}})();
