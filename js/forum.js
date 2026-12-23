(function () {
  function payload() { try { return JSON.parse(document.getElementById('flarum-json-payload').textContent) || {}; } catch (e) { return {}; } }
  function attr(n) { var p = payload(); return (p.forum && p.forum.attributes && p.forum.attributes[n]) || ''; }
  function csrf() { var p = payload(); return (p.session || {}).csrfToken || ''; }
  function loggedIn() { var p = payload(); return !!(p.session && p.session.userId); }
  var TYPES = { elevator: '电梯故障', property: '物业服务', renovation: '装修报备', parking: '停车', noise: '噪音', other: '其他' };
  var APPEALS = {
    elevator: '请主管部门督促物业及维保单位公开故障原因、维保复检及救援记录，全面排查小区全部电梯并公示整改结果。',
    property: '请主管部门督促物业核实处理并书面答复，公示整改结果。',
    renovation: '请主管部门核实装修报备要求并督促相关单位明确答复、规范办理。',
    parking: '请主管部门督促物业公示停车收费依据与管理规则，规范停车管理。',
    noise: '请主管部门核实噪音来源，督促责任方整改并答复处理结果。',
    other: '请主管部门核实处理并答复处理结果。'
  };
  function esc(s) { return String(s || '').replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function injectNav() {
    if (document.getElementById('complaint-nav-link')) return;
    var nav = document.querySelector('.Header-navigation .Dropdown-menu') || document.querySelector('.IndexSidebar .Dropdown-menu') || document.querySelector('.Header-navigation');
    if (!nav) return;
    var li = document.createElement(nav.tagName === 'UL' ? 'li' : 'span');
    li.innerHTML = '<a id="complaint-nav-link" href="/complaint" style="font-weight:600;">投诉助手</a>';
    nav.appendChild(li);
  }
  function render(container) {
    injectNav();
    if (!container && location.pathname !== '/complaint') return;
    if (document.getElementById('complaint-helper')) return;
    var app = container || document.getElementById('app');
    if (!app) return;
    var estate = attr('complaintEstate') || '本小区';
    var address = attr('complaintAddress') || '';
    var today = new Date(); var iso = today.toISOString().slice(0, 10);
    var wrap = document.createElement('div');
    wrap.id = 'complaint-helper';
    wrap.style.cssText = 'max-width:760px;margin:24px auto;padding:16px;color:var(--text-color);';
    var opts = Object.keys(TYPES).map(function (k) { return '<option value="' + k + '">' + TYPES[k] + '</option>'; }).join('');
    wrap.innerHTML =
      '<h1 style="font-size:24px;margin:8px 0;">投诉助手</h1>' +
      '<p style="color:var(--muted-color);">选类型、填几项，自动生成投诉文本。复制后到「@深圳-民意速办」小程序、i深圳或拨打12345提交，政府工单由本人实名提交。</p>' +
      '<div style="background:var(--control-bg);border:1px solid rgba(127,127,127,.3);border-radius:12px;padding:16px;display:grid;gap:12px;">' +
      '<label>问题类型<select id="ch-type" class="FormControl">' + opts + '</select></label>' +
      '<label>楼栋单元<input id="ch-place" class="FormControl" placeholder="x栋x单元"></label>' +
      '<label>发生日期<input id="ch-date" type="date" class="FormControl" value="' + iso + '"></label>' +
      '<label>简述<textarea id="ch-desc" class="FormControl" rows="4" placeholder="发生了什么、后果、物业答复"></textarea></label>' +
      '<label>生成的投诉文本<textarea id="ch-out" class="FormControl" rows="7" readonly></textarea></label>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;"><button id="ch-copy" class="Button Button--primary">一键复制</button><span id="ch-msg" style="align-self:center;"></span></div>' +
      '</div>' +
      '<div style="margin-top:16px;background:var(--control-bg);border:1px solid rgba(127,127,127,.3);border-radius:12px;padding:16px;">' +
      '<h2 style="font-size:18px;margin-top:0;">提交入口</h2><ol style="line-height:1.9;margin:0;padding-left:20px;">' +
      '<li>微信搜「民意速办」小程序，或i深圳APP「民生诉求」，选对应事项粘贴文本提交；事发地址填' + esc(address || estate) + '，补充地址填楼栋单元。</li>' +
      '<li>也可拨打12345政务服务便民热线口述。</li>' +
      '<li>提交后把工单号填回下面，论坛只汇总同类数量，不公开房号电话。</li></ol>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px;"><input id="ch-ticket" class="FormControl" style="flex:1;min-width:180px;" placeholder="工单号"><button id="ch-save" class="Button">回填工单号</button></div>' +
      '<p id="ch-counts" style="color:var(--muted-color);margin-bottom:0;"></p></div>';
    app.appendChild(wrap);
    function gen() {
      var t = document.getElementById('ch-type').value;
      var place = document.getElementById('ch-place').value.trim();
      var date = document.getElementById('ch-date').value;
      var d = date ? date.split('-') : [];
      var dateCn = d.length === 3 ? d[0] + '年' + Number(d[1]) + '月' + Number(d[2]) + '日' : '';
      var desc = document.getElementById('ch-desc').value.trim();
      var text = '我是' + estate + (place ? place : '') + '业主，反映' + TYPES[t] + '问题。' +
        (dateCn ? dateCn + '，' : '') + (desc || '（请补充具体情况）') + '。' + APPEALS[t];
      document.getElementById('ch-out').value = text.replace(/。。/g, '。');
    }
    ['ch-type', 'ch-place', 'ch-date', 'ch-desc'].forEach(function (id) {
      document.getElementById(id).addEventListener('input', gen);
      document.getElementById(id).addEventListener('change', gen);
    });
    gen();
    document.getElementById('ch-copy').onclick = function () {
      var out = document.getElementById('ch-out'); out.select();
      function done() { document.getElementById('ch-msg').textContent = '已复制，去民意速办粘贴提交。'; }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(out.value).then(done, function () { document.execCommand('copy'); done(); });
      else { document.execCommand('copy'); done(); }
    };
    function counts() {
      fetch('/api/hooey/complaints/counts').then(function (r) { return r.json(); }).then(function (j) {
        var parts = Object.keys(TYPES).filter(function (k) { return j.counts && j.counts[k]; }).map(function (k) { return TYPES[k] + ' ' + j.counts[k] + '单'; });
        document.getElementById('ch-counts').textContent = j.total ? ('已回填工单共' + j.total + '单：' + parts.join('、')) : '暂无回填工单。';
      }).catch(function () {});
    }
    counts();
    document.getElementById('ch-save').onclick = function () {
      var msg = document.getElementById('ch-msg');
      if (!loggedIn()) { msg.textContent = '回填工单号需先登录论坛。'; return; }
      fetch('/api/hooey/complaints/ticket', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf() }, body: JSON.stringify({ type: document.getElementById('ch-type').value, ticket_no: document.getElementById('ch-ticket').value.trim() }) })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) { msg.textContent = res.ok ? (res.j.duplicate ? '这个工单号已回填过。' : '已回填，谢谢。') : '回填失败，请检查工单号。'; counts(); })
        .catch(function () { msg.textContent = '回填失败，请重试。'; });
    };
  }
  // Client-side route registration (same pattern as residences
  // /my-houses and mortgage-calc /mortgage): the extend.php
  // Frontend->route() only registers the server route; without
  // app.routes[...] the SPA router treats /complaint as unknown
  // and redirects home.
  try {
    var reg = window.flarum && window.flarum.reg;
    var appMod = reg && reg.get('core', 'forum/app');
    var compMod = reg && reg.get('core', 'common/Component');
    var flarumApp = appMod && (appMod.default || appMod);
    var BaseComponent = compMod && (compMod.default || compMod);
    if (flarumApp && flarumApp.initializers && BaseComponent) {
      flarumApp.initializers.add('leungking-complaint-helper', function () {
        class ComplaintPage extends BaseComponent {
          view() {
            return window.m('div', {
              oncreate: function (vnode) { render(vnode.dom); },
            });
          }
        }
        flarumApp.routes['hooey.complaint'] = { path: '/complaint', component: ComplaintPage };
      });
    }
  } catch (e) { /* never break boot */ }
  function init() { render(); new MutationObserver(function () { render(); }).observe(document.body, { childList: true, subtree: true }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
module.exports = {};
