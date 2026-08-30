/* ---------------------------------------------------------------------------
   app.js — assembles the screen and owns the page lifecycle.

   Load order matters: boot.js, strings.js, bridge.js, nav.js, the widgets, then
   this. Nothing here runs until the DOM is parsed.
   --------------------------------------------------------------------------- */

(function () {
  'use strict';

  /* Which config file this brand uses.
     One copy of this page serves several apps; the shell's content URL names
     the config with ?c=, so `config.json` is KD Fireboard and `config2.json`
     is Lumen Board. Everything else about the page is shared, which is the
     whole point — a fix written once lands in both apps.

     Relative, so the site can move host or path without editing a URL.
     The charset is whitelisted and '..' rejected: this value comes from a URL
     and must not be able to walk out of the site directory. */
  var CONFIG_URL = (function () {
    try {
      var m = /[?&]c=([A-Za-z0-9._-]{1,40})/.exec(window.location.search || '');
      if (m && m[1].indexOf('..') === -1) { return '../' + m[1]; }
    } catch (e) { }
    return '../config.json';
  })();

  var config = null;
  var contentVersion = null;
  var refreshTimer = null;

  /* ------------------------------------------------------------------ toast */

  var toastTimer = null;

  function toast(text) {
    var el = document.getElementById('toast');
    if (!el) { return; }
    el.textContent = text;
    el.className = 'toast on';
    if (toastTimer) { clearTimeout(toastTimer); }
    toastTimer = setTimeout(function () { el.className = 'toast'; }, 5000);
  }

  /* ---------------------------------------------------------------- actions */
  /* Empty in v1. Every line below already works, so switching a button on is a
     `buttons` entry in config.json and nothing else. */

  function renderActions(buttons) {
    var host = document.getElementById('actions');
    if (!host) { return; }
    host.innerHTML = '';

    if (!buttons || !buttons.length) { return; }   // .actions:empty hides it

    var list = buttons.slice().filter(function (b) { return b && b.visible !== false; });
    list.sort(function (a, b) { return (a.order || 0) - (b.order || 0); });

    for (var i = 0; i < list.length; i++) {
      host.appendChild(buildAction(list[i], i));
    }

    /* Buttons only exist after config lands, which is after Nav.init(). */
    window.Nav.refresh();
  }

  function buildAction(spec, index) {
    var el = document.createElement('button');
    el.className = 'action';
    el.id = 'action-' + (spec.id || index);
    el.setAttribute('data-focusable', '');
    el.setAttribute('tabindex', '0');

    var html = '';
    if (spec.icon) {
      html += '<img class="action-icon" src="' + spec.icon + '" alt="">';
    }
    html += '<span><span class="action-label">' + (spec.label || '') + '</span>';
    if (spec.sublabel) {
      html += '<span class="action-sub" style="display:block">' + spec.sublabel + '</span>';
    }
    html += '</span>';
    el.innerHTML = html;

    var action = spec.action || {};

    /* If the target app is already installed, offer to open it instead of
       sending the viewer to a store page for something they already have. */
    if (spec.ifInstalled && action.package && window.Shell.present) {
      window.Shell.isAppInstalled(action.package).then(function (installed) {
        if (!installed) { return; }
        var lab = el.querySelector('.action-label');
        if (lab && spec.ifInstalled.label) { lab.textContent = spec.ifInstalled.label; }
        action = spec.ifInstalled.action || action;
      })['catch'](function () { /* keep the store action */ });
    }

    el.addEventListener('click', function () { runAction(action); }, false);
    return el;
  }

  function runAction(action) {
    if (!action || !action.type) { return; }

    if (!window.Shell.present) {
      toast(window.S['action.err.noshell']);
      return;
    }

    if (action.type === 'appstore') {
      window.Shell.openAppstore(action.package).then(function (r) {
        if (r === 'unavailable') { toast(window.S['action.err.nostore']); }
      })['catch'](function () { toast(window.S['action.err.nostore']); });
      return;
    }

    if (action.type === 'launch') {
      window.Shell.openApp(action.package).then(function (r) {
        if (r === 'not_installed') {
          toast(window.S.fmt('action.err.notfound', action.package));
        }
      })['catch'](function () {
        toast(window.S.fmt('action.err.notfound', action.package));
      });
      return;
    }
  }

  function setBrand(name) {
    if (!name) { return; }
    document.title = name;
    var el = document.getElementById('wordmark');
    if (el) { el.textContent = name; }
  }

  /* ----------------------------------------------------------------- config */

  function loadConfig() {
    return fetch(CONFIG_URL, { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) { throw new Error('config-http-' + res.status); }
        return res.json();
      })
      .then(function (cfg) {
        config = cfg;

        /* First read wins; later reads only look for a version change. */
        if (contentVersion === null) {
          contentVersion = cfg.contentVersion || '';
        } else if (cfg.contentVersion && cfg.contentVersion !== contentVersion) {
          /* A newer page has been published. Reload so long-running TVs pick it
             up without anyone having to restart the app. */
          window.location.reload();
          return cfg;
        }

        /* Config can override the brand, so a rename needs no new APK. The URL
           already set it, so this normally changes nothing — it exists so the
           name is not frozen into the installed app. */
        if (cfg.appName) { setBrand(cfg.appName); }

        /* A NAMED theme only. Accepting a colour map from a remote file would
           mean letting that file write arbitrary values into the page's style,
           and the themes are versioned with the CSS anyway. */
        if (typeof cfg.theme === 'string' && /^[A-Za-z0-9_-]{1,24}$/.test(cfg.theme)) {
          document.documentElement.setAttribute('data-theme', cfg.theme.toLowerCase());
        }

        renderActions(cfg.buttons);

        if (window.Shell.present && cfg.keepScreenOn !== undefined) {
          window.Shell.keepScreenOn(cfg.keepScreenOn)['catch'](function () {});
        }

        scheduleRefresh(cfg.refreshMinutes);
        return cfg;
      })
      ['catch'](function () {
        /* No config is survivable: the clock, the speed test and the device
           panel all work without it. Only the buttons depend on it, and in v1
           there are none. Retry on the normal schedule. */
        scheduleRefresh(config && config.refreshMinutes);
        return null;
      });
  }

  function scheduleRefresh(minutes) {
    var m = (typeof minutes === 'number' && minutes >= 5) ? minutes : 360;
    if (refreshTimer) { clearTimeout(refreshTimer); }
    refreshTimer = setTimeout(loadConfig, m * 60 * 1000);
  }

  /* ------------------------------------------------------------ shell hooks */
  /* The WebView translates the D-pad and OK into arrow keys and Enter on its
     own, so nav.js sees those directly. Back, Menu and the media transport
     keys never reach the page, so the shell forwards them here. Return true to
     say the page consumed the key. */

  window.__shellKey = function (name) {
    if (name === 'menu') { return false; }
    if (name === 'back') { return false; }   // v1 has one screen: let the app exit
    return false;
  };

  /* --------------------------------------------------------------- lifecycle */

  function start() {
    var clockHost = document.getElementById('clock');
    var speedHost = document.getElementById('tile-speed');
    var sysHost   = document.getElementById('tile-system');

    /* Brand name, best source first: the URL (known before first paint),
       then config.json, then the string table as a last resort. */
    setBrand(window.__brand || window.S['app.name']);

    window.Widgets.clock.mount(clockHost, {});
    window.Widgets.speed.mount(speedHost);
    window.Widgets.system.mount(sysHost);

    /* Navigation before reveal, so the first frame the viewer sees already has
       a visible focus ring rather than acquiring one a beat later. */
    window.Nav.init();

    document.getElementById('stage').className = 'ready';

    /* Tell the shell we painted, so it can cross-fade its splash out. Until
       this fires the viewer is looking at the native splash, not a white
       flash — which is the whole point of the handshake. */
    if (window.Shell.present) {
      window.Shell.ready()['catch'](function () {});
    }

    loadConfig();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, false);
  } else {
    start();
  }
})();
