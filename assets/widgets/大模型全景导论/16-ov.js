/* 大模型 16 的打分表和「下一步」：算每行总分，保存到当前浏览器。
 * 原来写在 overview-reading.js 里（那份脚本要求旧的「本页跳读」侧栏）；存储键沿用原来的
 * overview-reading:v1:<页面路径>:scores / :choice，以前保存的分数和笔记照常读出。 */
(function () {
  'use strict';
  var key = 'overview-reading:v1:' + decodeURI(location.pathname);
  document.querySelectorAll('.ov-choice,.ov-score').forEach(function (box) {
    var fields = [].slice.call(box.querySelectorAll('input,textarea,select'));
    var status = box.querySelector('.ov-choice-status');
    var stateKey = key + (box.classList.contains('ov-score') ? ':scores' : ':choice');
    try {
      var old = JSON.parse(localStorage.getItem(stateKey) || '{}');
      fields.forEach(function (f) {
        if (typeof old[f.name] === 'string' && (!f.options || [].some.call(f.options, function (o) { return o.value === old[f.name]; }))) f.value = old[f.name];
      });
    } catch (e) { if (status) status.textContent = '无法读取此前的选择。'; }
    function totals() {
      var w = Number((box.querySelector('[name=interest-weight]') || {}).value || 1);
      box.querySelectorAll('tbody tr').forEach(function (row) {
        var v = [].map.call(row.querySelectorAll('[data-score]'), function (f) { return f.value; });
        var out = row.querySelector('output');
        if (out) out.textContent = v.some(function (x) { return x === ''; }) ? '未完成' : String(Number(v[0]) + Number(v[1]) * w + Number(v[2]));
      });
    }
    totals();
    box.addEventListener('change', totals);
    var btn = box.querySelector('.ov-choice-save');
    if (btn) btn.addEventListener('click', function () {
      try {
        localStorage.setItem(stateKey, JSON.stringify(Object.fromEntries(fields.map(function (f) { return [f.name, f.value]; }))));
        status.textContent = '已保存在当前浏览器；这只是你的学习笔记，不代表任务完成。';
      } catch (e) { status.textContent = '未保存：请自行复制笔记或分数。'; }
    });
  });
})();
