(function () {
  function payload() { try { return JSON.parse(document.getElementById('flarum-json-payload').textContent) || {}; } catch (e) { return {}; } }
  function attr(n) { var p = payload(); var r = (p.resources || [])[0] || {}; return (r.attributes && r.attributes[n]) || ''; }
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
    var existing = document.getElementById('complaint-nav-link');
    if (existing && existing.dataset.placed) return;
    // Sit in the main header nav next to the existing page links
    // (社区规则 / 关于…), inheriting their exact markup and style.
    var anchor = document.querySelector('header a[href$="/p/rules"], .Header-navigation a[href$="/p/rules"]') ||
      document.querySelector('header a[href*="/p/"], .Header-navigation a[href*="/p/"]');
    if (existing && !anchor) return;
    if (existing) existing.closest('li,span').remove();
    if (anchor) {
      var item = anchor.closest('li') || anchor;
      var clone = item.cloneNode(true);
      var link = clone.tagName === 'A' ? clone : clone.querySelector('a');
      if (!link) return;
      link.id = 'complaint-nav-link';
      link.dataset.placed = '1';
      link.href = '/complaint';
      link.removeAttribute('aria-current');
      var icon = link.querySelector('i, svg');
      link.textContent = '';
      if (icon) { icon.className = 'icon fas fa-bullhorn Button-icon'; link.appendChild(icon); }
      link.appendChild(document.createTextNode('投诉助手'));
      item.parentNode.insertBefore(clone, item);
      return;
    }
    var nav = document.querySelector('.Header-navigation ul') || document.querySelector('.Header-navigation');
    if (!nav) return;
    var li = document.createElement(nav.tagName === 'UL' ? 'li' : 'span');
    li.innerHTML = '<a id="complaint-nav-link" href="/complaint">投诉助手</a>';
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
    var mini = attr('complaintMiniProgram') || '@深圳-民意速办';
    var phone = attr('complaintPhone') || '12345';
    var ticketOn = String(attr('complaintTicketEnabled')) !== '0';
    var countsOn = String(attr('complaintCountsPublic')) !== '0';
    var today = new Date();
    var iso = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
    var wrap = document.createElement('div');
    wrap.id = 'complaint-helper';
    wrap.style.cssText = 'max-width:760px;margin:24px auto;padding:16px;color:var(--text-color);';
    var opts = Object.keys(TYPES).map(function (k) { return '<option value="' + k + '">' + TYPES[k] + '</option>'; }).join('');
    if (!document.getElementById('ch-style')) {
      var st = document.createElement('style'); st.id = 'ch-style';
      st.textContent =
        '#complaint-helper label{display:block;font-size:14px;line-height:1.5;min-width:0;}' +
        '#complaint-helper select,#complaint-helper input,#complaint-helper textarea{box-sizing:border-box;width:100%;max-width:100%;font-size:16px;line-height:1.4;color:var(--text-color);background-color:var(--body-bg);border:1px solid rgba(127,127,127,.45);border-radius:10px;margin-top:6px;}' +
        '#complaint-helper select{-webkit-appearance:none;appearance:none;min-height:48px;padding:12px 38px 12px 12px;background-image:url("data:image/svg+xml;charset=UTF-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'14\' height=\'9\' viewBox=\'0 0 14 9\'%3E%3Cpath d=\'M1 1l6 6 6-6\' fill=\'none\' stroke=\'%23888\' stroke-width=\'2\' stroke-linecap=\'round\'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 14px center;background-size:14px 9px;text-overflow:ellipsis;white-space:nowrap;overflow:hidden;}' +
        '#complaint-helper input{min-height:48px;padding:12px;}' +
        '#complaint-helper textarea{padding:12px;resize:vertical;}' +
        '#complaint-helper select:focus,#complaint-helper input:focus,#complaint-helper textarea:focus{outline:2px solid var(--primary-color,#0f766e);outline-offset:1px;}' +
        '.ch-ticket-row{display:flex;gap:10px;margin-top:12px;align-items:stretch;}' +
        '.ch-ticket-row input{flex:1;min-width:0;margin-top:0;height:48px;}' +
        '.ch-ticket-row button{flex:0 0 auto;height:48px;padding:0 20px;border-radius:10px;white-space:nowrap;}' +
        '.ch-house-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1fr);gap:10px;}' +
        '@media (max-width:480px){.ch-house-grid{gap:8px;}#complaint-helper select{padding:12px 30px 12px 10px;background-position:right 10px center;}}';
      document.head.appendChild(st);
    }
    wrap.innerHTML =
      '<h1 style="font-size:24px;margin:8px 0;">投诉助手</h1>' +
      '<p style="color:var(--muted-color);">选类型、填几项，自动生成投诉文本。复制后到「' + esc(mini) + '」小程序、i深圳或拨打' + esc(phone) + '提交，政府工单由本人实名提交。</p>' +
      '<div style="background:var(--control-bg);border:1px solid rgba(127,127,127,.3);border-radius:12px;padding:16px;display:grid;gap:12px;">' +
      '<label>问题类型<select id="ch-type" class="FormControl">' + opts + '</select></label>' +
      '<div class="ch-house-grid">' +
      '<label>楼栋<select id="ch-building" class="FormControl"><option value="">选择楼栋</option></select></label>' +
      '<label>单元<select id="ch-unit" class="FormControl"><option value="">选择单元</option></select></label>' +
      '<label>房号（可选）<select id="ch-room" class="FormControl"><option value="">不填房号</option></select></label></div>' +
      '<label>发生日期<input id="ch-date" type="date" class="FormControl" value="' + iso + '"></label>' +
      '<label>简述<textarea id="ch-desc" class="FormControl" rows="4" placeholder="发生了什么、后果、物业答复"></textarea></label>' +
      '<label>生成的投诉文本<textarea id="ch-out" class="FormControl" rows="7" readonly></textarea></label>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;"><button id="ch-copy" class="Button Button--primary">一键复制</button><span id="ch-msg" style="align-self:center;"></span></div>' +
      '</div>' +
      '<div style="margin-top:16px;background:var(--control-bg);border:1px solid rgba(127,127,127,.3);border-radius:12px;padding:16px;">' +
      '<h2 style="font-size:18px;margin-top:0;">提交入口</h2>' +
      '<p style="line-height:1.9;margin:0 0 12px;">事发地址填' + esc(address || estate) + '，补充地址填所选楼栋单元。微信小程序无法从网页直达：复制小程序名后打开微信，搜索粘贴即可进入；也可拨打' + esc(phone) + '口述。</p>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;">' +
      '<button id="ch-copy-mini" class="Button Button--primary">复制小程序名「' + esc(mini) + '」</button>' +
      '<a class="Button" href="weixin://">打开微信</a>' +
      '<a class="Button" href="tel:' + esc(phone) + '">拨打' + esc(phone) + '</a></div>' +
      (ticketOn
        ? '<p style="color:var(--muted-color);margin:12px 0 0;">提交后把工单号填回下面，论坛只汇总同类数量，不公开房号电话。</p>' +
          '<div class="ch-ticket-row"><input id="ch-ticket" class="FormControl" placeholder="工单号"><button id="ch-save" class="Button Button--primary">回填工单号</button></div>'
        : '') +
      (countsOn ? '<p id="ch-counts" style="color:var(--muted-color);margin-bottom:0;"></p>' : '') + '</div>';
    app.appendChild(wrap);
    function placeText() {
      var b = document.getElementById('ch-building').value;
      var u = document.getElementById('ch-unit').value;
      var r = document.getElementById('ch-room').value;
      return b + u + (r ? r + '室' : '');
    }
    function gen() {
      var t = document.getElementById('ch-type').value;
      var place = placeText();
      var date = document.getElementById('ch-date').value;
      var d = date ? date.split('-') : [];
      var dateCn = d.length === 3 ? d[0] + '年' + Number(d[1]) + '月' + Number(d[2]) + '日' : '';
      var desc = document.getElementById('ch-desc').value.trim();
      var appeal = APPEALS[t].replace('小区全部电梯', estate + '全部电梯');
      var text = '我是' + estate + (place ? place : '') + '业主，反映' + TYPES[t] + '问题。' +
        (dateCn ? dateCn + '，' : '') + (desc || '（请补充具体情况）') + '。' + appeal;
      document.getElementById('ch-out').value = text.replace(/。。/g, '。');
    }
    ['ch-type', 'ch-date', 'ch-desc'].forEach(function (id) {
      document.getElementById(id).addEventListener('input', gen);
      document.getElementById(id).addEventListener('change', gen);
    });
    // Cascading building -> unit -> room from the residences data.
    function fillSelect(id, values, firstLabel) {
      var sel = document.getElementById(id);
      sel.innerHTML = '<option value="">' + firstLabel + '</option>' +
        values.map(function (v) { return '<option value="' + esc(v) + '">' + esc(v) + '</option>'; }).join('');
    }
    function loadHouses() {
      var b = document.getElementById('ch-building').value;
      var u = document.getElementById('ch-unit').value;
      var q = '/api/hooey/complaints/houses?building=' + encodeURIComponent(b) + '&unit=' + encodeURIComponent(u);
      fetch(q).then(function (r) { return r.json(); }).then(function (j) {
        if (!b) fillSelect('ch-building', j.buildings || [], '选择楼栋');
        if (b && !u) fillSelect('ch-unit', j.units || [], '选择单元');
        if (b && u) fillSelect('ch-room', j.rooms || [], '不填房号');
        gen();
      }).catch(function () { gen(); });
    }
    document.getElementById('ch-building').addEventListener('change', function () {
      fillSelect('ch-unit', [], '选择单元'); fillSelect('ch-room', [], '不填房号'); loadHouses();
    });
    document.getElementById('ch-unit').addEventListener('change', function () {
      fillSelect('ch-room', [], '不填房号'); loadHouses();
    });
    document.getElementById('ch-room').addEventListener('change', gen);
    loadHouses();
    gen();
    document.getElementById('ch-copy-mini').onclick = function () {
      function done() { document.getElementById('ch-msg').textContent = '小程序名已复制，打开微信搜索粘贴。'; }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(mini).then(done, done);
      else done();
    };
    document.getElementById('ch-copy').onclick = function () {
      var out = document.getElementById('ch-out'); out.select();
      function done() { document.getElementById('ch-msg').textContent = '已复制，去民意速办粘贴提交。'; }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(out.value).then(done, function () { document.execCommand('copy'); done(); });
      else { document.execCommand('copy'); done(); }
    };
    function counts() {
      if (!countsOn) return;
      fetch('/api/hooey/complaints/counts').then(function (r) { return r.json(); }).then(function (j) {
        var parts = Object.keys(TYPES).filter(function (k) { return j.counts && j.counts[k]; }).map(function (k) { return TYPES[k] + ' ' + j.counts[k] + '单'; });
        var countsEl = document.getElementById('ch-counts');
        countsEl.textContent = j.total ? ('已回填工单共' + j.total + '单：' + parts.join('、')) : '';
        countsEl.style.display = j.total ? '' : 'none';
      }).catch(function () {});
    }
    counts();
    if (ticketOn) document.getElementById('ch-save').onclick = function () {
      var msg = document.getElementById('ch-msg');
      if (!loggedIn()) { msg.textContent = '回填工单号需先登录论坛。'; return; }
      fetch('/api/hooey/complaints/ticket', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf() }, body: JSON.stringify({ type: document.getElementById('ch-type').value, ticket_no: document.getElementById('ch-ticket').value.trim() }) })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          if (res.ok) msg.textContent = res.j.duplicate ? '这个工单号已回填过。' : '已回填，谢谢。';
          else if (res.j.error === 'resident_required') msg.textContent = '回填工单号需先完成房屋认证。';
          else if (res.j.error === 'login_required') msg.textContent = '请先登录再回填工单号。';
          else if (res.j.error === 'ticket_taken') msg.textContent = '这个工单号已被回填过。';
          else if (res.j.error === 'rate_limited') msg.textContent = '回填太频繁，请稍后再试。';
          else msg.textContent = '回填失败，请检查工单号。';
          counts();
        })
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
