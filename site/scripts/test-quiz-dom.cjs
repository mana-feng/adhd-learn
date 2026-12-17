/* 对 Astro 构建产物执行实际 quiz.js；此测试运行在 DOM 模拟器中，不是浏览器测试。
 * 单独安装 linkedom，不给站点增加运行期依赖；例如：
 *   npm --prefix /tmp/quiz-test install linkedom
 *   QUIZ_DOM_MODULE=/tmp/quiz-test/node_modules/linkedom node site/scripts/test-quiz-dom.cjs site/.astro/pages-build
 */
const {parseHTML}=require(process.env.QUIZ_DOM_MODULE || 'linkedom');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {runInNewContext}=require('node:vm');
const assert=require('node:assert/strict');
const root=process.argv[2];
if (!root) throw new Error('用法：node site/scripts/test-quiz-dom.cjs <Astro 构建目录>');
const read=p=>parseHTML(readFileSync(join(root,p),'utf8'));
const quizJS=readFileSync(join(root,'assets/quiz.js'),'utf8');
function attach(page) { runInNewContext(quizJS,{document:page.document}); }
function click(page,element){ assert.ok(element); element.dispatchEvent(new page.Event('click',{bubbles:true})); }
const path='机器学习与深度学习基础/05-1.html';
const page=read(path);
attach(page);
const {document}=page;
const q=document.querySelectorAll('.ml-q');
const score=document.querySelector('.ml-quiz-score');
assert.equal(q.length,3);
const choice=(q,k)=>q.querySelector(`[data-choice=${k}]`);
click(page,choice(q[0],'a'));
click(page,choice(q[1],'f'));
click(page,choice(q[2],'b'));
assert.match(score.textContent,/已答 3 \/ 3，答对 3 题。全对/);
assert.match(q[1].querySelector('.ml-q-explain').textContent,/答案：错误/);
assert.equal(q[1].querySelector('.ml-q-explain').open,true);
click(page,document.querySelector('.ml-quiz-reset'));
assert.equal(score.textContent,'');
click(page,choice(q[1],'t'));
assert.equal(q[1].getAttribute('data-state'),'wrong');
assert.match(q[1].querySelector('.ml-q-feedback').textContent,/正确答案是「错误」/);
const mixed=read(path);
const open=read('NumPy与向量化思维/07b-ufunc协议与进阶向量化.html').document.querySelector('.ml-q');
const mixedQ=mixed.document.querySelectorAll('.ml-q');
mixedQ[2].replaceWith(open);
assert.equal(open.getAttribute('data-answer'),null);
assert.equal(open.querySelector('.ml-q-options'),null);
assert.match(open.querySelector('details').textContent,/看答案与解析/);
attach(mixed);
click(mixed,choice(mixedQ[0],'a'));
click(mixed,choice(mixedQ[1],'f'));
assert.match(mixed.document.querySelector('.ml-quiz-score').textContent,/已答 2 \/ 2，答对 2 题。全对/);
console.log('PASS: real generated HTML in DOM runtime, 05-1 scores 3/3, reset, wrong choice notes correct answer, opens explanation. Mixed single + judgment + open scores 2/2.');
