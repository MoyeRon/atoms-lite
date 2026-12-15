import type { TrackId } from "@/lib/types";

export interface BridgeOptions {
  projectId: string;
  track: TrackId;
  standalone: boolean;
}

/**
 * Injects the zero-dependency window.ATOMS_DB persistence bridge into a single-file HTML app.
 * - Online preview (standalone=false): syncs localStorage + backend /api/apps/:id/state
 * - Exported HTML (standalone=true / file://): seamlessly uses localStorage offline
 */
export function injectPersistenceBridge(
  rawHtml: string,
  options: BridgeOptions,
): string {
  const safeId = JSON.stringify(options.projectId).replace(/</g, "\\u003c");
  const safeTrack = JSON.stringify(options.track).replace(/</g, "\\u003c");
  const isStandalone = options.standalone ? "true" : "false";

  const bridgeScript = `<script data-atoms-bridge="1">
(function(){
  var PID = ${safeId};
  var TRACK = ${safeTrack};
  var STANDALONE = ${isStandalone};
  var KEY = "atoms_lite_state:" + PID + ":" + TRACK;
  var TIMER = null;
  var LAST_JSON = "";

  function clone(val) {
    try { return JSON.parse(JSON.stringify(val)); } catch (e) { return val; }
  }

  function readLocal() {
    try {
      var raw = window.localStorage.getItem(KEY);
      if (!raw) return null;
      LAST_JSON = raw;
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }

  function writeLocal(val) {
    try {
      var str = JSON.stringify(val);
      LAST_JSON = str;
      window.localStorage.setItem(KEY, str);
      return str;
    } catch (e) {
      return "";
    }
  }

  function canSyncRemote() {
    return !STANDALONE && typeof window.fetch === "function" &&
      (window.location.protocol === "http:" || window.location.protocol === "https:");
  }

  function pushRemote(jsonStr) {
    if (!canSyncRemote() || !jsonStr) return;
    if (TIMER) clearTimeout(TIMER);
    TIMER = setTimeout(function() {
      try {
        fetch("/api/apps/" + encodeURIComponent(PID) + "/state?track=" + encodeURIComponent(TRACK), {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: jsonStr,
          keepalive: true
        }).catch(function(){});
      } catch (e) {}
    }, 280);
  }

  function pullRemote() {
    if (!canSyncRemote()) return;
    try {
      fetch("/api/apps/" + encodeURIComponent(PID) + "/state?track=" + encodeURIComponent(TRACK), {
        cache: "no-store"
      })
      .then(function(r) { return r.ok ? r.json() : null; })
      .then(function(payload) {
        if (!payload || payload.state === null || payload.state === undefined) return;
        var remoteStr = JSON.stringify(payload.state);
        if (remoteStr && remoteStr !== LAST_JSON) {
          writeLocal(payload.state);
          try {
            window.dispatchEvent(new CustomEvent("atoms-db-synced", { detail: clone(payload.state) }));
          } catch (e) {}
        }
      })
      .catch(function(){});
    } catch (e) {}
  }

  window.ATOMS_DB = {
    projectId: PID,
    track: TRACK,
    load: function(defaultState) {
      var local = readLocal();
      pullRemote();
      return local !== null ? local : clone(defaultState);
    },
    save: function(nextState) {
      var jsonStr = writeLocal(nextState);
      pushRemote(jsonStr);
      return nextState;
    },
    reset: function(defaultState) {
      var fresh = clone(defaultState);
      var jsonStr = writeLocal(fresh);
      pushRemote(jsonStr);
      return fresh;
    }
  };
})();
</script>`;

  // Strip any duplicate bridge tag if re-injecting
  const cleaned = rawHtml.replace(
    /<script\s+data-atoms-bridge="1">[\s\S]*?<\/script>\s*/gi,
    "",
  );

  if (/<head[^>]*>/i.test(cleaned)) {
    return cleaned.replace(/<head([^>]*)>/i, `<head$1>\n${bridgeScript}`);
  }
  if (/<html[^>]*>/i.test(cleaned)) {
    return cleaned.replace(/<html([^>]*)>/i, `<html$1>\n<head>${bridgeScript}</head>`);
  }
  return `${bridgeScript}\n${cleaned}`;
}
