(function () {
  var lesson = window.ADHDLearnLesson = window.ADHDLearnLesson || {};
  lesson.initDiffusionGuardedControls = function (KEY, FILE) {
  var storageAvailable=true, memoryProgress={};
  function load(){try{var parsed=JSON.parse(localStorage.getItem(KEY));
    memoryProgress=parsed&&typeof parsed==='object'&&!Array.isArray(parsed)?parsed:{};
    return memoryProgress;}catch(e){storageAvailable=false;return memoryProgress;}}
  function storageStatus(message){var node=document.getElementById('diffusion-storage-status');
    if(!node){node=document.createElement('p');node.id='diffusion-storage-status';
      node.setAttribute('role','status');node.className='diffusion-storage-status';
      var host=document.querySelector('.dash')||document.querySelector('.donebar')||document.querySelector('main');
      host.appendChild(node);}node.textContent=message;}
  function refresh(){var d=!!load()[FILE];
    document.querySelectorAll('.js-done-btn').forEach(function(b){b.classList.toggle('done',d);
      b.textContent=d?(b.dataset.long?'✅ 已完成本章（点击撤销）':'✅ 已完成')
                     :(b.dataset.long?'完成了？点这里打卡 ✔':'☐ 打卡');});}
  document.querySelectorAll('.js-done-btn').forEach(function(b){b.addEventListener('click',function(){
    var p=load(); if(p[FILE]){delete p[FILE]}else{p[FILE]=Date.now()}
    memoryProgress=p;try{localStorage.setItem(KEY,JSON.stringify(p));storageAvailable=true;storageStatus('打卡已保存在当前浏览器。');}catch(_){storageAvailable=false;storageStatus('未保存：浏览器存储不可用，打卡仅本次有效。');} refresh();});});
  refresh();
  if(!storageAvailable)storageStatus('无法读取进度；打卡仅本次有效。');

  var tt=document.getElementById('themeToggle');
  if(tt)tt.addEventListener('click',function(){
    var cur=document.documentElement.getAttribute('data-theme');
    var dark=cur?cur==='dark':matchMedia('(prefers-color-scheme: dark)').matches;
    var next=dark?'light':'dark';
    document.documentElement.setAttribute('data-theme',next);
    try{localStorage.setItem('recsys-theme',next);}catch(_){storageStatus('未保存：浏览器存储不可用，主题更改仅本次有效。');}});
  var bar=document.getElementById('scrollbar');
  addEventListener('scroll',function(){var h=document.documentElement,
    m=h.scrollHeight-h.clientHeight;bar.style.width=(m>0?(h.scrollTop/m*100):0)+'%';},{passive:true});
  };
})();

(function(){try{var t=localStorage.getItem('recsys-theme');
if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t);}catch(_){}})();
