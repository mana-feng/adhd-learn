(function () {
  var loader = document.currentScript.nextElementSibling;
  if (!loader || !loader.hasAttribute('data-lesson-katex')) return;
  loader.addEventListener('load', function () {
    renderMathInElement(document.body,{delimiters:[{left:'$$',right:'$$',display:true},{left:'$',right:'$',display:false}],throwOnError:false});
  }, { once: true });
})();
