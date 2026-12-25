(function () {
  // Plain-JS admin settings (no build step): core registry API.
  var app = flarum.reg.get('core', 'admin/app');

  app.initializers.add('leungking-complaint-helper-admin', function () {
    app.registry
      .for('leungking-complaint-helper')
      .registerSetting({
        setting: 'leungking-complaint-helper.estate',
        type: 'text',
        label: '小区名',
        help: '生成投诉文本里的小区名。留空显示「本小区」。',
      })
      .registerSetting({
        setting: 'leungking-complaint-helper.address',
        type: 'text',
        label: '事发地址',
        help: '提交入口提示里填的事发地址。留空则用小区名。',
      })
      .registerSetting({
        setting: 'leungking-complaint-helper.mini_program',
        type: 'text',
        label: '小程序名',
        help: '复制按钮复制的微信小程序名。',
      })
      .registerSetting({
        setting: 'leungking-complaint-helper.phone',
        type: 'text',
        label: '投诉电话',
        help: '拨打按钮的电话号码。',
      })
      .registerSetting({
        setting: 'leungking-complaint-helper.ticket_enabled',
        type: 'bool',
        label: '开启工单号回填',
        help: '登录用户提交后可回填工单号。关掉后隐藏回填框，接口也拒绝回填。',
      })
      .registerSetting({
        setting: 'leungking-complaint-helper.counts_public',
        type: 'bool',
        label: '公开工单计数',
        help: '页面显示各类型已回填工单数量（只显示数量，不公开工单号和房号）。',
      });
  });
})();

module.exports = {};
