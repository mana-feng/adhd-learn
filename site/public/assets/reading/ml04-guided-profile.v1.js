/* ML04 profile and historical saved-place migration. Classic script at original head slot. */
(function(){
  const config = JSON.parse(document.currentScript.previousElementSibling.textContent);
  const terms = config.tokenTerms;
  window.guidedLessonProfiles = {
    tree:{
      terms:config.terms,
      pattern:/\\text\{(?:Gini|GainRatio|Gain)\}|\\frac\{\|D\^v\|\}\{\|D\|\}|\\sum(?:_\{[^{}]*\}|_[a-z])?(?:\^\{[^{}]*\}|\^[A-Za-z0-9])?|H\(D(?:\^v)?\)|IV\(a\)|p_k(?:\^2)?|\\hat y_i|y_i/g,
      termFor:token => token.startsWith("\\sum") ? "sum" :
        terms[token.replace(/^\\text\{(.*)\}$/,"$1")]
    }
  };
  const routes = new Map(config.routeAliases);
  try {
    const key = "lesson-place:tree";
    const target = routes.get(localStorage.getItem(key));
    if (target) localStorage.setItem(key,target);
  } catch (_) {}
})();
