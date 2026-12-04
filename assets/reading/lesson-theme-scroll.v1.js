(function () {
  var lesson = window.ADHDLearnLesson = window.ADHDLearnLesson || {};
  lesson.initThemeScroll = function () {
  var tt=document.getElementById('themeToggle');
  if(tt)tt.addEventListener('click',function(){
    var cur=document.documentElement.getAttribute('data-theme');
    var dark=cur?cur==='dark':matchMedia('(prefers-color-scheme: dark)').matches;
    var next=dark?'light':'dark';
    document.documentElement.setAttribute('data-theme',next);
    localStorage.setItem('recsys-theme',next);});
  var bar=document.getElementById('scrollbar');
  addEventListener('scroll',function(){var h=document.documentElement,
    m=h.scrollHeight-h.clientHeight;bar.style.width=(m>0?(h.scrollTop/m*100):0)+'%';},{passive:true});
  };
})();

(function(){var t=localStorage.getItem('recsys-theme');
if(t)document.documentElement.setAttribute('data-theme',t);})();
