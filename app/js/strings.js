/* ---------------------------------------------------------------------------
   strings.js — every piece of user-facing text on this page.

   Nothing renders a literal string inline. Keeping them here means the page can
   be translated, proof-read, or retoned without touching logic, and it makes it
   obvious at a glance whether any failure path is still saying "Error".

   RULE: every failure has its own message that tells the viewer what actually
   happened and what they can do. "Error" is never acceptable on a screen
   somebody is looking at from a sofa with only a remote.
   --------------------------------------------------------------------------- */

window.S = {

  /* The one place the display name lives on the web side. app.js pushes it
     into the wordmark and the document title, so renaming the app is this
     line plus strings.xml in the APK. */
  'app.name':             'KD Fireboard',

  /* --- Speed test --------------------------------------------------------- */
  'speed.title':          'Internet speed',
  'speed.hint':           'Press OK to test',
  'speed.hint.again':     'Press OK to test again',
  'speed.idle':           'Ready when you are',
  'speed.idle.sub':       'Nothing is measured until you ask — the test uses real data.',
  'speed.stage.latency':  'Measuring response time…',
  'speed.stage.download': 'Measuring download…',
  'speed.stage.upload':   'Measuring upload…',
  'speed.stage.done':     'Test complete',
  'speed.running':        'Testing…',
  'speed.unit':           'Mbps',
  'speed.metric.down':    'Download',
  'speed.metric.up':      'Upload',
  'speed.metric.ping':    'Latency',
  'speed.metric.jitter':  'Jitter',
  'speed.pending':        '—',

  /* Each of these is a distinct, diagnosable failure. */
  'speed.err.offline':    'No internet connection. Check your network in Fire TV Settings.',
  'speed.err.blocked':    'Could not reach the test server. A router, DNS filter or VPN may be blocking it.',
  'speed.err.timeout':    'The test timed out. Your connection may be very slow or unstable.',
  'speed.err.http':       'The test server replied with an error ({0}). Try again in a moment.',
  'speed.err.aborted':    'Test stopped.',
  'speed.link.wifi':      'Wi‑Fi · {0} Mbps link',
  'speed.link.wifi.weak': 'Wi‑Fi · {0} Mbps link · weak signal',
  'speed.link.ethernet':  'Wired connection',

  /* --- System ------------------------------------------------------------- */
  'sys.title':            'This device',
  'sys.storage':          'Storage',
  'sys.memory':           'Memory',
  'sys.device':           'Device',
  'sys.system':           'System',
  'sys.free':             '{0} free of {1}',
  'sys.storage.low':      '{0} free of {1} · running low',
  'sys.storage.critical': '{0} free of {1} · almost full',
  'sys.unavailable':      'Device details are only available inside the app, not in a web browser.',
  'sys.unreadable':       'Device details could not be read.',

  /* --- Clock -------------------------------------------------------------- */
  'clock.date':           '{weekday}, {day} {month}',

  /* --- Actions (dormant in v1) -------------------------------------------- */
  'action.open':          'Open',
  'action.get':           'Get',
  'action.err.nostore':   'The Amazon Appstore could not be opened on this device.',
  'action.err.notfound':  '{0} is not installed on this device.',
  'action.err.noshell':   'This link only works inside the app.',

  /* --- Shell / general ---------------------------------------------------- */
  'general.offline':      'No internet connection',
  'general.offline.sub':  'The clock keeps working. Everything else resumes when the network is back.'
};

/* Tiny positional formatter: S.fmt('a {0} b', 'x'). No dependencies, and it
   keeps placeholder order under the translator's control. */
window.S.fmt = function (key, a, b) {
  var s = window.S[key];
  if (s === undefined) { return key; }          // Loud on purpose: a missing
  if (a !== undefined) { s = s.split('{0}').join(a); }  // key shows as the key.
  if (b !== undefined) { s = s.split('{1}').join(b); }
  return s;
};
