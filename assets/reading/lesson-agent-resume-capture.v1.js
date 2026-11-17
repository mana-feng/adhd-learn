
(function(){
  function run(){
    if(!document.body.classList.contains('agent-engineering-reader'))return;
    var layout=document.querySelector('.cross-layout');if(!layout)return;
    var links=Array.prototype.slice.call(layout.querySelectorAll('.lesson-route-links a'));
    var targets=links.map(function(a){return document.getElementById(decodeURIComponent(a.hash.slice(1)));});
    var last=targets[0]&&targets[0].id;
    function rememberVisible(){var seen=null;targets.forEach(function(t){if(t&&t.getBoundingClientRect().top<=innerHeight*.4)seen=t.id;});if(seen)last=seen;}
    addEventListener('scroll',rememberVisible,{passive:true});rememberVisible();
    layout.addEventListener('click',function(event){var a=event.target.closest('.lesson-route-links a,.lesson-save-status a');if(a){var id=decodeURIComponent(a.hash.slice(1));if(targets.some(function(t){return t&&t.id===id;}))last=id;}},true);
    var button=layout.querySelector('.lesson-save'),status=layout.querySelector('.lesson-save-status');
    if(!button||!status)return;
    button.addEventListener('click',function(event){
      event.stopImmediatePropagation();
      var at=targets.findIndex(function(t){return t&&t.id===last;});if(at<0)return;
      try{localStorage.setItem('reading-place:v1:'+decodeURI(location.pathname),last);
        status.textContent='已记住：'+links[at].textContent+'。';
        var a=document.createElement('a');a.href='#'+last;a.textContent='回到上次记下的位置';status.append(' ',a);
      }catch(_){status.textContent='未保存：浏览器存储不可用。可复制当前章节链接作为书签。';}
    },true);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run();
})();