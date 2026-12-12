'use strict';
/**
 * 微信小游戏轻量运行时兼容补丁（CommonJS 版本，供纯 JS 游戏打包复用）。
 */

function patchCanvas2DCompat(ctx) {
  if (!ctx || typeof ctx !== 'object' || ctx.__sharedWx2dPatched) return ctx;
  ctx.__sharedWx2dPatched = true;

  if (typeof ctx.roundRect !== 'function') {
    ctx.roundRect = function (rx, ry, rw, rh, radii) {
      var raw = Array.isArray(radii) ? Number(radii[0] || 0) : Number(radii || 0);
      var r = Math.max(0, Math.min(raw, Math.abs(rw) * 0.5, Math.abs(rh) * 0.5));
      ctx.moveTo(rx + r, ry);
      ctx.lineTo(rx + rw - r, ry);
      ctx.quadraticCurveTo(rx + rw, ry, rx + rw, ry + r);
      ctx.lineTo(rx + rw, ry + rh - r);
      ctx.quadraticCurveTo(rx + rw, ry + rh, rx + rw - r, ry + rh);
      ctx.lineTo(rx + r, ry + rh);
      ctx.quadraticCurveTo(rx, ry + rh, rx, ry + rh - r);
      ctx.lineTo(rx, ry + r);
      ctx.quadraticCurveTo(rx, ry, rx + r, ry);
      ctx.closePath();
    };
  }

  if (typeof ctx.ellipse !== 'function') {
    ctx.ellipse = function (cx, cy, rx, ry, rot, startA, endA, ccw) {
      ctx.save();
      ctx.translate(cx, cy);
      if (rot) ctx.rotate(rot);
      ctx.scale(rx || 1, ry || 1);
      ctx.arc(0, 0, 1, startA || 0, endA === undefined ? Math.PI * 2 : endA, !!ccw);
      ctx.restore();
    };
  }

  return ctx;
}

function readWechatViewport(wxApi, opts) {
  var o = opts || {};
  var fallbackWidth = o.fallbackWidth !== undefined ? o.fallbackWidth : 390;
  var fallbackHeight = o.fallbackHeight !== undefined ? o.fallbackHeight : 844;
  var minTop = o.minTop !== undefined ? o.minTop : 8;
  var minBottom = o.minBottom !== undefined ? o.minBottom : 8;
  var maxDpr = o.maxDpr !== undefined ? o.maxDpr : 2;
  var capsuleGap = o.capsuleGap !== undefined ? o.capsuleGap : 8;

  var info = null;
  try {
    info = wxApi && typeof wxApi.getWindowInfo === 'function'
      ? wxApi.getWindowInfo()
      : (wxApi && typeof wxApi.getSystemInfoSync === 'function' ? wxApi.getSystemInfoSync() : null);
  } catch (e) {
    info = null;
  }

  var rawW = Number((info && (info.windowWidth !== undefined ? info.windowWidth : info.screenWidth)) || 0);
  var rawH = Number((info && (info.windowHeight !== undefined ? info.windowHeight : info.screenHeight)) || 0);
  var valid = Number.isFinite(rawW) && rawW > 0 && Number.isFinite(rawH) && rawH > 0;
  var width = valid ? rawW : fallbackWidth;
  var height = valid ? rawH : fallbackHeight;

  var rawDpr = Number((info && info.pixelRatio) || 1);
  var dpr = Math.min(maxDpr, Math.max(1, Number.isFinite(rawDpr) && rawDpr > 0 ? rawDpr : 1));

  var capsule = null;
  try {
    var rect = wxApi && typeof wxApi.getMenuButtonBoundingClientRect === 'function'
      ? wxApi.getMenuButtonBoundingClientRect()
      : null;
    if (rect && Number(rect.bottom) > 0) {
      var capTop = Number(rect.top || 0);
      var capBottom = Number(rect.bottom || 0);
      var capWidth = Number(rect.width || 87);
      var capRight = Number(rect.right || Math.max(0, width - 12));
      var capLeft = Number(rect.left !== undefined ? rect.left : Math.max(0, capRight - capWidth));
      capsule = {
        top: capTop,
        bottom: capBottom,
        left: capLeft,
        right: capRight,
        width: capWidth,
        height: Number(rect.height || Math.max(0, capBottom - capTop)),
      };
    }
  } catch (e2) {
    capsule = null;
  }

  var safeTop = Number((info && info.safeArea && info.safeArea.top) || 0);
  var safeBottom = Number((info && info.safeArea && info.safeArea.bottom !== undefined ? info.safeArea.bottom : height));
  var capsuleBottom = capsule ? capsule.bottom : 0;
  var top = Math.max(
    minTop,
    Number.isFinite(safeTop) ? safeTop : 0,
    capsuleBottom > 0 ? capsuleBottom + capsuleGap : 0
  );
  var bottom = Math.max(minBottom, Number.isFinite(safeBottom) ? height - safeBottom : 0);

  return { valid: valid, width: width, height: height, dpr: dpr, top: top, bottom: bottom, capsule: capsule };
}

function normalizeWxPerfNow(wxApi) {
  try {
    var perfObj = wxApi && typeof wxApi.getPerformance === 'function' ? wxApi.getPerformance() : null;
    var rawTs = perfObj && typeof perfObj.now === 'function' ? Number(perfObj.now()) : NaN;
    if (Number.isFinite(rawTs) && rawTs >= 0) {
      return rawTs > 1e13 ? rawTs * 0.001 : rawTs;
    }
  } catch (e) {
    // 忽略异常
  }
  return Date.now();
}

function showWxBootError(wxApi, prefix, err, title) {
  var detail = err && typeof err === 'object' && 'message' in err ? String(err.message || err) : String(err || '未知异常');
  var msg = prefix + ': ' + detail;
  try { console.error('[wx-boot-error]', err); } catch (e) {}
  if (wxApi && typeof wxApi.showModal === 'function') {
    try {
      wxApi.showModal({
        title: title || '启动异常诊断',
        content: msg.slice(0, 300),
        showCancel: false,
      });
    } catch (e2) {}
  }
}

function installWxBootErrorGuard(wxApi, title) {
  var bootOk = false;
  var modalShown = false;

  function report(prefix, err) {
    if (modalShown) {
      try { console.error('[wx-runtime-error]', prefix, err); } catch (e) {}
      return;
    }
    modalShown = true;
    showWxBootError(wxApi, prefix, err, title);
  }

  if (wxApi && typeof wxApi.onError === 'function') {
    try {
      wxApi.onError(function (err) {
        if (!bootOk) {
          report('运行时异常', err);
        } else {
          try { console.error('[wx-runtime-error]', err); } catch (e) {}
        }
      });
    } catch (e) {}
  }

  return {
    markBootOk: function () { bootOk = true; },
    report: report,
  };
}

module.exports = {
  patchCanvas2DCompat: patchCanvas2DCompat,
  readWechatViewport: readWechatViewport,
  normalizeWxPerfNow: normalizeWxPerfNow,
  showWxBootError: showWxBootError,
  installWxBootErrorGuard: installWxBootErrorGuard,
};
