window.__ModuleLoader__.load({
  id: 'dsh-ai-music-workbench',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useCallback, useRef } = React

    const PANEL_ID = 'ai-music-workbench'

    const CSS_TEXT = [
  '.mwb-crash{padding:16px;margin:16px;border:1px solid #e06c5a;border-radius:10px;background:#241614;color:#f2efe9}',
  '.mwb-crash-title{font-size:14px;font-weight:600;color:#e06c5a;margin-bottom:8px}',
  '.mwb-crash-stack{white-space:pre-wrap;font-size:11px;line-height:1.5;color:#c9c4bb}',
  '.mwb-path{word-break:break-all;font-family:ui-monospace,monospace;font-size:11px;line-height:1.5}',
  '.mwb-artifact-row{display:flex;flex-direction:column;gap:4px;padding:6px 0;border-bottom:1px dashed var(--mwb-line)}',
  '.mwb-artifact-name{font-size:12px}',
  '.mwb-audio.is-artifact{height:32px;width:100%}',
  '.mwb-artifact{display:block;font-size:12px;padding:2px 0;border-bottom:1px dashed var(--mwb-line)}',
  '.mwb-note.is-error{color:#e06c5a;font-weight:600}',
  '.mwb-root.is-simple{grid-template-columns:minmax(0,1fr) clamp(240px,18vw,340px);grid-template-rows:auto minmax(0,1fr)}',
  '.mwb-root.is-simple .mwb-nav,.mwb-root.is-simple .mwb-timeline{display:none}',
  '.mwb-simple{display:flex;flex-direction:column;gap:16px}',
  '.mwb-simple-hero{display:flex;flex-direction:column;gap:10px;padding:20px;border:1px solid var(--mwb-line);border-radius:14px;background:linear-gradient(180deg,var(--mwb-panel-2),var(--mwb-panel))}',
  '.mwb-simple-title{font-size:20px;font-weight:600;letter-spacing:-.01em}',
  '.mwb-simple-sub{font-size:13px;color:var(--mwb-ink-2);line-height:1.6}',
  '.mwb-simple-row{display:flex;align-items:center;gap:12px;margin-top:4px;flex-wrap:wrap}',
  '.mwb-simple-row button{min-height:40px;padding:0 20px;font-size:14px}',
  '.mwb-simple-note{font-size:13px;line-height:1.6}',
  '.mwb-simple-note.is-done{color:#5fbf7f;font-weight:600}',
  '.mwb-simple-note.is-error{color:#e06c5a;font-weight:600}',
  '.mwb-simple-empty{font-size:13px;color:var(--mwb-ink-2);padding:12px 0}',
  '.mwb-simple-file{font-size:13px;font-weight:600;margin-bottom:6px}',
  '.mwb-root.is-simple .mwb-textarea{min-height:88px;font-size:14px}',
  '.mwb-note.is-done{color:#5fbf7f;font-weight:600}',
  '.mwb-recent{display:flex;flex-direction:column;gap:4px;margin:6px 0}',
  '.mwb-recent-item{appearance:none;border:1px solid var(--mwb-line);background:var(--mwb-panel-2);color:var(--mwb-ink);font:inherit;font-size:12px;padding:6px 8px;border-radius:8px;text-align:left;cursor:pointer}',
  '.mwb-recent-item:hover{border-color:var(--mwb-accent)}',
  ':root{--mwb-accent:var(--dsw-alias-brand-primary,#e0a44a);--mwb-ink:var(--dsw-alias-label-primary,#f2efe9);--mwb-ink-2:var(--dsw-alias-label-secondary,#a8a49c);--mwb-line:var(--dsw-alias-border-l1,#2e2b27);--mwb-panel:var(--dsw-alias-bg-layer-1,#171614);--mwb-panel-2:var(--dsw-alias-bg-layer-2,#1e1c19);--mwb-panel-3:var(--dsw-alias-bg-layer-3,#242019);--mwb-accent-weak:var(--dsw-alias-border-brand,#8a6a33);--mwb-shadow-fab:0 6px 20px #00000061,0 1px 0 #ffffff0a inset;--mwb-shadow-fab-active:0 2px 8px #0000006b;--mwb-danger:var(--dsw-alias-label-error,#e06c5a);--mwb-ok:var(--dsw-alias-label-success,#6fbf73);--mwb-radius:10px;--mwb-gap:12px}',
  '.mwb-root{display:grid;grid-template-columns:auto minmax(0,1fr) clamp(200px,15vw,300px);grid-template-rows:auto minmax(0,1fr) auto;gap:var(--mwb-gap);padding:12px 16px 16px;background:var(--mwb-panel);color:var(--mwb-ink);min-height:100%;width:100%;max-width:none;box-sizing:border-box}',
  '@media (min-width:1800px){.mwb-root{grid-template-columns:auto minmax(0,1fr) clamp(260px,16vw,340px);gap:14px}}',
  '.mwb-transport{grid-column:1/-1;display:flex;flex-wrap:nowrap;overflow-x:auto;align-items:center;gap:12px;padding:10px 12px;border:1px solid var(--mwb-line);border-radius:var(--mwb-radius);background:linear-gradient(180deg,var(--mwb-panel-2),var(--mwb-panel))}',
  '.mwb-toolbar-toggle{margin-left:auto;appearance:none;border:1px solid var(--mwb-line);border-radius:8px;background:var(--mwb-panel);color:var(--mwb-ink);font:inherit;font-size:12px;padding:6px 10px;cursor:pointer;white-space:nowrap}',
  '.mwb-toolbar-toggle:hover{border-color:var(--mwb-accent)}',
  '.mwb-toolbar-toggle:focus-visible{outline:2px solid var(--mwb-accent);outline-offset:1px}',
  '.mwb-popover{grid-column:1/-1;border:1px solid var(--mwb-line);border-radius:var(--mwb-radius);background:var(--mwb-panel-2);padding:12px}',
  '.mwb-toggle{appearance:none;border:1px solid var(--mwb-line);border-radius:999px;background:var(--mwb-panel);color:var(--mwb-ink-2);font:inherit;font-size:12px;padding:5px 10px;cursor:pointer;white-space:nowrap}',
  '.mwb-toggle:hover{border-color:var(--mwb-accent)}',
  '.mwb-toggle.is-on{border-color:var(--mwb-accent);color:var(--mwb-accent);background:var(--mwb-panel-2);font-weight:600}',
  '.mwb-toggle:focus-visible{outline:2px solid var(--mwb-accent);outline-offset:1px}',
  '.mwb-loop-range{display:inline-flex;align-items:center;gap:4px}',
  '.mwb-loop-input{width:44px;border:1px solid var(--mwb-line);border-radius:6px;background:var(--mwb-panel);color:var(--mwb-ink);font:inherit;font-size:12px;padding:3px 4px;text-align:center}',
  '.mwb-loop-dash{color:var(--mwb-ink-2);font-size:12px}',
  '.mwb-steps{display:flex;gap:8px;padding:4px 0 0;flex-wrap:wrap}',
  '.mwb-step{appearance:none;display:inline-flex;align-items:center;gap:6px;border:1px solid var(--mwb-line);border-radius:999px;background:var(--mwb-panel-2);color:var(--mwb-ink-2);font:inherit;font-size:12px;padding:5px 12px;cursor:pointer}',
  '.mwb-step:hover:not(:disabled){border-color:var(--mwb-accent);color:var(--mwb-ink)}',
  '.mwb-step.is-done{border-color:#4f9d6b;color:#9fd7b3}',
  '.mwb-step.is-current{border-color:var(--mwb-accent);color:var(--mwb-ink);font-weight:600}',
  '.mwb-step:disabled{opacity:.55;cursor:default}',
  '.mwb-step-index{font-variant-numeric:tabular-nums}',
  '.mwb-seg{display:flex;align-items:center;gap:2px;border:1px solid var(--mwb-line);border-radius:8px;background:var(--mwb-panel-2);overflow:hidden}',
  '.mwb-seg-seek{appearance:none;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;padding:6px 8px;display:flex;flex-direction:column;gap:2px}',
  '.mwb-seg-seek:hover{background:var(--mwb-panel)}',
  '.mwb-seg-del{appearance:none;border:0;border-left:1px solid var(--mwb-line);background:none;color:var(--mwb-ink-2);font:inherit;font-size:11px;cursor:pointer;padding:6px 7px}',
  '.mwb-seg-del:hover:not(:disabled){color:#e06c5a}',
  '.mwb-seg-del:disabled{opacity:.4;cursor:default}',
  '.mwb-player{grid-column:1/-1;display:flex;align-items:center;gap:10px;padding:8px 12px;border:1px solid var(--mwb-line);border-radius:var(--mwb-radius);background:var(--mwb-panel-2)}',
  '.mwb-player-btn{appearance:none;border:1px solid var(--mwb-line);border-radius:999px;background:var(--mwb-panel);color:var(--mwb-ink);font:inherit;font-size:13px;width:30px;height:30px;cursor:pointer}',
  '.mwb-player-btn:hover{border-color:var(--mwb-accent)}',
  '.mwb-player-time{font-size:12px;font-variant-numeric:tabular-nums;color:var(--mwb-ink)}',
  '.mwb-player-name{font-size:12px;color:var(--mwb-ink-2)}',
  '.mwb-player-loop{font-size:11px;color:var(--mwb-accent);border:1px solid var(--mwb-accent);border-radius:999px;padding:1px 8px;margin-left:auto}',
  '.mwb-mode-fab{position:fixed;right:16px;bottom:16px;z-index:40;display:inline-flex;align-items:center;gap:8px;height:36px;padding:0 12px;border-radius:999px;border:1px solid var(--mwb-line);background:var(--mwb-panel-2);color:var(--mwb-ink);font-size:12px;line-height:1;cursor:pointer;box-shadow:var(--mwb-shadow-fab);backdrop-filter:blur(10px);transition:transform 120ms ease,background 120ms ease,border-color 120ms ease,box-shadow 120ms ease}',
  '.mwb-root:not(.is-simple) .mwb-mode-fab{bottom:172px}',
  '.mwb-mode-fab:hover{background:var(--mwb-panel-3);border-color:var(--mwb-accent-weak);transform:translateY(-1px)}',
  '.mwb-mode-fab:active{transform:translateY(0);box-shadow:var(--mwb-shadow-fab-active)}',
  '.mwb-mode-fab:focus-visible{outline:2px solid var(--mwb-accent);outline-offset:2px}',
  '.mwb-mode-fab[aria-pressed="true"]{border-color:var(--mwb-accent);color:var(--mwb-ink)}',
  '.mwb-mode-fab:disabled{opacity:.55;cursor:not-allowed}',
  '.mwb-mode-fab-ico{font-size:12px;color:var(--mwb-accent)}',
  '.mwb-mode-fab-arrow{font-size:12px;color:var(--mwb-ink-2);opacity:.8}',
  '.mwb-mode-fab-txt{letter-spacing:.02em}',
  '.mwb-compare{display:flex;flex-direction:column;gap:8px;padding:8px;border:1px dashed var(--mwb-accent);border-radius:10px}',
  '.mwb-take-row{display:flex;flex-direction:column;gap:4px;padding:4px 0;border-top:1px solid var(--mwb-line)}',
  '.mwb-take-ops{display:flex;flex-wrap:wrap;gap:6px;margin-left:auto}',
  '.mwb-take-id{font-size:12px;font-family:ui-monospace,monospace;color:var(--mwb-accent)}',
  '.mwb-trace-card{display:flex;flex-direction:column;gap:8px;border:1px solid var(--mwb-line);border-radius:10px;padding:12px;background:var(--mwb-panel)}',
  '.mwb-trace-row{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px}',
  '.mwb-trace-stage{font-size:11px;color:var(--mwb-accent);text-transform:uppercase;letter-spacing:.04em;min-width:44px}',
  '.mwb-trace-time{font-size:11px;color:var(--mwb-ink-2);font-variant-numeric:tabular-nums}',
  '.mwb-note.is-ok{color:var(--mwb-ok)}',
  '.mwb-diag{display:flex;flex-direction:column;gap:4px;padding:8px;border:1px solid var(--mwb-line);border-radius:8px;background:var(--mwb-panel-2)}',
  '.mwb-note.is-warn{color:var(--mwb-accent)}',
  '.mwb-input{display:flex;flex-direction:column;gap:8px;border:1px solid var(--mwb-line);border-radius:10px;padding:12px;background:var(--mwb-panel)}',
  '.mwb-input .mwb-select{width:100%}',
  '.mwb-clip-lib{display:flex;flex-direction:column;gap:8px;border:1px solid var(--mwb-line);border-radius:10px;padding:12px;background:var(--mwb-panel)}',
  '.mwb-clip-row{display:flex;flex-direction:column;gap:8px;padding:8px 0;border-bottom:1px dashed var(--mwb-line)}',
  '.mwb-clip-row:last-child{border-bottom:0}',
  '.mwb-clip-row.is-picked .mwb-clip-name{color:var(--mwb-accent)}',
  '.mwb-clip-meta{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}',
  '.mwb-clip-name{font-size:12px;font-family:ui-monospace,monospace;word-break:break-all}',
  '.mwb-audio{color-scheme:dark}',
  '.mwb-audio.is-clip{height:32px;width:100%}',
  '.mwb-clip-lib .mwb-btn:focus-visible{outline:2px solid var(--mwb-accent);outline-offset:2px}',
  '.mwb-audio.is-clip:focus-visible{outline:2px solid var(--mwb-accent);outline-offset:2px}',
  '.mwb-meter{display:flex;align-items:center;gap:8px}',
  '.mwb-meter-segs{display:flex;align-items:flex-end;gap:2px;height:12px}',
  '.mwb-meter-seg{width:4px;height:100%;border-radius:1px;background:var(--mwb-line)}',
  '.mwb-meter-seg.is-on{background:var(--mwb-ok)}',
  '.mwb-meter-seg.is-on.is-hot{background:var(--mwb-danger)}',
  '.mwb-meter-time{font-size:12px;color:var(--mwb-ink-2);font-variant-numeric:tabular-nums}',
  '.mwb-artifact-pick{display:flex;align-items:center;gap:6px;width:100%;background:none;border:0;padding:2px 0;color:var(--mwb-ink);font-size:12px;text-align:left;cursor:pointer;border-radius:6px}',
  '.mwb-artifact-pick:hover{color:var(--mwb-accent)}',
  '.mwb-artifact-pick:focus-visible{outline:2px solid var(--mwb-accent);outline-offset:2px}',
  '.mwb-artifact-pick-dot{font-size:10px;color:var(--mwb-accent)}',
  '.mwb-artifact-row.is-selected{border-bottom-color:var(--mwb-accent)}',
  '.mwb-artifact-row.is-selected .mwb-artifact-name{color:var(--mwb-accent)}',
  '.mwb-pre{white-space:pre-wrap;font-size:11px;line-height:1.6;color:var(--mwb-ink-2);background:var(--mwb-panel);border:1px solid var(--mwb-line);border-radius:8px;padding:8px;margin:6px 0 0;max-height:180px;overflow:auto}',
  '.mwb-popover .mwb-toolbar{display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end}',
  '.mwb-transport-name{font-size:13px;font-weight:600;letter-spacing:.01em}',
  '.mwb-transport-sub{font-size:12px;color:var(--mwb-ink-2)}',
  '.mwb-readout{display:flex;flex-direction:column;gap:2px;min-width:56px}',
  '.mwb-readout-label{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--mwb-ink-2)}',
  '.mwb-readout-value{font-size:14px;font-weight:600;font-variant-numeric:tabular-nums;color:var(--mwb-ink)}',
  '.mwb-readout.is-clickable{appearance:none;background:none;border:1px solid transparent;border-radius:8px;padding:2px 6px;text-align:left;color:inherit;font:inherit;cursor:pointer}',
  '.mwb-readout.is-clickable:hover:not(:disabled){border-color:var(--mwb-line);background:var(--mwb-panel)}',
  '.mwb-readout.is-clickable:disabled{cursor:default;opacity:.6}',
  '.mwb-readout.is-clickable:focus-visible{outline:2px solid var(--mwb-accent);outline-offset:1px}',
  '.mwb-readout.is-editing{border-color:var(--mwb-accent);border-radius:8px;padding:2px 6px}',
  '.mwb-readout-input{width:72px;border:1px solid var(--mwb-accent);border-radius:6px;background:var(--mwb-panel);color:var(--mwb-ink);font:inherit;font-size:14px;font-weight:600;padding:1px 4px}',
  '.mwb-play{width:36px;height:36px;border-radius:50%;border:1px solid var(--mwb-line);background:var(--mwb-panel-2);color:var(--mwb-accent);font-size:14px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}',
  '.mwb-play:hover{border-color:var(--mwb-accent)}',
  '.mwb-play:focus-visible{outline:2px solid var(--mwb-accent);outline-offset:2px}',
  '.mwb-nav{grid-row:2;display:flex;flex-direction:column;gap:4px;padding:8px;border:1px solid var(--mwb-line);border-radius:var(--mwb-radius);background:var(--mwb-panel-2);align-self:start}',
  '.mwb-navitem{appearance:none;border:0;background:transparent;color:var(--mwb-ink-2);font:inherit;font-size:12px;text-align:left;padding:8px 12px;border-radius:8px;cursor:pointer;display:flex;align-items:center;gap:8px;min-height:36px;white-space:nowrap}',
  '.mwb-navitem:hover{background:var(--mwb-panel);color:var(--mwb-ink)}',
  '.mwb-navitem[aria-selected=\"true\"]{background:var(--mwb-panel);color:var(--mwb-ink);box-shadow:inset 2px 0 0 var(--mwb-accent)}',
  '.mwb-navitem:focus-visible{outline:2px solid var(--mwb-accent);outline-offset:-2px}',
  '.mwb-navdot{width:6px;height:6px;border-radius:50%;background:var(--mwb-ink-2);flex:0 0 auto}',
  '.mwb-navitem[aria-selected=\"true\"] .mwb-navdot{background:var(--mwb-accent)}',
  '.mwb-main{grid-row:2;min-width:0;min-height:0;display:flex;flex-direction:column;gap:12px;overflow:auto;padding-right:4px}',
  '.mwb-rail{grid-row:2;display:flex;flex-direction:column;gap:8px;padding:12px;border:1px solid var(--mwb-line);border-radius:var(--mwb-radius);background:var(--mwb-panel-2);align-self:start;max-height:calc(100vh - 96px);overflow-y:auto;overscroll-behavior:contain}',
  '.mwb-rail-title{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--mwb-ink-2)}',
  '.mwb-track{display:flex;flex-direction:column;gap:4px}',
  '.mwb-track-head{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-size:12px;color:var(--mwb-ink)}',
  '.mwb-track-patch{font-size:12px;color:var(--mwb-ink-2);font-variant-numeric:tabular-nums}',
  '.mwb-meter{height:4px;border-radius:2px;background:var(--mwb-panel);overflow:hidden}',
  '.mwb-meter-fill{height:100%;background:var(--mwb-accent);opacity:.75;border-radius:2px}',
  '.mwb-timeline{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:4px;padding:12px 12px;border:1px solid var(--mwb-line);border-radius:var(--mwb-radius);background:var(--mwb-panel-2)}',
  '.mwb-seg{flex:1 1 64px;min-width:48px;border-radius:6px;padding:8px 8px;background:var(--mwb-panel);border:1px solid var(--mwb-line);display:flex;flex-direction:column;gap:2px}',
  '.mwb-seg-label{font-size:12px;color:var(--mwb-ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  '.mwb-seg-bars{font-size:12px;color:var(--mwb-ink-2);font-variant-numeric:tabular-nums}',
  '.mwb-seg-energy{border-top:2px solid var(--mwb-accent)}',
  '.mwb-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:8px}',
  '.mwb-title{font-size:15px;font-weight:600;letter-spacing:.01em}',
  '.mwb-sub{font-size:12px;line-height:1.6;color:var(--mwb-ink-2)}',
  '.mwb-card{border:1px solid var(--mwb-line);border-radius:var(--mwb-radius);background:var(--mwb-panel-2);padding:12px;display:flex;flex-direction:column;gap:8px;min-width:0}',
  '.mwb-cardtitle{font-size:12px;font-weight:600;letter-spacing:.04em;text-transform:none;color:var(--mwb-ink)}',
  '.mwb-note{font-size:12px;line-height:1.6;color:var(--mwb-ink-2)}',
  '.mwb-note.is-error{color:#f2a3a3}',
  '.mwb-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px}',
  '.mwb-field{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--mwb-ink-2);min-width:0}',
  '.mwb-input,.mwb-textarea,.mwb-select{border:1px solid var(--mwb-line);border-radius:8px;background:var(--mwb-panel);color:var(--mwb-ink);font:inherit;font-size:12px;padding:8px 12px;min-width:0;width:100%;box-sizing:border-box}',
  '.mwb-input:focus-visible,.mwb-textarea:focus-visible,.mwb-select:focus-visible{outline:2px solid var(--mwb-accent);outline-offset:1px}',
  '.mwb-btn{border:1px solid var(--mwb-line);border-radius:8px;background:var(--mwb-panel);color:var(--mwb-ink);font:inherit;font-size:12px;padding:8px 12px;min-height:36px;cursor:pointer;white-space:nowrap}',
  '.mwb-btn:hover:not(:disabled){border-color:var(--mwb-accent)}',
  '.mwb-btn:active:not(:disabled){transform:translateY(1px)}',
  '.mwb-btn:disabled{opacity:.45;cursor:not-allowed}',
  '.mwb-btn:focus-visible{outline:2px solid var(--mwb-accent);outline-offset:1px}',
  '.mwb-btn.is-small{padding:4px 8px;font-size:12px;min-height:32px}',
  '.mwb-btn.is-primary{background:var(--mwb-accent);border-color:var(--mwb-accent);color:#1a1714;font-weight:600}',
  '.mwb-badge{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;border:1px solid var(--mwb-line);font-size:12px;color:var(--mwb-ink-2)}',
  '.mwb-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px}',
  '.mwb-kv{display:flex;justify-content:space-between;gap:12px;font-size:12px}',
  '.mwb-empty{padding:20px;text-align:center;font-size:12px;line-height:1.7;color:var(--mwb-ink-2)}',
  '.mwb-findings{display:flex;flex-direction:column;gap:4px;margin:0;padding:0;list-style:none}',
  '.mwb-finding{display:flex;gap:8px;align-items:flex-start;font-size:12px;line-height:1.5}',
  '.mwb-table{width:100%;border-collapse:collapse;font-size:12px}',
  '.mwb-table th,.mwb-table td{text-align:left;padding:6px 8px;border-bottom:1px solid var(--mwb-line)}',
  '.mwb-score{display:flex;align-items:baseline;gap:8px}',
  '.mwb-score-value{font-size:26px;font-weight:600;font-variant-numeric:tabular-nums;line-height:1.1}',
  '.mwb-svg{max-width:100%;height:auto;background:#fff;border-radius:8px;margin-top:10px;box-shadow:0 1px 4px rgba(0,0,0,.12)}',
  '.mwb-tabs{display:none}',
  '@media (max-width: 900px){.mwb-root{grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto minmax(0,1fr) auto}.mwb-nav{grid-row:2;flex-direction:row;flex-wrap:wrap}.mwb-rail{grid-row:2;flex-direction:row;flex-wrap:wrap}.mwb-main{grid-row:3}}',
  '@media (prefers-reduced-motion: reduce){.mwb-root *{transition:none!important;animation:none!important}}',].join('')

    const div = (cls, props, kids) => h('div', Object.assign({ className: cls }, props), kids)
  // Score preview: an <img> fed by an inline SVG data URI (the iframe cannot read local files).
  const scoreImage = (report) => {
    if (report === null || report === undefined || report.dataUri === undefined) return null
    return h('img', { className: 'mwb-svg', src: report.dataUri, alt: '乐谱预览' })
  }
    const span = (cls, props, kids) => h('span', Object.assign({ className: cls }, props), kids)

    function button(label, onClick, options) {
      const opts = options || {}
      const className = 'mwb-btn' + (opts.primary ? ' is-primary' : '') + (opts.small ? ' is-small' : '') + (opts.ghost ? ' is-ghost' : '')
      return h('button', { key: opts.key || label, type: 'button', className, onClick, disabled: opts.disabled === true, title: opts.title || undefined }, label)
    }

    function field(labelText, control, hintText) {
      return h('label', { className: 'mwb-field', key: labelText + ':' + String(hintText || '') }, [
        h('span', { key: 'l' }, labelText),
        h(React.Fragment, { key: 'c' }, control),
        hintText ? h('span', { key: 'h', className: 'mwb-note' }, hintText) : null,
      ])
    }

    function inputBox(value, onChange, placeholder, options) {
      const opts = options || {}
      return h('input', {
        key: opts.key,
        className: 'mwb-input',
        value: value === undefined || value === null ? '' : String(value),
        placeholder: placeholder || '',
        type: opts.type || 'text',
        inputMode: opts.inputMode || undefined,
        onChange: (event) => onChange(event.target.value),
      })
    }

    function areaBox(value, onChange, placeholder, rows, keyName) {
      return h('textarea', {
        key: keyName || 'area',
        className: 'mwb-textarea',
        value: value === undefined || value === null ? '' : String(value),
        placeholder: placeholder || '',
        rows: rows || 3,
        spellCheck: false,
        onChange: (event) => onChange(event.target.value),
      })
    }

    function selectBox(value, onChange, options) {
      return h('select', { className: 'mwb-select', value: value === undefined || value === null ? '' : String(value), onChange: (event) => onChange(event.target.value) },
        options.map((entry) => h('option', { key: entry.value, value: entry.value }, entry.label)))
    }

    function check(value, onChange, text, key) {
      return h('label', { className: 'mwb-check', key: key || text }, [
        h('input', { key: 'i', type: 'checkbox', checked: value === true, onChange: (event) => onChange(event.target.checked) }),
        h('span', { key: 't' }, text),
      ])
    }

    function budget(value, limit, labelText, key) {
      const used = Number(value) || 0
      const cap = typeof limit === 'number' ? limit : null
      const ratio = cap === null ? 0 : Math.min(1, used / Math.max(1, cap))
      const over = cap !== null && used > cap
      return h('div', { className: 'mwb-budget', key }, [
        h('div', { key: 'head', className: 'mwb-budget-meta' }, [
          h('span', { key: 'l' }, labelText),
          h('span', { key: 'v' }, String(used) + (cap === null ? ' 字符（该引擎未公布上限）' : ' / ' + String(cap))),
        ]),
        h('div', { key: 'track', className: 'mwb-budget-track' }, [
          h('div', { key: 'fill', className: 'mwb-budget-fill' + (over ? ' is-over' : ''), style: { width: (cap === null ? (used > 0 ? 12 : 0) : ratio * 100) + '%' } }),
        ]),
      ])
    }

    function severityBadge(severity) {
      const map = { block: ['is-block', '阻塞'], warning: ['is-warn', '警告'], info: ['', '提示'] }
      const entry = map[severity] || ['', String(severity || '')]
      return span('mwb-badge ' + entry[0], { key: severity + entry[1] }, entry[1])
    }

    function findingsList(items, key) {
      if (!Array.isArray(items) || items.length === 0) return null
      return h('ul', { className: 'mwb-findings', key }, items.map((entry, index) => h('li', { key: (entry.ruleId || 'f') + ':' + String(index), className: 'mwb-finding ' + (entry.severity === 'block' ? 'is-block' : entry.severity === 'warning' ? 'is-warning' : '') }, [
        severityBadge(entry.severity),
        h('span', { key: 't' }, [h('code', { key: 'c' }, String(entry.ruleId || '') + ' '), String(entry.message || (entry.where ? entry.where + '：期望 ' + entry.expected + '，实际 ' + entry.actual + '。' + (entry.fix || '') : ''))]),
      ])))
    }

    function EnergyCurve(props) {
      const curve = Array.isArray(props.curve) ? props.curve : []
      if (curve.length === 0) return null
      const width = 620
      const height = 92
      const pad = 4
      const inner = height - pad * 2
      const bars = curve.map((point, index) => {
        const x = pad + point.x * (width - pad * 2)
        const w = Math.max(2, point.width * (width - pad * 2) - 1.5)
        const barHeight = Math.max(2, (point.energy / 100) * inner)
        return h('rect', {
          key: String(index),
          x,
          y: height - pad - barHeight,
          width: w,
          height: barHeight,
          rx: 2,
          className: 'mwb-curve-bar' + (point.energy >= 85 ? ' is-peak' : ''),
        }, h('title', { key: 't' }, point.label + ' · 能量 ' + String(point.energy)))
      })
      return h('svg', { className: 'mwb-curve', viewBox: '0 0 ' + width + ' ' + height, preserveAspectRatio: 'none', role: 'img', 'aria-label': '各段能量曲线，共 ' + String(curve.length) + ' 段' }, bars)
    }

    function PianoRoll(props) {
      const sections = Array.isArray(props.sections) ? props.sections : []
      const blocks = []
      let cursor = 0
      const total = sections.reduce((sum, section) => sum + (Number(section.ticks) || 0), 0)
      const notes = []
      for (const section of sections) {
        blocks.push({ key: section.id, start: cursor, end: cursor + (Number(section.ticks) || 0) })
        for (const note of section.melody || []) notes.push(note)
        cursor += Number(section.ticks) || 0
      }
      if (notes.length === 0 || total === 0) {
        return h('div', { className: 'mwb-empty', key: 'roll' }, '这个结构还没有旋律：先写歌词，或在演唱段落保留歌词再生成作曲。')
      }
      const low = Math.min.apply(null, notes.map((note) => note.midi)) - 1
      const high = Math.max.apply(null, notes.map((note) => note.midi)) + 1
      const width = 620
      const height = 124
      const rows = Math.max(1, high - low + 1)
      const rowHeight = height / rows
      const rules = blocks.slice(1).map((block) => h('line', { key: 'r-' + block.key, className: 'mwb-roll-rule', x1: (block.start / total) * width, x2: (block.start / total) * width, y1: 0, y2: height }))
      const bars = notes.map((note, index) => h('rect', {
        key: 'n' + String(index),
        className: 'mwb-roll-note',
        x: (note.tick / total) * width,
        y: (high - note.midi) * rowHeight,
        width: Math.max(2, (note.dur / total) * width - 1),
        height: Math.max(2, rowHeight - 1),
        rx: 1.5,
      }, h('title', { key: 't' }, (note.syllable ? note.syllable + ' · ' : '') + 'MIDI ' + String(note.midi))))
      return h('svg', { key: 'roll', className: 'mwb-roll', viewBox: '0 0 ' + width + ' ' + height, preserveAspectRatio: 'none', role: 'img', 'aria-label': '旋律钢琴卷帘，共 ' + String(notes.length) + ' 个音' }, rules.concat(bars))
    }

    function api(op, payload) {
      return fetch('/music-hub/api', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(Object.assign({ op }, payload || {})),
      }).then((response) => response.json().catch(() => ({ ok: false, error: 'HTTP ' + String(response.status) })))
        .catch((error) => ({ ok: false, error: '请求失败：' + String(error && error.message ? error.message : error) }))
    }

    function loadCatalog() {
      return fetch('/music-hub/catalog', { headers: { accept: 'application/json' } })
        .then((response) => response.json())
        .catch(() => null)
    }

    function copyText(text, setState) {
      const value = String(text || '')
      if (value === '') return
      try {
        navigator.clipboard.writeText(value).then(
          () => setState('已复制'),
          () => setState('复制失败，请手动选择'),
        )
      } catch {
        setState('复制失败，请手动选择')
      }
      window.setTimeout(() => setState(''), 1600)
    }

// ---- 一键生成链路（可注入 api，便于单测） ----
async function runSongChain(options) {
  const input = options || {}
  if (typeof input.api !== 'function') return { ok: false, stage: '初始化', op: 'api', error: '缺少注入的 api', done: [] }
  const seed = Array.isArray(input.melodySeed) ? input.melodySeed.map(Number).filter((value) => Number.isFinite(value)) : []
  const seedDur = Array.isArray(input.melodySeedDur) ? input.melodySeedDur.map(Number) : []
  const composeExtra = Object.assign(
    { double: input.double !== false, harmony: input.harmony !== false },
    seed.length >= 2
      ? {
        melodySeed: seed,
        seedSections: input.seedSections === 'vocal' ? 'vocal' : undefined,
        melodySeedDur: seedDur.length === seed.length ? seedDur : undefined,
      }
      : {},
    input.variantSeed === undefined || input.variantSeed === null ? {} : { variantSeed: Number(input.variantSeed) },
  )
  const mixExtra = Object.assign({ topic: 'render', keepStems: true }, input.patches === undefined || input.patches === null ? {} : { patches: input.patches })
  const stages = [
    ['plan', { title: String(input.brief || '').slice(0, 40), brief: String(input.brief || ''), genre: input.genreId }, '① 生成蓝图'],
    ['compose', composeExtra, seed.length >= 2 ? '② 写和弦与旋律（哼唱种子）' : '② 写和弦与旋律'],
    ['mix', mixExtra, '③ 渲染小样（含分轨）'],
  ]
  const done = []
  let slug = input.slug
  for (const stage of stages) {
    const op = stage[0]
    const payload = stage[1]
    const label = stage[2]
    if (typeof input.onStage === 'function') input.onStage(label)
    const args = Object.assign({}, input.projectArg || {}, payload, slug === undefined || slug === '' ? {} : { slug })
    let result = null
    try {
      result = await input.api(op, args)
    } catch (error) {
      return { ok: false, stage: label, op, error: String(error && error.message ? error.message : error), done, slug }
    }
    if (result === null || result === undefined || result.ok === false) {
      return { ok: false, stage: label, op, error: (result && result.error) || (op + ' 失败'), done, slug }
    }
    done.push(label)
    const next = result.slug || (result.project && result.project.slug)
    if (typeof next === 'string' && next !== '') slug = next
  }
  return { ok: true, stage: '完成', slug, done }
}

// 走带读数就地编辑：把一次编辑翻译成 plan 参数（标题不变 → slug 不变 → 合并回同一工程）
// 工程调性 → intakeHumming 需要的音阶 id 与主音 pc（SCALES 里没有 'minor' 这个键）
function keyToScaleTonic(keyText) {
  const text = String(keyText || '').trim()
  const match = text.match(/^([A-Ga-g])([#b]?)/)
  if (match === null) return { scale: 'major', tonicPc: 0 }
  const bases = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
  let tonic = bases[match[1].toUpperCase()]
  if (match[2] === '#') tonic += 1
  if (match[2] === 'b') tonic -= 1
  const scale = /minor/i.test(text) ? 'natural-minor' : 'major'
  return { scale, tonicPc: ((tonic % 12) + 12) % 12 }
}

// 麦克风 RMS → 0..1 电平（×3.4 是为了让小音量也看得见，再夹到 1）
// 时间格式化不用 toLocaleString，避免不同环境输出不一致
// 每次点生成都换一个变体种子：这样"按几次就是几段不同的片段"，种子会写进 trace/take 便于复现
function freshVariantSeed(randomValue) {
  const value = Number(randomValue)
  const base = Number.isFinite(value) ? Math.floor(Math.abs(value) * 900000) % 900000 : Math.floor(Math.random() * 900000)
  return base + 1000
}

function stampOf(ms) {
  const value = Number(ms)
  if (Number.isFinite(value) !== true || value <= 0) return ''
  const date = new Date(value)
  const pad = (n) => (n < 10 ? '0' + String(n) : String(n))
  return String(date.getFullYear()) + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) + ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes())
}

function relativeOf(ms, nowMs) {
  const value = Number(ms)
  const now = Number(nowMs)
  if (Number.isFinite(value) !== true || value <= 0) return ''
  if (Number.isFinite(now) !== true) return ''
  const diff = Math.max(0, now - value)
  const minute = 60000
  if (diff < minute) return '刚刚'
  if (diff < 60 * minute) return String(Math.round(diff / minute)) + ' 分钟前'
  if (diff < 24 * 60 * minute) return String(Math.round(diff / (60 * minute))) + ' 小时前'
  return String(Math.round(diff / (24 * 60 * minute))) + ' 天前'
}

// 产物是不是在"我选的那段哼唱"之后生成的：这是可核对的，不是感觉
function provenanceOf(artifactMs, humMs) {
  const artefact = Number(artifactMs)
  const hum = Number(humMs)
  if (Number.isFinite(artefact) !== true || artefact <= 0) return { verdict: 'unknown', text: '产物没有时间戳，无法核对' }
  if (Number.isFinite(hum) !== true || hum <= 0) return { verdict: 'nohum', text: '没选中哼唱片段，只显示生成时间' }
  if (artefact >= hum) {
    const minutes = Math.round((artefact - hum) / 60000)
    return { verdict: 'after', text: '晚于哼唱 ' + String(minutes) + ' 分钟，是照这段哼唱生成的' }
  }
  const minutes = Math.round((hum - artefact) / 60000)
  return { verdict: 'before', text: '早于哼唱 ' + String(minutes) + ' 分钟，是旧文件，需要重新渲染' }
}

function meterLevel(rms) {
  const value = Number(rms)
  if (Number.isFinite(value) !== true || value <= 0) return 0
  return Math.min(1, value * 3.4)
}

function formatClock(seconds) {
  const total = Math.max(0, Math.round(Number(seconds) || 0))
  const minutes = Math.floor(total / 60)
  const rest = total % 60
  return minutes + ':' + (rest < 10 ? '0' + rest : String(rest))
}

// 步骤条：方向 → 蓝图 → 作曲 → 渲染（纯函数，方便单测）
function computeStepDone(current, artifacts) {
  const project = current !== null && current !== undefined && current.project ? current.project : null
  const plan = project && project.plan ? project.plan : null
  const spec = plan && plan.spec ? plan.spec : null
  const brief = spec && typeof spec.brief === 'string' ? spec.brief.trim() : ''
  const title = spec && typeof spec.title === 'string' ? spec.title.trim() : ''
  const files = artifacts !== null && artifacts !== undefined && Array.isArray(artifacts.files) ? artifacts.files : []
  const hasWav = files.some((file) => /\.wav$/i.test(String(file && file.name)))
  return {
    direction: plan !== null && (brief !== '' || title !== ''),
    plan: plan !== null && Array.isArray(plan.sections) && plan.sections.length > 0,
    compose: project !== null && project.composition !== undefined && project.composition !== null,
    render: hasWav === true,
  }
}

// 循环区间：起止小节换算成秒（用于试听循环与播放条）
function loopRangeSeconds(loop, bpm, meterId) {
  const from = Number(loop && loop.from)
  const to = Number(loop && loop.to)
  const tempo = Number(bpm) > 0 ? Number(bpm) : 100
  const parts = typeof meterId === 'string' && /^[0-9]+\/[0-9]+$/.test(meterId) ? meterId.split('/').map(Number) : [4, 4]
  const beatsPerBar = parts[0] > 0 ? parts[0] : 4
  const beatUnit = parts[1] > 0 ? parts[1] : 4
  if (!Number.isFinite(from) || !Number.isFinite(to)) return { ok: false, error: '循环起止必须是小节数' }
  if (from < 1) return { ok: false, error: '循环起点至少第 1 小节' }
  if (to <= from) return { ok: false, error: '循环终点必须大于起点' }
  const secondsPerBar = (60 / tempo) * beatsPerBar * (4 / beatUnit)
  return { ok: true, start: (from - 1) * secondsPerBar, end: to * secondsPerBar, secondsPerBar }
}

// 段落起点秒数（时间轴点击定位用）
function sectionStartSeconds(sections, index, bpm, meterId) {
  const list = Array.isArray(sections) ? sections : []
  const tempo = Number(bpm) > 0 ? Number(bpm) : 100
  const parts = typeof meterId === 'string' && /^[0-9]+\/[0-9]+$/.test(meterId) ? meterId.split('/').map(Number) : [4, 4]
  const beatsPerBar = parts[0] > 0 ? parts[0] : 4
  const beatUnit = parts[1] > 0 ? parts[1] : 4
  const secondsPerBar = (60 / tempo) * beatsPerBar * (4 / beatUnit)
  let bars = 0
  for (let cursor = 0; cursor < index && cursor < list.length; cursor += 1) {
    bars += Number(list[cursor] && list[cursor].bars) || 0
  }
  return { start: bars * secondsPerBar, secondsPerBar }
}

function buildPlanOverride(shellPlan, shellSpec, edit) {
  const plan = shellPlan !== null && typeof shellPlan === 'object' ? shellPlan : {}
  const spec = shellSpec !== null && typeof shellSpec === 'object' ? shellSpec : {}
  const label = edit && typeof edit.label === 'string' ? edit.label : ''
  const raw = edit && edit.value !== undefined && edit.value !== null ? String(edit.value).trim() : ''
  const payload = {
    title: String(spec.title || plan.title || 'Untitled'),
    artist: String(spec.artist || ''),
    genre: String(spec.genreId || 'pop'),
    language: String(spec.language || 'en'),
    meter: String((plan.meter && plan.meter.id) || spec.meter || '4/4'),
    bpm: plan.bpm === undefined || plan.bpm === null ? undefined : Number(plan.bpm),
    key: plan.key === undefined || plan.key === null ? '' : String(plan.key),
  }
  if (Array.isArray(plan.sections)) {
    payload.structure = plan.sections.map((section) => ({ kind: section.kind, bars: section.bars }))
  }
  if (raw === '') return { ok: false, error: label + ' 不能为空' }
  if (label === 'BPM') {
    if (/^[0-9]+$/.test(raw) === false) return { ok: false, error: 'BPM 必须是整数' }
    const bpm = Number(raw)
    if (bpm < 40 || bpm > 220) return { ok: false, error: 'BPM 需在 40–220 之间' }
    payload.bpm = bpm
  } else if (label === 'KEY') {
    const normalized = raw.replace(/\s+/g, ' ').replace(/^([a-g])/, (m) => m.toUpperCase())
    if (/^[A-G](#|b)? (major|minor)$/.test(normalized) === false) return { ok: false, error: '调式写成 “F# minor” 这种形式' }
    payload.key = normalized
  } else if (label === 'METER') {
    if (/^[0-9]+\/[0-9]+$/.test(raw) === false) return { ok: false, error: '拍号写成 “4/4” 这种形式' }
    payload.meter = raw
  } else {
    return { ok: false, error: '这一项不支持修改' }
  }
  return { ok: true, payload }
}

function projectDirOfCurrent(current, fallback) {
  if (current !== null && current !== undefined && typeof current.file === 'string' && current.file !== '') {
    const normalized = current.file.replace(/\\/g, '/')
    const cut = normalized.lastIndexOf('/')
    if (cut > 0) return normalized.slice(0, cut)
  }
  return typeof fallback === 'string' ? fallback : ''
}

// 产物/音频接口要的是"根目录"，它会自己再拼 .music-hub/<slug>；传工程目录会变成二级路径
function projectRootOf(current, fallback) {
  if (current !== null && current !== undefined && typeof current.projectDir === 'string' && current.projectDir !== '') return current.projectDir
  const own = projectDirOfCurrent(current, '')
  if (own !== '') {
    const normalized = own.replace(/\\/g, '/').replace(/\/+/, '/').replace(/\/{2,}/g, '/')
    const cut = normalized.lastIndexOf('/.music-hub/')
    if (cut > 0) return normalized.slice(0, cut)
  }
  return typeof fallback === 'string' ? fallback : ''
}

function buildArtifactsUrl(slug, dir) {
  const base = '/music-hub/artifacts?slug=' + encodeURIComponent(String(slug || ''))
  return typeof dir === 'string' && dir !== '' ? base + '&project=' + encodeURIComponent(dir) : base
}

function buildAudioUrl(slug, dir, file) {
  const base = '/music-hub/audio?slug=' + encodeURIComponent(String(slug || '')) + '&file=' + encodeURIComponent(String(file || 'mix.wav'))
  return typeof dir === 'string' && dir !== '' ? base + '&project=' + encodeURIComponent(dir) : base
}

class MwbBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error: error }
  }

  componentDidCatch(error) {
    try {
      fetch('/music-hub/log', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ kind: 'render-error', detail: String((error && error.message) || error) }),
      })
    } catch { /* 日志失败不影响展示 */ }
  }

  render() {
    if (this.state.error !== null) {
      const message = String((this.state.error && this.state.error.message) || this.state.error)
      const stack = String((this.state.error && this.state.error.stack) || '').slice(0, 900)
      return h('div', { className: 'mwb-crash', role: 'alert' }, [
        h('div', { key: 't', className: 'mwb-crash-title' }, '面板渲染出错：' + message),
        h('pre', { key: 's', className: 'mwb-crash-stack' }, stack),
      ])
    }
    return this.props.children
  }
}

    function Panel() {
      const [catalog, setCatalog] = useState(null)
      const [catalogError, setCatalogError] = useState('')
      const [projectDir, setProjectDir] = useState('')
      const [projects, setProjects] = useState([])
      const [current, setCurrent] = useState(null)
      const [tab, setTab] = useState('plan')
      const [busy, setBusy] = useState('')
      const [error, setError] = useState('')
      const [notice, setNotice] = useState('')
      const [artifacts, setArtifacts] = useState(null)
      const [autoOpenTried, setAutoOpenTried] = useState(false)
      const [chainNote, setChainNote] = useState('')
      const [simpleMode, setSimpleMode] = useState(() => {
        try {
          const remembered = window.localStorage.getItem('music-hub:simple')
          if (remembered === '0') return false
          if (remembered === '1') return true
        } catch { /* 存储不可用时用默认 */ }
        return true
      })
      const [simpleDraft, setSimpleDraft] = useState('')
      const [editingReadout, setEditingReadout] = useState('')
      const [readoutValue, setReadoutValue] = useState('')
      const [readoutGuard] = useState(() => ({ busy: false }))
      const [projectMenu, setProjectMenu] = useState(false)
      const [metronome, setMetronome] = useState(false)
      const [loopOn, setLoopOn] = useState(false)
      const [loopFrom, setLoopFrom] = useState('1')
      const [loopTo, setLoopTo] = useState('4')
      const [playing, setPlaying] = useState(false)
      const [playhead, setPlayhead] = useState(0)
      const [duration, setDuration] = useState(0)
      const audioRef = useRef(null)
      const [recording, setRecording] = useState(false)
      const recorderRef = useRef(null)
      const meterRef = useRef(null)
      const wantPlayRef = useRef(false)
      const [humResult, setHumResult] = useState(null)
      const [humAllSections, setHumAllSections] = useState(false)
      const [humPatch, setHumPatch] = useState(() => {
        try { return String(window.localStorage.getItem('music-hub:humPatch') || '') } catch { return '' }
      })
      const [aceSec, setAceSec] = useState(30)
      const [tweakDouble, setTweakDouble] = useState(true)
      const [tweakHarmony, setTweakHarmony] = useState(true)
      const [patchList, setPatchList] = useState([])
      const [patchChords, setPatchChords] = useState('')
      const [patchMelody, setPatchMelody] = useState('')
      const [patchBass, setPatchBass] = useState('')
      const [patchDrums, setPatchDrums] = useState('')
      const [level, setLevel] = useState(0)
      const [recSecs, setRecSecs] = useState(0)
      const [selectedFile, setSelectedFile] = useState('')
      const [clipBusy, setClipBusy] = useState('')
      const [diag, setDiag] = useState(null)
      const [inputs, setInputs] = useState([])
      const [inputDevice, setInputDevice] = useState('')
      const [rawInput, setRawInput] = useState(false)
      const [inputNote, setInputNote] = useState('')
      const [tweakVoicing, setTweakVoicing] = useState('')
      const [tweakHumanize, setTweakHumanize] = useState('')
      const [tweakSeed, setTweakSeed] = useState(true)
      const [compareA, setCompareA] = useState('')
      const [compareB, setCompareB] = useState('')
      const [compareSide, setCompareSide] = useState('A')
      const [takePlaying, setTakePlaying] = useState('')
      const takeAudioRef = useRef(null)
      const [comparePlaying, setComparePlaying] = useState(false)
      const compareRef = useRef(null)
      const compareTimeRef = useRef(0)
      const [clips, setClips] = useState([])

      const [title, setTitle] = useState('Neon Mile')
      const [artist, setArtist] = useState('')
      const [brief, setBrief] = useState('夜路驾车，霓虹与雨，克制的怀旧')
      const [genreId, setGenreId] = useState('synthwave')
      const [bpm, setBpm] = useState('')
      const [keyName, setKeyName] = useState('')
      const [durationSec, setDurationSec] = useState('')
      const [language, setLanguage] = useState('en')
      const [mood, setMood] = useState('')
      const [vocal, setVocal] = useState('')
      const [avoid, setAvoid] = useState('')

      const [engine, setEngine] = useState('suno-v5.5')
      const [cues, setCues] = useState(false)
      const [prompts, setPrompts] = useState(null)
      const [copyState, setCopyState] = useState('')

      const [lyrics, setLyrics] = useState('')
      const [qc, setQc] = useState(null)

      const [audioPath, setAudioPath] = useState('')
      const [audio, setAudio] = useState(null)

      const [deliveryTitle, setDeliveryTitle] = useState('')
      const [deliveryArtist, setDeliveryArtist] = useState('')
      const [isrc, setIsrc] = useState('')
      const [iswc, setIswc] = useState('')
      const [releaseDate, setReleaseDate] = useState('')
      const [explicit, setExplicit] = useState('false')
      const [aiInvolved, setAiInvolved] = useState(true)
      const [disclosureLabel, setDisclosureLabel] = useState('ai-generated')
      const [destinations, setDestinations] = useState(['spotify'])
      const [licenseAcknowledged, setLicenseAcknowledged] = useState(false)
      const [artWidth, setArtWidth] = useState('3000')
      const [artHeight, setArtHeight] = useState('3000')
      const [artFormat, setArtFormat] = useState('jpg')
      const [writers, setWriters] = useState([{ name: '', role: 'composer', share: '50' }, { name: '', role: 'lyricist', share: '50' }])
      const [gate, setGate] = useState(null)

      const [takes, setTakes] = useState([])
      const [takeSeed, setTakeSeed] = useState('')
      const [takeModel, setTakeModel] = useState('')
      const [takeAudio, setTakeAudio] = useState('')
      const [takeNote, setTakeNote] = useState('')
      const [exported, setExported] = useState(null)

      const [composition, setComposition] = useState(null)
      const [craftReport, setCraftReport] = useState(null)
      const [voicePath, setVoicePath] = useState('')
      const [voice, setVoice] = useState(null)
      const [rhymeWord, setRhymeWord] = useState('')
      const [rhyme, setRhyme] = useState(null)
      const [dialectId, setDialectId] = useState('')
      const [theory, setTheory] = useState(null)
      const [meterId, setMeterId] = useState('4/4')
      const [grooveId, setGrooveId] = useState('')
      const [humanizeId, setHumanizeId] = useState('mpc58')
      const [chorusUp, setChorusUp] = useState('0')
      const [density, setDensity] = useState('')
      const [mixBus, setMixBus] = useState(null)
      const [sessionInfo, setSessionInfo] = useState(null)
      const [renderInfo, setRenderInfo] = useState(null)
      const [structureDraft, setStructureDraft] = useState([])
      const [mixExtra, setMixExtra] = useState(null)
      const [searchOn, setSearchOn] = useState(true)
      const [arrangeOn, setArrangeOn] = useState(true)
      const [searchResult, setSearchResult] = useState(null)
      const [verdict, setVerdict] = useState(null)
      const [voicingSel, setVoicingSel] = useState('auto')
      const [tensionsOn, setTensionsOn] = useState(false)
      const [reharmOn, setReharmOn] = useState(false)
      const [feelReport, setFeelReport] = useState(null)
      const [notationReport, setNotationReport] = useState(null)
      const [intakeState, setIntakeState] = useState(null)
      const [scoreReport, setScoreReport] = useState(null)
      const [prosodyReport, setProsodyReport] = useState(null)
      const [pinyinText, setPinyinText] = useState('')

      const projectArg = projectDir.trim() === '' ? {} : { project: projectDir.trim() }

      const refreshList = useCallback(() => {
        api('list', projectArg).then((result) => {
          if (result.ok === true) setProjects(result.projects || [])
          else setError(result.error || '列不出项目')
        })
      }, [projectDir])

      useEffect(() => {
        loadCatalog().then((data) => {
          if (data !== null && data.ok === true) {
            setCatalog(data)
            setProjectDir((previous) => {
              if (previous.trim() !== '') return previous
              try {
                const remembered = window.localStorage.getItem('music-hub:project')
                if (typeof remembered === 'string' && remembered.trim() !== '') return remembered
              } catch { /* storage may be blocked */ }
              return (data.defaults && data.defaults.projectDir) || ''
            })
          } else setCatalogError('读取引擎目录失败；接口可能未注册。')
        })
      }, [])

      useEffect(() => { refreshList() }, [refreshList])

      useEffect(() => {
        if (autoOpenTried === true) return
        if (projectDir.trim() === '') return
        let remembered = ''
        try {
          remembered = window.localStorage.getItem('music-hub:last') || ''
        } catch { /* 存储被禁用时忽略 */ }
        setAutoOpenTried(true)
        if (remembered.trim() !== '') openProject(remembered.trim())
      }, [projectDir, autoOpenTried])

      useEffect(() => {
        try { window.localStorage.setItem('music-hub:simple', simpleMode === true ? '1' : '0') } catch { /* 忽略 */ }
      }, [simpleMode])

      useEffect(() => {
        function onKey(event) {
          if (event === null || event === undefined) return
          const tag = String((event.target && event.target.tagName) || '').toLowerCase()
          if (tag === 'input' || tag === 'textarea' || tag === 'select') return
          if (event.metaKey === true || event.ctrlKey === true || event.altKey === true) return
          if (String(event.key || '').toLowerCase() !== 'm') return
          event.preventDefault()
          setSimpleMode((value) => value !== true)
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
      }, [])

      useEffect(() => {
        return () => {
          const audio = takeAudioRef.current
          if (audio !== null && audio !== undefined) {
            try { audio.pause() } catch { /* 忽略 */ }
          }
        }
      }, [])

      useEffect(() => { loadClips() }, [])

      useEffect(() => {
        api('patches', { topic: 'list' }).then((result) => {
          if (result && result.ok === true && Array.isArray(result.patches)) setPatchList(result.patches)
        })
      }, [])

      useEffect(() => {
        try {
          const saved = window.localStorage.getItem('music-hub:input')
          if (typeof saved === 'string' && saved !== '') setInputDevice(saved)
        } catch { /* 忽略 */ }
        refreshInputs()
        const devices = typeof navigator !== 'undefined' && navigator !== null && navigator.mediaDevices ? navigator.mediaDevices : null
        if (devices === null || typeof devices.addEventListener !== 'function') return undefined
        const onChange = () => { refreshInputs() }
        devices.addEventListener('devicechange', onChange)
        return () => devices.removeEventListener('devicechange', onChange)
      }, [])

      // ACE-Step 真音色：模型生成的是"提示词 + 歌词"的一首歌，不是我们那条 MIDI 旋律
      function renderAce() {
        if (current === null) { setError('先有工程：点一次「生成一首歌」，再点 ACE-Step'); return }
        if (busy !== '') return
        const seconds = Number(aceSec) || 30
        const estimate = Math.max(60, Math.round(seconds * 15))
        setError('')
        setNotice('')
        run('mix', {
          slug: current.slug,
          topic: 'render',
          engine: 'ace-step',
          durationSec: seconds,
          steps: 8,
          variantSeed: freshVariantSeed(),
        }, 'ACE-Step 出成品（约 ' + String(estimate) + ' 秒，别关页面）').then((result) => {
          if (result.ok !== true) return
          setNotice('ACE-Step 出成品了：' + String(seconds) + ' 秒 · 推理 ' + String(result.ace && result.ace.seconds ? result.ace.seconds : '?') + ' 秒 · 已另存为 take')
          loadArtifacts()
          openProject(current.slug)
        })
      }

      async function runSimple() {
        const draft = simpleDraft.trim()
        if (draft !== '') setBrief(draft)
        await makeSongNow(draft)
      }

      function commitReadout(label) {
        if (readoutGuard.busy === true) return
        const check = buildPlanOverride(shellPlan, shellSpec, { label, value: readoutValue })
        setEditingReadout('')
        if (check.ok !== true) { setError(check.error); return }
        readoutGuard.busy = true
        setTimeout(() => { readoutGuard.busy = false }, 500)
        setError('')
        const confirm = () => {
          setNotice(label + ' 已改为 ' + String(readoutValue).trim())
          loadArtifacts()
        }
        run('plan', check.payload, '改 ' + label).then((result) => {
          if (result.ok !== true) return
          if (result.slug === undefined || result.slug === '') { confirm(); return }
          const reload = openProject(result.slug)
          if (reload !== undefined && reload !== null && typeof reload.then === 'function') reload.then(confirm)
          else confirm()
        })
      }

      function readoutCell(label, value) {
        if (editingReadout === label) {
          return div('mwb-readout is-editing', { key: 'r-' + label }, [
            span('mwb-readout-label', { key: 'l' }, label),
            h('input', {
              key: 'i',
              className: 'mwb-readout-input',
              value: readoutValue,
              autoFocus: true,
              spellCheck: false,
              'aria-label': label + ' 新值',
              onChange: (event) => setReadoutValue(event.target.value),
              onKeyDown: (event) => {
                if (event.key === 'Enter') commitReadout(label)
                if (event.key === 'Escape') setEditingReadout('')
              },
              onBlur: () => commitReadout(label),
            }),
          ])
        }
        return h('button', {
          key: 'r-' + label,
          type: 'button',
          className: 'mwb-readout is-clickable',
          disabled: current === null,
          title: current === null ? '先打开一个工程' : '点击修改 ' + label,
          'aria-label': label + ' ' + String(value) + '，点击修改',
          onClick: () => { setReadoutValue(value === '—' ? '' : String(value)); setEditingReadout(label) },
        }, [
          span('mwb-readout-label', { key: 'l' }, label),
          span('mwb-readout-value', { key: 'v' }, value),
        ])
      }

      function useAsReference() {
        if (artifacts === null || artifacts.exists !== true) return
        const list = Array.isArray(artifacts.files) ? artifacts.files : []
        const file = list.find((entry) => /\.wav$/i.test(String(entry.name)))
        if (file === undefined) return
        const dir = String(artifacts.dir || projectDirNow())
        const separator = dir.includes('\\') ? '\\' : '/'
        setAudioPath(dir + separator + String(file.name))
        setTab('master')
        setChainNote('已把 ' + String(file.name) + ' 设为母带参考，去「母带」分区点实测。')
      }

      useEffect(() => {
        const value = projectDir.trim()
        if (value === '') return
        try { window.localStorage.setItem('music-hub:project', value) } catch { /* storage may be blocked */ }
      }, [projectDir])

      useEffect(() => {
        const project = current && current.project ? current.project : null
        setLyrics(project && typeof project.lyrics === 'string' ? project.lyrics : '')
        setQc(project && project.qc ? project.qc : null)
        setAudio(project && project.audio ? project.audio : null)
        setGate(project && project.deliveryGate ? project.deliveryGate : null)
        setTakes(project && Array.isArray(project.takes) ? project.takes : [])
        setPrompts(null)
        setExported(null)
        setComposition(null)
        setCraftReport(null)
        setRhyme(null)
        setHumResult(null)
        setPlaying(false)
        setPlayhead(0)
        const savedVoice = project && project.voice ? project.voice : null
        setVoice(savedVoice === null ? null : {
          ok: true,
          name: savedVoice.name || '',
          file: savedVoice.file || '',
          pitch: savedVoice.pitch || {},
          timbre: savedVoice.timbre || {},
          profile: savedVoice.profile || {},
          frames: { voicedRatio: '—' },
          findings: [],
          note: '来自项目里保存的声纹（' + String(savedVoice.analyzedAt || '') + '）。',
        })
        if (project && project.plan) {
          const spec = project.plan.spec || {}
          setTitle(spec.title || '')
          setArtist(spec.artist || '')
          setGenreId(spec.genreId || 'pop')
          setBpm(String(spec.bpm || ''))
          setKeyName(spec.key || '')
          setMood(Array.isArray(spec.mood) ? spec.mood.join(', ') : '')
          setVocal(spec.vocal || '')
          setAvoid(Array.isArray(spec.avoid) ? spec.avoid.join(', ') : '')
          setLanguage(spec.language || 'en')
          setDialectId(spec.dialectId || '')
          setMeterId(shellSpec.meter || '4/4')
          setStructureDraft((project.plan.sections || []).map((section) => ({ kind: section.kind, label: section.label, bars: section.bars })))
          setMixExtra(null)
          setEngine(project.engine || 'suno-v5.5')
          const delivery = project.delivery || {}
          setDeliveryTitle(delivery.title || spec.title || '')
          setDeliveryArtist(delivery.artist || spec.artist || '')
          setIsrc(delivery.isrc || '')
          setIswc(delivery.iswc || '')
          setReleaseDate(delivery.releaseDate || '')
          setExplicit(delivery.explicit === true ? 'true' : delivery.explicit === false ? 'false' : '')
          setAiInvolved(delivery.aiInvolved === false ? false : true)
          setDisclosureLabel((delivery.disclosure && delivery.disclosure.label) || 'ai-generated')
          setDestinations(delivery.disclosure && Array.isArray(delivery.disclosure.destinations) ? delivery.disclosure.destinations : [])
          setLicenseAcknowledged(delivery.licenseAcknowledged === true)
          setArtWidth(String((delivery.artwork && delivery.artwork.widthPx) || 3000))
          setArtHeight(String((delivery.artwork && delivery.artwork.heightPx) || 3000))
          setArtFormat((delivery.artwork && delivery.artwork.format) || 'jpg')
          setWriters(Array.isArray(delivery.writers) && delivery.writers.length > 0
            ? delivery.writers.map((entry) => ({ name: entry.name || '', role: entry.role || 'composer', share: String(entry.share === undefined ? '' : entry.share) }))
            : [{ name: '', role: 'composer', share: '50' }, { name: '', role: 'lyricist', share: '50' }])
        }
      }, [current])

      function projectDirNow() { return projectRootOf(current, projectDir.trim()) }

      function loadArtifacts() {
        if (current === null || current === undefined) { setArtifacts(null); return }
        fetch(buildArtifactsUrl(current.slug, projectDirNow()))
          .then((response) => (response.ok ? response.json() : null))
          .then((payload) => { if (payload !== null && payload.ok === true) setArtifacts(payload) })
          .catch(() => { /* 产物读不到不影响主流程 */ })
      }

      async function makeSongNow(draftArg, seedArg) {
        if (busy !== '') return
        const source = typeof draftArg === 'string' && draftArg.trim() !== '' ? draftArg : brief
        const draft = source.trim() === '' ? '一首能让人安静下来的歌' : source.trim()
        const seed = Array.isArray(seedArg) ? seedArg.map(Number).filter((value) => Number.isFinite(value)) : []
        const humDur = humResult !== null && Array.isArray(humResult.melodyDur) ? humResult.melodyDur.map(Number) : undefined
        setError('')
        setNotice('')
        const chain = await runSongChain({
          api,
          projectArg,
          brief: draft,
          genreId,
          slug: current === null ? undefined : current.slug,
          melodySeed: seed,
          melodySeedDur: humDur,
          seedSections: humAllSections === true ? 'vocal' : undefined,
          double: tweakDouble,
          harmony: tweakHarmony,
          patches: humPatch === '' ? undefined : { melody: humPatch },
          variantSeed: freshVariantSeed(),
          onStage: (label) => setBusy(label),
        })
        setBusy('')
        if (chain.ok !== true) {
          setChainNote('')
          setError(chain.stage + '失败：' + String(chain.error) + (chain.done.length > 0 ? '（已完成：' + chain.done.join('、') + '）' : ''))
          return
        }
        setChainNote('三步都跑完了：' + chain.done.join(' → ') + '。右栏「产物」里能看到 mix.wav。')
        refreshList()
        if (chain.slug !== undefined && chain.slug !== '') {
          openProject(chain.slug)
          setTimeout(() => loadArtifacts(), 800)
        }
      }

      useEffect(() => {
        if (current === null || current === undefined) { setArtifacts(null); return undefined }
        const timer = setTimeout(() => loadArtifacts(), 250)
        return () => clearTimeout(timer)
      }, [current === null ? '' : current.slug])

      function run(op, payload, label) {
        setBusy(label || op)
        setError('')
        setNotice('')
        return api(op, Object.assign({}, projectArg, payload || {})).then((result) => {
          setBusy('')
          if (result.ok === false) setError(result.error || '操作失败')
          return result
        })
      }

      function openProject(slug) {
        if (slug === '') { setCurrent(null); return }
        // 换工程/重开项目时，正在试听的 take 必须停：它属于上一个工程
        stopTake()
        try { window.localStorage.setItem('music-hub:last', String(slug)) } catch { /* 忽略 */ }
        return run('get', { slug }, '载入项目').then((result) => {
          if (result.ok === true) {
            setCurrent({ slug: result.slug, project: result.project, file: result.file })
            setTakes(Array.isArray(result.project.takes) ? result.project.takes : [])
          }
        })
      }

      function makePlan() {
        run('plan', {
          title: title.trim() || 'Untitled',
          artist: artist.trim(),
          brief: brief.trim(),
          genre: genreId,
          dialect: dialectId === '' ? undefined : dialectId,
          meter: meterId,
          groove: grooveId === '' ? undefined : grooveId,
          humanize: humanizeId === '' ? false : humanizeId,
          finalChorusUp: Number(chorusUp) || 0,
          harmonicRhythm: density === '' ? undefined : Number(density),
          bpm: bpm.trim() === '' ? undefined : Number(bpm),
          key: keyName.trim(),
          durationSec: durationSec.trim() === '' ? undefined : Number(durationSec),
          language,
          mood,
          vocal,
          avoid,
        }, '生成蓝图').then((result) => {
          if (result.ok === true) {
            setCurrent({ slug: result.slug, project: { slug: result.slug, plan: result.plan, lyrics: '', takes: [] }, file: result.file })
            setLyrics('')
            setPrompts(null)
            setTheory(null)
            refreshList()
            setNotice('蓝图已生成并保存到 .music-hub/' + result.slug + '/')
          }
        })
      }

      function loadTheory() {
        if (current === null) { setError('先生成蓝图'); return }
        const spec = current.project.plan ? current.project.plan.spec || {} : {}
        run('theory', {
          topic: 'chords',
          key: spec.key || keyName || 'C major',
          dialect: dialectId === '' ? undefined : dialectId,
          seventh: true,
        }, '读取音阶').then((result) => {
          if (result.ok === true) setTheory(result)
        })
      }

      function makePrompts() {
        if (current === null) { setError('先生成蓝图'); return }
        run('prompt', { slug: current.slug, engine, cues, lyrics }, '生成提示词').then((result) => {
          if (result.ok === true) setPrompts(result.prompts)
        })
      }

      function runQc() {
        if (current === null) { setError('先生成蓝图'); return }
        run('qc', { slug: current.slug, lyrics }, '歌词体检').then((result) => {
          if (result.ok === true) {
            setQc(result.qc)
            setCurrent((previous) => previous === null ? previous : Object.assign({}, previous, { project: Object.assign({}, previous.project, { lyrics, qc: result.qc }) }))
          }
        })
      }

      function analyze() {
        if (audioPath.trim() === '') { setError('填一个音频路径'); return }
        run('audio', { slug: current === null ? undefined : current.slug, path: audioPath.trim() }, '实测母带').then((result) => {
          if (result.audio !== undefined && result.audio !== null) setAudio(result.audio)
        })
      }

      function checkGate() {
        if (current === null) { setError('先生成蓝图'); return }
        const delivery = {
          title: deliveryTitle.trim(),
          artist: deliveryArtist.trim(),
          isrc: isrc.trim(),
          iswc: iswc.trim(),
          releaseDate: releaseDate.trim(),
          explicit: explicit === 'true' ? true : explicit === 'false' ? false : null,
          aiInvolved,
          disclosure: { label: disclosureLabel, destinations },
          licenseAcknowledged,
          writers: writers.map((entry) => ({ name: entry.name.trim(), role: entry.role, share: entry.share === '' ? 0 : Number(entry.share) })),
          artwork: { widthPx: Number(artWidth) || 0, heightPx: Number(artHeight) || 0, format: artFormat },
          lyrics,
        }
        run('delivery', { slug: current.slug, delivery, engine }, '过交付闸门').then((result) => {
          if (result.ok === true) {
            setGate(result.gate)
            setCurrent((previous) => previous === null ? previous : Object.assign({}, previous, { project: Object.assign({}, previous.project, { delivery: result.delivery, deliveryGate: result.gate }) }))
          }
        })
      }

      function addTake() {
        if (current === null) { setError('先生成蓝图'); return }
        run('take', {
          slug: current.slug,
          takeAction: 'add',
          take: { engine, model: takeModel, seed: takeSeed, audioPath: takeAudio, note: takeNote },
        }, '记录 take').then((result) => {
          if (result.ok === true) {
            setTakes(result.takes || [])
            setTakeSeed('')
            setTakeNote('')
            setTakeAudio('')
          }
        })
      }

      function doExport() {
        if (current === null) { setError('先生成蓝图'); return }
        run('export', { slug: current.slug, engine, cues }, '导出包').then((result) => {
          if (result.ok === true) setExported(result)
        })
      }

      function makeComposition() {
        if (current === null) { setError('先生成蓝图'); return }
        run('compose', {
          slug: current.slug,
          lyrics,
          dialect: dialectId === '' ? undefined : dialectId,
          meter: meterId,
          groove: grooveId === '' ? undefined : grooveId,
          search: searchOn ? 8 : undefined,
          arrange: arrangeOn || undefined,
          voicing: voicingSel === 'auto' ? undefined : voicingSel,
          tensions: tensionsOn || undefined,
          reharm: reharmOn || undefined,
        }, '生成作曲').then((result) => {
          if (result.ok !== true) return
          setComposition(result.composition)
          setSearchResult(result.search || null)
          setVerdict(result.critique || null)
        })
      }

      function loadMix() {
        if (current === null) { setError('先生成蓝图'); return }
        run('mix', { topic: 'plan', slug: current.slug, meter: meterId }, '读取混音方案').then((result) => {
          if (result.ok === true) setMixBus(result)
        })
      }

      function writeStems() {
        if (current === null) { setError('先生成蓝图'); return }
        run('mix', { topic: 'stems', slug: current.slug }, '导出分轨').then((result) => {
          if (result.ok === true) setSessionInfo({ kind: 'stems', result })
        })
      }

      function writeRpp() {
        if (current === null) { setError('先生成蓝图'); return }
        run('mix', { topic: 'rpp', slug: current.slug }, '生成工程').then((result) => {
          if (result.ok === true) setSessionInfo({ kind: 'rpp', result })
        })
      }

      function renderAudio() {
        if (current === null) { setError('先生成蓝图'); return }
        run('mix', { topic: 'render', slug: current.slug }, '渲染 WAV').then((result) => {
          if (result.ok === true) setRenderInfo(result.render)
        })
      }

      function moveStructure(index, direction) {
        setStructureDraft((previous) => {
          const next = previous.slice()
          const target = index + direction
          if (target < 0 || target >= next.length) return previous
          const [moved] = next.splice(index, 1)
          next.splice(target, 0, moved)
          return next
        })
      }

      function resizeStructure(index, bars) {
        const value = Math.max(1, Math.round(Number(bars) || 1))
        setStructureDraft((previous) => previous.map((section, position) => (position === index ? Object.assign({}, section, { bars: value }) : section)))
      }

      function removeStructure(index) {
        setStructureDraft((previous) => (previous.length <= 1 ? previous : previous.filter((section, position) => position !== index)))
      }

      function applyStructure() {
        if (current === null) { setError('先生成蓝图'); return }
        run('structure', { slug: current.slug, sections: structureDraft.map((section) => ({ kind: section.kind, bars: section.bars })) }, '更新结构').then((result) => {
          if (result.ok !== true) return
          setNotice('结构已更新：' + result.totals.bars + ' 小节 · ' + result.totals.duration)
          return run('get', { slug: current.slug }, '刷新项目').then((fresh) => {
            if (fresh.ok === true) setCurrent({ slug: fresh.slug, project: fresh.project, file: fresh.file })
            setComposition(null)
          })
        })
      }

      function runMixExtra(topic) {
        if (current === null) { setError('先生成蓝图'); return }
        run('mix', { topic, slug: current.slug }, topic).then((result) => {
          if (result.ok === true) setMixExtra({ topic, result })
        })
      }

      function learnGroove() {
        if (audioPath.trim() === '') { setError('先填参考音频路径'); return }
        run('rhythm', { topic: 'learn', path: audioPath.trim(), slug: current === null ? undefined : current.slug }, '学律动').then((result) => {
          if (result.ok === true) setFeelReport(result.feel)
        })
      }

      function exportNotation() {
        if (current === null) { setError('先生成蓝图'); return }
        run('notation', { slug: current.slug }, '导出记谱').then((result) => {
          if (result.ok === true) setNotationReport(result.notation)
        })
      }

      function intakeCall(topic, extra) {
        const payload = Object.assign({ topic, id: intakeState === null ? undefined : intakeState.id }, extra || {})
        run('intake', payload, '会话').then((result) => {
          if (result.ok === true) setIntakeState(Object.assign({}, intakeState, result))
        })
      }

      function startIntake() {
        run('intake', { topic: 'start' }, '开始会话').then((result) => {
          if (result.ok === true) setIntakeState({ id: result.id, stage: 'intake', coldStart: result.coldStart })
        })
      }

      function answerIntake(questionId, choice) {
        intakeCall('answer', { question: questionId, choice })
      }

      function sampleIntake() {
        intakeCall('sample', { render: true })
      }

      function chooseIntake(side) {
        intakeCall('choose', { side })
      }

      function finalizeIntake() {
        intakeCall('finalize')
      }

      function renderScore() {
        if (current === null) { setError('先生成蓝图'); return }
        run('notation', { topic: 'svg', slug: current.slug, inline: true }, '生成乐谱').then((result) => {
          if (result.ok === true) setScoreReport(result)
        })
      }
      function checkProsody() {
        if (current === null) { setError('先生成蓝图'); return }
        const words = pinyinText.trim() === '' ? undefined : pinyinText.trim().split(/[\s,]+/).filter((word) => word !== '')
        run('prosody', { slug: current.slug, lyrics, pinyin: words }, '韵律体检').then((result) => {
          if (result.ok === true) setProsodyReport(result)
        })
      }

      function makeCraft() {
        if (current === null) { setError('先生成蓝图'); return }
        run('craft', { slug: current.slug, lyrics }, '作词建议').then((result) => {
          if (result.ok === true) setCraftReport(result.craft)
        })
      }

      function lookupRhyme() {
        if (rhymeWord.trim() === '') { setError('填一个词'); return }
        run('rhyme', { word: rhymeWord.trim() }, '查韵脚').then((result) => {
          if (result.ok === true) setRhyme(result)
        })
      }

      function runVoice() {
        if (voicePath.trim() === '') { setError('填一段参考人声路径'); return }
        run('voice', { path: voicePath.trim(), slug: current === null ? undefined : current.slug, seconds: 20 }, '分析声纹').then((result) => {
          if (result.voice !== undefined && result.voice !== null && result.voice.ok === true) setVoice(result.voice)
          else if (result.ok !== true && result.error !== undefined) setError(String(result.error))
        })
      }

      const engineOptions = (catalog && Array.isArray(catalog.engines) ? catalog.engines : []).map((entry) => ({ value: entry.id, label: entry.label + (entry.limitsSource === 'unverified' ? '（上限未公布）' : '') }))
      const genreOptions = (catalog && Array.isArray(catalog.genres) ? catalog.genres : []).map((entry) => ({ value: entry.id, label: entry.label + ' · ' + entry.bpm[0] + '–' + entry.bpm[1] }))
      const dialectOptions = (catalog && Array.isArray(catalog.dialects) ? catalog.dialects : []).map((entry) => ({ value: entry.id, label: entry.label + ' · ' + entry.scale + ' · ' + entry.bpm[0] + '–' + entry.bpm[1] }))
      const meterOptions = (catalog && Array.isArray(catalog.meters) ? catalog.meters : []).map((entry) => ({ value: entry.id, label: entry.id + ' · ' + entry.label }))
      const grooveOptions = (catalog && Array.isArray(catalog.grooves) ? catalog.grooves : []).map((entry) => ({ value: entry.id, label: entry.label }))
      const platformOptions = catalog && Array.isArray(catalog.platforms) ? catalog.platforms : []
      const plan = current && current.project && current.project.plan ? current.project.plan : null
      const spec = plan ? plan.spec || {} : {}
      const engineInfo = prompts ? prompts.engine : (catalog && Array.isArray(catalog.engines) ? catalog.engines.find((entry) => entry.id === engine) : null)

      const tabs = [
        { id: 'plan', label: '蓝图' },
        { id: 'compose', label: '作曲' },
        { id: 'lyrics', label: '歌词 / 作词' },
        { id: 'prompt', label: '提示词' },
        { id: 'voice', label: '声纹' },
        { id: 'master', label: '母带' },
        { id: 'deliver', label: '交付' },
        { id: 'intake', label: '会话' },
        { id: 'takes', label: '版本' },
      ]

      const tabsView = h('div', { className: 'mwb-tabs', key: 'tabs', role: 'tablist', 'aria-label': '音乐工作台分区' }, tabs.map((entry) => h('button', {
        key: entry.id,
        type: 'button',
        role: 'tab',
        id: 'mwb-tab-' + entry.id,
        'aria-selected': tab === entry.id ? 'true' : 'false',
        'aria-controls': 'mwb-panel-' + entry.id,
        className: 'mwb-tab',
        onClick: () => setTab(entry.id),
      }, entry.label)))

      const statusLine = busy !== '' ? span('mwb-badge', { key: 'busy' }, '处理中：' + busy) : null

      function projectSelect() {
        return h('select', {
          className: 'mwb-select',
          value: current === null ? '' : current.slug,
          'aria-label': '选择项目',
          onChange: (event) => openProject(event.target.value),
        }, [h('option', { key: '', value: '' }, projects.length === 0 ? '还没有项目' : '选择项目…')].concat(projects.map((entry) => h('option', { key: entry.slug, value: entry.slug }, entry.title + ' · ' + entry.genre + ' · ' + (entry.duration || '—') + 's'))))
      }

      const nextModeName = simpleMode === true ? '专业模式' : '简单模式'
      const modeFab = h(
        'button',
        {
          key: 'mode-fab',
          type: 'button',
          className: 'mwb-mode-fab',
          'aria-pressed': simpleMode !== true,
          'aria-label': '模式切换：当前' + (simpleMode === true ? '简单模式' : '专业模式') + '，点击切到' + nextModeName,
          title: '切到' + nextModeName + '（快捷键 M）',
          onClick: () => setSimpleMode(simpleMode !== true),
        },
        [
          h('span', { key: 'ico', className: 'mwb-mode-fab-ico', 'aria-hidden': 'true' }, simpleMode === true ? '◧' : '◫'),
          h('span', { key: 'txt', className: 'mwb-mode-fab-txt' }, simpleMode === true ? '简单模式' : '专业模式'),
          h('span', { key: 'arrow', className: 'mwb-mode-fab-arrow', 'aria-hidden': 'true' }, '⇄'),
        ],
      )

      const header = div('mwb-head', { key: 'head' }, [
        div('', { key: 'l' }, [
          div('mwb-title', { key: 't' }, 'AI 音乐制作工作台'),
          div('mwb-sub', { key: 's' }, '蓝图 → 提示词 → 歌词 → 母带 → 交付。全部离线可复现；不代替引擎出声。'),
        ]),
        div('mwb-row', { key: 'r' }, [
          current !== null ? span('mwb-badge', { key: 'slug' }, '`' + current.slug + '`') : span('mwb-status', { key: 'none' }, '未载入项目'),
          statusLine,
        ]),
      ])

      const toolbar = div('mwb-toolbar', { key: 'toolbar' }, [
        field('项目目录', inputBox(projectDir, setProjectDir, (catalog && catalog.defaults && catalog.defaults.projectDir) || '默认当前会话工作目录'), '留空则使用会话工作目录；项目写入 <目录>/.music-hub/'),
        field('项目', projectSelect()),
        div('mwb-row', { key: 'actions' }, [
          button('刷新列表', refreshList, { small: true, ghost: true }),
          button('新建蓝图', () => setTab('plan'), { small: true }),
        ]),
      ])

      const busyHint = span('mwb-note', { key: 'busyhint' }, busy === '' ? '三步全自动' : '正在：' + busy)
      const planPanel = div('mwb-panel', { key: 'plan', role: 'tabpanel', id: 'mwb-panel-plan', 'aria-labelledby': 'mwb-tab-plan' }, [
        div('mwb-card', { key: 'one-click' }, [
          div('mwb-cardtitle', { key: 't' }, '一键生成（蓝图 → 作曲 → 渲染）'),
          div('mwb-note', { key: 'n' }, '按当前 brief 一次跑完三步；哪一步失败会直接说明原因，已完成的步骤也会列出来。'),
          div('mwb-row', { key: 'r' }, [
            button(busy === '' ? '生成一首歌' : busy, makeSongNow, { primary: true, disabled: busy !== '' }),
            busyHint,
          ]),
          chainNote === '' ? null : div('mwb-note is-done', { key: 'done', role: 'status' }, chainNote),
          error === '' ? null : div('mwb-note is-error', { key: 'err', role: 'alert' }, error),
          notice === '' ? null : div('mwb-note', { key: 'ok', role: 'status' }, notice),
        ]),

        plan === null
          ? null
          : div('mwb-card', { key: 'structure-edit' }, [
            div('mwb-cardtitle', { key: 't' }, '结构编辑（改完立即重作曲）'),
            div('mwb-scroll', { key: 'scroll' }, h('table', { className: 'mwb-table' }, [
              h('thead', { key: 'h' }, h('tr', {}, ['#', '段落', '小节', '操作'].map((label) => h('th', { key: label }, label)))),
              h('tbody', { key: 'b' }, structureDraft.map((section, index) => h('tr', { key: 'sec' + String(index) }, [
                h('td', { key: 'i', className: 'is-num' }, String(index + 1)),
                h('td', { key: 'l' }, section.label || section.kind),
                h('td', { key: 'bars', className: 'is-num' }, inputBox(String(section.bars), (value) => resizeStructure(index, value), '4', { key: 'bars' + String(index), inputMode: 'numeric' })),
                h('td', { key: 'ops' }, div('mwb-row', {}, [
                  button('上移', () => moveStructure(index, -1), { small: true, ghost: true, disabled: index === 0 }),
                  button('下移', () => moveStructure(index, 1), { small: true, ghost: true, disabled: index === structureDraft.length - 1 }),
                  button('删除', () => removeStructure(index), { small: true, ghost: true, disabled: structureDraft.length <= 1 }),
                ])),
              ]))),
            ])),
            div('mwb-row', { key: 'r' }, [
              button('应用并重作曲', applyStructure, { primary: true, disabled: busy !== '' || current === null || structureDraft.length === 0 }),
              span('mwb-note', { key: 'n' }, '重算小节/秒数、重排和声与旋律；歌词与交付信息保留'),
            ]),
          ]),
        div('mwb-card', { key: 'form' }, [
          div('mwb-cardtitle', { key: 't' }, 'Brief → 制作蓝图'),
          div('mwb-grid', { key: 'grid1' }, [
            field('标题', inputBox(title, setTitle, 'Midnight Avenue')),
            field('艺人', inputBox(artist, setArtist, '可留空')),
            field('曲风', selectBox(genreId, setGenreId, genreOptions.length > 0 ? genreOptions : [{ value: 'pop', label: '流行 Pop' }])),
            field('音乐方言', selectBox(dialectId, setDialectId, [{ value: '', label: '不用方言' }].concat(dialectOptions))),
            field('语言', selectBox(language, setLanguage, [{ value: 'en', label: 'English' }, { value: 'zh', label: '中文' }, { value: 'ja', label: '日本語' }])),
          ]),
          field('创作 brief', areaBox(brief, setBrief, '画面、情绪、参考场景', 3, 'brief')),
          div('mwb-grid', { key: 'grid2' }, [
            field('BPM', inputBox(bpm, setBpm, '留空用曲风默认值', { inputMode: 'numeric' })),
            field('调式', inputBox(keyName, setKeyName, '留空用曲风默认调')),
            field('目标时长（秒）', inputBox(durationSec, setDurationSec, '例如 180', { inputMode: 'numeric' })),
            field('拍号', selectBox(meterId, setMeterId, meterOptions.length > 0 ? meterOptions : [{ value: '4/4', label: '4/4' }])),
            field('Groove', selectBox(grooveId, setGrooveId, [{ value: '', label: '跟随曲风/方言' }].concat(grooveOptions))),
          ]),
          div('mwb-grid2', { key: 'grid3' }, [
            field('情绪（逗号分隔）', inputBox(mood, setMood, 'nostalgic, neon')),
            field('人声描述', inputBox(vocal, setVocal, 'female alto, breathy')),
          ]),
          div('mwb-grid', { key: 'grid4' }, [
            field('人性化', selectBox(humanizeId, setHumanizeId, [
              { value: '', label: '关闭' },
              { value: 'tight', label: 'tight（紧）' },
              { value: 'mpc54', label: 'mpc54（轻 swing）' },
              { value: 'mpc58', label: 'mpc58（中 swing）' },
              { value: 'mpc62', label: 'mpc62（重 swing）' },
              { value: 'triplet', label: 'triplet（三连）' },
              { value: 'shuffle', label: 'shuffle' },
              { value: 'lazy', label: 'lazy（拖后）' },
              { value: 'pushed', label: 'pushed（抢拍）' },
            ])),
            field('末副歌升调（半音）', selectBox(chorusUp, setChorusUp, [
              { value: '0', label: '不升' }, { value: '1', label: '+1' }, { value: '2', label: '+2' }, { value: '3', label: '+3' },
            ])),
            field('和弦密度（每小节）', selectBox(density, setDensity, [
              { value: '', label: '自动' }, { value: '0.5', label: '0.5（两小节一个）' }, { value: '1', label: '1' }, { value: '2', label: '2' }, { value: '4', label: '4' },
            ])),
          ]),
          field('排除项（进入 negative prompt）', inputBox(avoid, setAvoid, 'choir, autotune')),
          div('mwb-row', { key: 'go' }, [
            button('生成蓝图', makePlan, { primary: true, disabled: busy !== '' }),
            span('mwb-note', { key: 'hint' }, engineInfo ? '' : '蓝图只依赖曲风预设与本机计算，不发网络请求'),
          ]),
        ]),
        plan === null
          ? div('mwb-empty', { key: 'empty' }, '还没有蓝图。填好上面的 brief 后点「生成蓝图」，会得到段落、能量曲线和编曲矩阵，并写入项目文件。')
          : h(React.Fragment, { key: 'result' }, [
            div('mwb-card', { key: 'summary' }, [
              div('mwb-cardtitle', { key: 't' }, '概览'),
              div('mwb-kv', { key: 'k1' }, [span('', { key: 'a' }, '曲风 / 速度 / 调式'), span('', { key: 'b' }, spec.genre + ' · ' + spec.bpm + ' BPM · ' + spec.key)]),
              div('mwb-kv', { key: 'k2' }, [span('', { key: 'a' }, '总长 / 小节 / 段落'), span('', { key: 'b' }, plan.totals.duration + ' · ' + plan.totals.bars + ' 小节 · ' + plan.totals.sections + ' 段（演唱 ' + plan.totals.vocalSections + '）')]),
              div('mwb-kv', { key: 'k3' }, [span('', { key: 'a' }, '文件'), span('', { key: 'b' }, (current && current.file) || '')]),
              h(EnergyCurve, { key: 'curve', curve: plan.curve }),
              (plan.notes || []).length > 0 ? div('mwb-note', { key: 'notes' }, plan.notes.join(' ｜ ')) : null,
            ]),
            div('mwb-card', { key: 'structure' }, [
              div('mwb-cardtitle', { key: 't' }, '结构'),
              div('mwb-scroll', { key: 'scroll' }, h('table', { className: 'mwb-table' }, [
                h('thead', { key: 'h' }, h('tr', {}, ['#', '段落', '小节', '起点', '时长', '能量', '音节/行', '有词'].map((label) => h('th', { key: label }, label)))),
                h('tbody', { key: 'b' }, plan.sections.map((section, index) => h('tr', { key: section.id }, [
                  h('td', { key: 'i', className: 'is-num' }, String(index + 1)),
                  h('td', { key: 'l' }, section.label),
                  h('td', { key: 'bars', className: 'is-num' }, String(section.bars)),
                  h('td', { key: 'start', className: 'is-num' }, section.startSec + 's'),
                  h('td', { key: 'dur', className: 'is-num' }, section.seconds + 's'),
                  h('td', { key: 'energy', className: 'is-num' }, String(section.energy)),
                  h('td', { key: 'syl', className: 'is-num' }, section.instrumental ? '器乐' : section.syllableTarget.join('–')),
                  h('td', { key: 'lines', className: 'is-num' }, section.instrumental ? '—' : String(section.lines)),
                ]))),
              ])),
            ]),
            div('mwb-card', { key: 'arrange' }, [
              div('mwb-cardtitle', { key: 't' }, '编曲矩阵（● 全奏 · ◐ 半奏 · · 缺席）'),
              div('mwb-scroll', { key: 'scroll' }, h('table', { className: 'mwb-table' }, [
                h('thead', { key: 'h' }, h('tr', {}, ['段落'].concat(plan.arrangement.layers.map((layer) => layer.label)).map((label) => h('th', { key: label }, label)))),
                h('tbody', { key: 'b' }, plan.arrangement.sections.map((entry) => h('tr', { key: entry.id }, [h('td', { key: 'l' }, entry.label)].concat(plan.arrangement.layers.map((layer) => {
                  const value = entry.cells[layer.id]
                  return h('td', { key: layer.id, className: 'is-num' }, value === 'on' ? '●' : value === 'lite' ? '◐' : '·')
                }))))),
              ])),
            ]),
          ]),
      ])

      const composePanel = div('mwb-panel', { key: 'compose', role: 'tabpanel', id: 'mwb-panel-compose', 'aria-labelledby': 'mwb-tab-compose' }, [
        div('mwb-card', { key: 'go' }, [
          div('mwb-cardtitle', { key: 't' }, '和弦 · 旋律 · 贝斯 · 鼓'),
          div('mwb-note', { key: 'h' }, '按蓝图的调式与曲风选功能进行，声部连接取最省力的转位；旋律按歌词音节逐字落位。有项目声纹时按实测音域出旋律。'),
          div('mwb-row', { key: 'r' }, [
            button('生成作曲', makeComposition, { primary: true, disabled: busy !== '' || current === null }),
            check(searchOn, setSearchOn, '搜索 8 个候选', 'search'),
            check(arrangeOn, setArrangeOn, '编曲起伏（fill）', 'arrange'),
            check(tensionsOn, setTensionsOn, '张力音', 'tensions'),
            check(reharmOn, setReharmOn, '桥段重配', 'reharm'),
            field('排列', selectBox(voicingSel, setVoicingSel, [
              { value: 'auto', label: '自动（最省力）' },
              { value: 'close', label: 'close' },
              { value: 'drop2', label: 'drop-2' },
              { value: 'open', label: 'open' },
              { value: 'quartal', label: 'quartal' },
            ])),
            current === null ? span('mwb-note', { key: 'n' }, '先建立蓝图') : span('mwb-note', { key: 'f' }, '写出 composition.mid（5 轨）+ chords.md'),
          ]),
          verdict === null ? null : div('mwb-note', { key: 'verdict' }, '评分 ' + String(verdict.score) + ' / 100（' + String(verdict.grade) + '）'
            + ' · 和声 ' + String(verdict.axes.harmony.score) + ' · 声部 ' + String(verdict.axes.voiceLeading.score)
            + ' · 旋律 ' + String(verdict.axes.melody.score) + ' · 律动 ' + String(verdict.axes.groove.score)
            + ' · 编曲 ' + String(verdict.axes.arrangement.score)),
        ]),
        searchResult === null ? null : div('mwb-card', { key: 'search' }, [
          div('mwb-cardtitle', { key: 't' }, '候选对比（' + String(searchResult.candidates) + ' 个 · ' + String(searchResult.elapsedMs) + ' ms）'),
          div('mwb-scroll', { key: 'scroll' }, h('table', { className: 'mwb-table' }, [
            h('thead', { key: 'h' }, h('tr', {}, ['#', 'feel', '总分', '和声', '声部', '旋律', '律动', '编曲'].map((label) => h('th', { key: label }, label)))),
            h('tbody', { key: 'b' }, (searchResult.scorecard || []).map((entry) => h('tr', { key: 'c' + String(entry.index) }, [
              h('td', { key: 'i', className: 'is-num' }, String(entry.index)),
              h('td', { key: 't' }, entry.humanize || '—'),
              h('td', { key: 's', className: 'is-num' }, String(entry.score)),
              h('td', { key: 'a1', className: 'is-num' }, String(entry.axes.harmony)),
              h('td', { key: 'a2', className: 'is-num' }, String(entry.axes.voiceLeading)),
              h('td', { key: 'a3', className: 'is-num' }, String(entry.axes.melody)),
              h('td', { key: 'a4', className: 'is-num' }, String(entry.axes.groove)),
              h('td', { key: 'a5', className: 'is-num' }, String(entry.axes.arrangement)),
            ]))),
          ])),
          div('mwb-note', { key: 'n' }, '分差 ' + String(searchResult.spread) + '：' + (searchResult.spread < 4 ? '候选差别不大，换 brief 比换 seed 更有效。' : '候选差别明显，值得挑一版留着。')),
        ]),
        composition === null
          ? div('mwb-empty', { key: 'empty' }, '还没有作曲结果。点「生成作曲」会得到每段的和弦进行、终止式、钢琴卷帘，以及可直接拖进 DAW 的多轨 MIDI。')
          : h(React.Fragment, { key: 'out' }, [
            div('mwb-card', { key: 'sum' }, [
              div('mwb-cardtitle', { key: 't' }, '概览'),
              div('mwb-grid', { key: 'g' }, [
                div('mwb-kv', { key: 'k1' }, [span('', { key: 'a' }, '调式'), span('', { key: 'b' }, composition.key.label)]),
                div('mwb-kv', { key: 'k2' }, [span('', { key: 'a' }, '速度 / 曲风'), span('', { key: 'b' }, String(composition.bpm) + ' BPM · ' + String(composition.feel))]),
                div('mwb-kv', { key: 'k3' }, [span('', { key: 'a' }, '和弦数'), span('', { key: 'b' }, String(composition.totals.chords))]),
                div('mwb-kv', { key: 'k4' }, [span('', { key: 'a' }, '旋律音 / 音域'), span('', { key: 'b' }, String(composition.totals.melodyNotes) + ' · ' + String(composition.totals.rangeLabel))]),
                div('mwb-kv', { key: 'k0' }, [span('', { key: 'a' }, '拍号 / groove'), span('', { key: 'b' }, String(composition.meter ? composition.meter.id : '4/4') + ' · ' + String(composition.groove ? composition.groove.feel : '—'))]),
                div('mwb-kv', { key: 'k5' }, [span('', { key: 'a' }, '方言 / 音阶'), span('', { key: 'b' }, composition.dialect === null || composition.dialect === undefined ? '—' : composition.dialect.label + ' · ' + String(composition.scaleLabel || ''))]),
              ]),
              h(PianoRoll, { key: 'roll', sections: composition.sections }),
            ]),
            div('mwb-card', { key: 'chords' }, [
              div('mwb-cardtitle', { key: 't' }, '和弦进行'),
              div('mwb-scroll', { key: 'scroll' }, h('table', { className: 'mwb-table' }, [
                h('thead', { key: 'h' }, h('tr', {}, ['段落', '小节', '和弦', '终止', '旋律音'].map((label) => h('th', { key: label }, label)))),
                h('tbody', { key: 'b' }, composition.sections.map((section) => h('tr', { key: section.id }, [
                  h('td', { key: 'l' }, section.label),
                  h('td', { key: 'bars', className: 'is-num' }, String(section.bars)),
                  h('td', { key: 'c' }, section.chords.map((chord) => chord.name).join(' – ') + '  (' + section.chords.map((chord) => chord.roman).join('-') + ')'),
                  h('td', { key: 'cad' }, section.cadence.label),
                  h('td', { key: 'm', className: 'is-num' }, String(section.melody.length)),
                ]))),
              ])),
            ]),
            div('mwb-card', { key: 'theory' }, [
              div('mwb-cardtitle', { key: 't' }, '音阶与和弦'),
              div('mwb-row', { key: 'r' }, [
                button('查看音阶 / 和弦', loadTheory, { small: true, disabled: busy !== '' || current === null }),
                span('mwb-note', { key: 'h' }, '按当前调式与方言拼写音阶，并列出七和弦级数'),
              ]),
              theory === null
                ? null
                : h(React.Fragment, { key: 'rep' }, [
                  div('mwb-note', { key: 'scale' }, String(theory.key) + ' · ' + String(theory.scale) + '：' + (theory.notes || []).map((note) => note.name).join(' – ')),
                  div('mwb-scroll', { key: 'scroll' }, h('table', { className: 'mwb-table' }, [
                    h('thead', { key: 'h' }, h('tr', {}, ['级数', '和弦', '罗马数字'].map((label) => h('th', { key: label }, label)))),
                    h('tbody', { key: 'b' }, (theory.chords || []).map((chord) => h('tr', { key: chord.degreeLabel }, [
                      h('td', { key: 'd', className: 'is-num' }, String(chord.degreeLabel)),
                      h('td', { key: 's' }, chord.symbol),
                      h('td', { key: 'r' }, chord.roman),
                    ]))),
                  ])),
                  theory.dialect === null || theory.dialect === undefined ? null : div('mwb-note', { key: 'dialect' }, '方言和弦池：' + theory.dialect.chords.join(' / ')),
                ]),
            ]),
            composition.warnings.length > 0
              ? div('mwb-card', { key: 'warn' }, [div('mwb-cardtitle', { key: 't' }, '作曲校验'), findingsList(composition.warnings.map((entry) => Object.assign({}, entry, { where: '', expected: '', actual: '' })), 'cw')])
              : null,
          ]),
      ])

      const promptPanel = div('mwb-panel', { key: 'prompt', role: 'tabpanel', id: 'mwb-panel-prompt', 'aria-labelledby': 'mwb-tab-prompt' }, [
        div('mwb-card', { key: 'controls' }, [
          div('mwb-cardtitle', { key: 't' }, '引擎方言与字符预算'),
          div('mwb-grid', { key: 'grid' }, [
            field('引擎', selectBox(engine, setEngine, engineOptions.length > 0 ? engineOptions : [{ value: 'suno-v5.5', label: 'Suno v5.5' }])),
            field('段落小节数标签', div('mwb-row', { key: 'r' }, [check(cues, setCues, '在歌词框加入制作提示'), engineInfo !== null && engineInfo !== undefined && engineInfo.barTags ? span('mwb-chip', { key: 'c' }, '支持 [VERSE 1 8]') : span('mwb-chip', { key: 'c' }, '无小节数标签')])),
          ]),
          div('mwb-row', { key: 'go' }, [
            button('生成提示词', makePrompts, { primary: true, disabled: busy !== '' || current === null }),
            current === null ? span('mwb-note', { key: 'h' }, '先在上一个 Tab 生成蓝图') : span('mwb-note', { key: 'h' }, '歌词来自「歌词体检」Tab 里的内容'),
          ]),
          engineInfo !== null && engineInfo !== undefined ? div('mwb-note', { key: 'lic' }, '授权备注：' + String(engineInfo.licensing || '—')) : null,
        ]),
        prompts === null
          ? div('mwb-empty', { key: 'empty' }, '选择引擎后生成提示词。风格框会自动合并同义描述并按字符上限截断；歌词框按该引擎的段落标签方言书写。')
          : h(React.Fragment, { key: 'out' }, [
            div('mwb-grid2', { key: 'boxes' }, [
              div('mwb-card', { key: 'style' }, [
                div('mwb-cardtitle', { key: 't' }, 'Style'),
                budget(prompts.style.used, prompts.style.limit, '风格框', 'b1'),
                h('textarea', { key: 'ta', className: 'mwb-textarea mwb-mono', readOnly: true, value: prompts.style.text }),
                div('mwb-row', { key: 'r' }, [
                  button('复制 style', () => copyText(prompts.style.text, setCopyState), { small: true }),
                  button('用精简版', () => { setPrompts(Object.assign({}, prompts, { style: Object.assign({}, prompts.style, { text: prompts.styleConservative.text, used: prompts.styleConservative.used }) })) }, { small: true, ghost: true }),
                  copyState !== '' ? span('mwb-status', { key: 'c' }, copyState) : null,
                ]),
                prompts.negative.text !== '' ? div('mwb-note', { key: 'neg' }, '排除项：' + prompts.negative.text) : null,
                div('mwb-chiplist', { key: 'chips' }, prompts.style.descriptors.map((entry, index) => span('mwb-chip', { key: String(index) }, entry.group + '：' + entry.text))),
              ]),
              div('mwb-card', { key: 'lyrics' }, [
                div('mwb-cardtitle', { key: 't' }, 'Lyrics'),
                budget(prompts.lyrics.used, prompts.lyrics.limit, '歌词框', 'b2'),
                h('textarea', { key: 'ta', className: 'mwb-textarea mwb-mono', readOnly: true, value: prompts.lyrics.text }),
                div('mwb-row', { key: 'r' }, [button('复制 lyrics', () => copyText(prompts.lyrics.text, setCopyState), { small: true })]),
              ]),
            ]),
            prompts.warnings.length > 0 ? div('mwb-card', { key: 'warn' }, [div('mwb-cardtitle', { key: 't' }, '校验'), findingsList(prompts.warnings.map((entry) => Object.assign({}, entry, { where: '', expected: '', actual: '' })), 'pw')]) : null,
          ]),
      ])

      const lyricPanel = div('mwb-panel', { key: 'lyrics', role: 'tabpanel', id: 'mwb-panel-lyrics', 'aria-labelledby': 'mwb-tab-lyrics' }, [
        div('mwb-card', { key: 'editor' }, [
          div('mwb-cardtitle', { key: 't' }, '歌词（用 [Verse 1] / [Chorus] 分段）'),
          h('textarea', {
            key: 'editor',
            className: 'mwb-textarea mwb-mono',
            value: lyrics,
            rows: 14,
            spellCheck: false,
            placeholder: '[Verse 1]\n…\n\n[Chorus]\n…',
            onChange: (event) => setLyrics(event.target.value),
          }),
          div('mwb-row', { key: 'r' }, [
            button('保存并体检', runQc, { primary: true, disabled: busy !== '' || current === null }),
            span('mwb-status', { key: 's' }, String(lyrics.length) + ' 字符'),
            current === null ? span('mwb-note', { key: 'h' }, '先建立蓝图') : null,
          ]),
        ]),
        div('mwb-card', { key: 'prosody' }, [
          div('mwb-cardtitle', { key: 't' }, '韵律体检（重音 ↔ 旋律）'),
          div('mwb-note', { key: 'h' }, '看重读音节是否落在强拍、是否更长或更高、高音是否用了闭口元音。中文押韵需要拼音（按十三辙归并），汉字本身不构成韵脚。'),
          div('mwb-grid', { key: 'g' }, [
            field('中文拼音（逗号分隔，可选）', inputBox(pinyinText, setPinyinText, 'an, jian, tian, yang')),
          ]),
          div('mwb-row', { key: 'r' }, [
            button('韵律体检', checkProsody, { small: true, disabled: busy !== '' || current === null }),
            prosodyReport === null ? null : span('mwb-note', { key: 'o' }, '得分 ' + String(prosodyReport.score) + ' / 100 · 覆盖 ' + String(Math.round((prosodyReport.coverage || 0) * 100)) + '%'
              + (prosodyReport.chinese === undefined ? '' : ' · 韵辙 ' + (prosodyReport.chinese.groups || []).map((group) => group.category).join('/'))),
          ]),
          prosodyReport === null ? null : h(React.Fragment, { key: 'findings' }, (prosodyReport.findings || []).map((entry, index) => div('mwb-note', { key: 'f' + String(index) }, entry.ruleId + '：' + entry.actual + ' → ' + entry.fix))),
        ]),
        div('mwb-card', { key: 'rhyme' }, [
          div('mwb-cardtitle', { key: 't' }, '押韵助手'),
          div('mwb-row', { key: 'r' }, [
            inputBox(rhymeWord, setRhymeWord, 'night / rain / you', { key: 'word' }),
            button('查韵脚', lookupRhyme, { small: true, disabled: busy !== '' }),
          ]),
          rhyme === null
            ? div('mwb-note', { key: 'h' }, '输入一个词，得到完美韵与近韵。引擎按拼写归类韵脚，属于近似韵，不是音标级。')
            : h(React.Fragment, { key: 'out' }, [
              div('mwb-kv', { key: 'k' }, [span('', { key: 'a' }, '韵脚键'), span('', { key: 'b' }, String(rhyme.key || '—'))]),
              rhyme.perfect.length > 0 ? div('mwb-note', { key: 'p' }, '完美韵：' + rhyme.perfect.join(' · ')) : null,
              rhyme.near.length > 0 ? div('mwb-note', { key: 'n' }, '近韵：' + rhyme.near.join(' · ')) : null,
            ]),
        ]),
        div('mwb-card', { key: 'craft' }, [
          div('mwb-cardtitle', { key: 't' }, '作词建议'),
          div('mwb-row', { key: 'r' }, [
            button('生成作词建议', makeCraft, { primary: true, disabled: busy !== '' || current === null }),
            span('mwb-note', { key: 'h' }, '钩子草稿 · 压行重写 · 韵式建议 · 弱结尾'),
          ]),
          craftReport === null ? null : h(React.Fragment, { key: 'rep' }, [
            craftReport.hooks.length > 0 ? div('mwb-scroll', { key: 'hooks' }, h('table', { className: 'mwb-table' }, [
              h('thead', { key: 'h' }, h('tr', {}, ['钩子', '草稿', '理由'].map((label) => h('th', { key: label }, label)))),
              h('tbody', { key: 'b' }, craftReport.hooks.map((hook) => h('tr', { key: hook.label }, [
                h('td', { key: 'l' }, hook.label),
                h('td', { key: 'd' }, hook.lines.join(' / ')),
                h('td', { key: 'r' }, hook.rationale),
              ]))),
            ])) : null,
            craftReport.rewrites.length > 0 ? div('mwb-note', { key: 'rw' }, '压行：' + craftReport.rewrites.map((entry) => '「' + entry.from + '」→「' + entry.to + '」(' + String(entry.toSyllables) + ' 音节' + (entry.ok ? '' : '，仍超') + ')').join('；')) : null,
            craftReport.advice.length > 0 ? div('mwb-note', { key: 'adv' }, craftReport.advice.join(' ')) : null,
            div('mwb-chiplist', { key: 'scheme' }, craftReport.sections.map((section) => span('mwb-chip', { key: section.tag }, section.tag + ' ' + (section.scheme || '—')))),
          ]),
        ]),
        qc === null
          ? div('mwb-empty', { key: 'empty' }, '把歌词粘进来跑一次体检：逐行音节、段落音节区间、韵式、模型偏置词、可唱性，给出 0–100 分与逐条修法。')
          : h(React.Fragment, { key: 'rep' }, [
            div('mwb-card', { key: 'score' }, [
              div('mwb-score', { key: 's' }, [
                span('mwb-score-value', { key: 'v' }, String(qc.score)),
                span('mwb-badge ' + (qc.verdict === 'ready' ? 'is-ok' : qc.verdict === 'revise' ? 'is-warn' : 'is-block'), { key: 'b' }, qc.verdict === 'ready' ? '可生成' : qc.verdict === 'revise' ? '建议修改' : '需要重写'),
                span('mwb-note', { key: 'm' }, qc.stats.lines + ' 行 · ' + qc.stats.words + '/' + qc.stats.wordLimit + ' 词 · 平均 ' + qc.stats.averageSyllables + ' 音节/行'),
              ]),
            ]),
            div('mwb-card', { key: 'sections' }, [
              div('mwb-cardtitle', { key: 't' }, '逐段'),
              div('mwb-scroll', { key: 'scroll' }, h('table', { className: 'mwb-table' }, [
                h('thead', { key: 'h' }, h('tr', {}, ['段落', '行', '平均音节', '目标', '韵式', '超限行'].map((label) => h('th', { key: label }, label)))),
                h('tbody', { key: 'b' }, qc.sections.map((section, index) => h('tr', { key: String(index) }, [
                  h('td', { key: 'tag' }, '[' + section.tag + ']'),
                  h('td', { key: 'lines', className: 'is-num' }, String(section.lines.length)),
                  h('td', { key: 'avg', className: 'is-num' }, String(section.average)),
                  h('td', { key: 'target', className: 'is-num' }, section.target.join('–')),
                  h('td', { key: 'scheme', className: 'is-num' }, section.rhyme.scheme || '—'),
                  h('td', { key: 'flag', className: 'is-num' }, String(section.flagged.length)),
                ]))),
              ])),
            ]),
            div('mwb-card', { key: 'findings' }, [
              div('mwb-cardtitle', { key: 't' }, '问题（' + String(qc.findings.length) + '）'),
              qc.findings.length === 0 ? div('mwb-note', { key: 'ok' }, '没有发现问题。') : findingsList(qc.findings.map((entry) => Object.assign({}, entry, { message: entry.where + '：期望 ' + entry.expected + '，实际 ' + entry.actual + '。' + entry.fix })), 'qf'),
            ]),
          ]),
      ])

      const voicePanel = div('mwb-panel', { key: 'voice', role: 'tabpanel', id: 'mwb-panel-voice', 'aria-labelledby': 'mwb-tab-voice' }, [
        div('mwb-card', { key: 'input' }, [
          div('mwb-cardtitle', { key: 't' }, '声纹画像（参考人声实测）'),
          div('mwb-note', { key: 'h' }, '解码前 20 秒做自相关基频、谱质心与谐噪比分析：得到音域、明暗、气声、颤音，并给出提示词片段与建议旋律音域。不是生物识别，也不做声音克隆。'),
          div('mwb-grid', { key: 'g' }, [
            field('参考人声路径', inputBox(voicePath, setVoicePath, '一段干声人声，2–20 秒')),
          div('mwb-row', { key: 'record' }, [
            button(recording === true ? '停止录音' : '开始录音（哼唱 / 人声）', recording === true ? stopRecording : startRecording, { small: true, primary: recording !== true }),
            recording === true ? levelMeter() : span('mwb-note', { key: 'rec' }, '录完自动上传并填进上面的路径'),
          ]),
          div('mwb-row', { key: 'hum' }, [
            check(humAllSections, setHumAllSections, '副歌也跟随哼唱（每种歌唱段落各用一次）'),
          div('mwb-row', { key: 'hum-inst' }, [
            span('mwb-note', { key: 'l' }, '哼唱旋律主奏乐器：'),
            selectBox(humPatch, pickHumPatch, [{ value: '', label: '乐器：默认（现代锯齿主音）' }].concat(humPatches().map((item) => ({ value: String(item.id), label: String(item.labelZh || item.label) })))),
          ]),
            button('哼唱 → 候选旋律', analyzeHum, { small: true, disabled: busy !== '' }),
            button('照这个旋律作曲', composeFromHum, { small: true, primary: true, disabled: humResult === null || current === null || busy !== '' }),
          ]),
          inputPanel(),
          clipLibrary(),
          humResult === null ? null : div('mwb-card', { key: 'humout' }, [
            div('mwb-cardtitle', { key: 't' }, '哼唱候选旋律'),
            div('mwb-note', { key: 'c' }, '轮廓：' + (Array.isArray(humResult.contour) ? humResult.contour.join(' · ') : '—')),
            div('mwb-note', { key: 'q' }, '量化：' + (Array.isArray(humResult.melody) ? humResult.melody.map((note) => note.midi).join(' · ') : '—')),
            div('mwb-note', { key: 'e' }, '平均误差 ' + String(humResult.averageError === undefined ? '?' : humResult.averageError) + ' 半音'
          + (humResult.detected ? ' · 更像 ' + ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'][Number(humResult.detected.tonicPc) || 0] + (humResult.detected.scaleId === 'natural-minor' ? ' 小调' : ' 大调') : '')
          + (humResult.transposeSemitones ? '（整体移 ' + String(humResult.transposeSemitones) + ' 半音）' : '')),
            typeof humResult.text === 'string' && humResult.text !== ''
              ? h('pre', { key: 'p', className: 'mwb-pre' }, String(humResult.text).slice(0, 600))
              : null,
          ]),
          ]),
          div('mwb-row', { key: 'r' }, [
            button('分析', runVoice, { primary: true, disabled: busy !== '' }),
            span('mwb-note', { key: 'n' }, '分析成功且已载入项目时会自动存为项目声纹，作曲与提示词都会用它'),
          ]),
        ]),
        voice === null
          ? div('mwb-empty', { key: 'empty' }, '还没有声纹。上传/指定一段参考人声后分析：它会把「女中音、明亮、略带气声」这类描述从猜测变成测量。')
          : h(React.Fragment, { key: 'rep' }, [
            div('mwb-card', { key: 'head' }, [
              div('mwb-cardtitle', { key: 't' }, String(voice.name || '参考人声')),
              div('mwb-grid', { key: 'g' }, [
                div('mwb-kv', { key: 'k1' }, [span('', { key: 'a' }, '中位基频'), span('', { key: 'b' }, String(voice.pitch.medianHz || '—') + ' Hz · ' + String(voice.pitch.medianNote || '—'))]),
                div('mwb-kv', { key: 'k2' }, [span('', { key: 'a' }, '实测区间'), span('', { key: 'b' }, String(voice.pitch.lowNote || '—') + '–' + String(voice.pitch.highNote || '—'))]),
                div('mwb-kv', { key: 'k3' }, [span('', { key: 'a' }, '谱质心 / 谐噪比'), span('', { key: 'b' }, String(voice.timbre.centroidHz || '—') + ' Hz · ' + String(voice.timbre.hnrDb || '—') + ' dB')]),
                div('mwb-kv', { key: 'k4' }, [span('', { key: 'a' }, '有声段'), span('', { key: 'b' }, String(voice.frames && voice.frames.voicedRatio) + '%')]),
              ]),
              div('mwb-chiplist', { key: 'chips' }, [
                span('mwb-chip', { key: 'reg' }, String(voice.profile.register || '—')),
                span('mwb-chip', { key: 'br' }, String(voice.profile.brightness || '—')),
                span('mwb-chip', { key: 'bh' }, String(voice.profile.breathiness || '—')),
                span('mwb-chip', { key: 'vb' }, String(voice.profile.vibrato || '—')),
                span('mwb-chip', { key: 'st' }, String(voice.profile.stability || '—')),
                span('mwb-chip', { key: 'mr' }, '旋律音域 ' + String(voice.profile.melodyRangeLabel || '—')),
              ]),
            ]),
            div('mwb-card', { key: 'prompt' }, [
              div('mwb-cardtitle', { key: 't' }, '可直接粘进风格框的片段'),
              h('textarea', { key: 'ta', className: 'mwb-textarea', readOnly: true, rows: 2, value: String(voice.profile.promptLine || '') }),
              div('mwb-row', { key: 'r' }, [
                button('复制', () => copyText(voice.profile.promptLine || '', setCopyState), { small: true }),
                copyState !== '' ? span('mwb-status', { key: 'c' }, copyState) : null,
              ]),
              div('mwb-note', { key: 'note' }, String(voice.note || '')),
            ]),
            voice.findings !== undefined && voice.findings.length > 0
              ? div('mwb-card', { key: 'find' }, [div('mwb-cardtitle', { key: 't' }, '检查'), findingsList(voice.findings.map((entry) => Object.assign({}, entry, { message: entry.expected + ' / 实际 ' + entry.actual + ' → ' + entry.fix })), 'vf')])
              : null,
          ]),
      ])

      const masterPanel = div('mwb-panel', { key: 'master', role: 'tabpanel', id: 'mwb-panel-master', 'aria-labelledby': 'mwb-tab-master' }, [
        div('mwb-card', { key: 'input' }, [
          div('mwb-cardtitle', { key: 't' }, '实测母带（ffmpeg ebur128）'),
          div('mwb-grid', { key: 'g' }, [
            field('音频文件路径', inputBox(audioPath, setAudioPath, '下载下来的 take 路径，可相对项目目录')),
          ]),
          div('mwb-row', { key: 'r' }, [
            button('分析', analyze, { primary: true, disabled: busy !== '' }),
            span('mwb-note', { key: 'h' }, '在 Host 上跑 ffprobe / ffmpeg，输出真实 LUFS-I、LRA 与真峰'),
          ]),
        ]),
        div('mwb-card', { key: 'learn' }, [
          div('mwb-cardtitle', { key: 't' }, '学律动（从参考音频）'),
          div('mwb-note', { key: 'h' }, '用上面填的音频文件做谱通量起音检测：估 BPM、测 swing、给每槽位偏移。学到后写进项目，作曲与人性化会用这个 feel。'),
          div('mwb-row', { key: 'r' }, [
            button('学律动', learnGroove, { small: true, disabled: busy !== '' }),
            span('mwb-note', { key: 'n' }, '需要器乐感强、循环稳定的素材；纯噪声会被明确拒绝'),
          ]),
          feelReport === null ? null : div('mwb-note', { key: 'out' }, feelReport.ok !== true
            ? '❌ ' + String(feelReport.error || '未检测到律动')
            : String(feelReport.bpm) + ' BPM · swing ' + String(feelReport.swing8) + ' · 置信度 ' + String(Math.round((feelReport.confidence || 0) * 100)) + '% · ' + String(feelReport.onsets) + ' 个起音'),
        ]),
        audio === null
          ? div('mwb-empty', { key: 'empty' }, 'AI 直出常在 -9 ~ -7 LUFS。分析一次，就知道要衰减多少 dB、真峰是否已经越线。')
          : audio.ok !== true
            ? div('mwb-card', { key: 'err' }, [div('mwb-note is-error', { key: 'e' }, String(audio.error || '分析失败')), audio.hint ? div('mwb-note', { key: 'h' }, '提示：' + String(audio.hint)) : null])
            : h(React.Fragment, { key: 'rep' }, [
              div('mwb-card', { key: 'head' }, [
                div('mwb-cardtitle', { key: 't' }, audio.name),
                div('mwb-grid', { key: 'g' }, [
                  div('mwb-kv', { key: 'l' }, [span('', { key: 'a' }, '综合响度'), span('', { key: 'b' }, audio.loudnessMeasured ? String(audio.loudness.integrated) + ' LUFS-I' : '未测到')]),
                  div('mwb-kv', { key: 'lra' }, [span('', { key: 'a' }, '响度范围'), span('', { key: 'b' }, audio.loudness.lra === null ? '—' : String(audio.loudness.lra) + ' LU')]),
                  div('mwb-kv', { key: 'tp' }, [span('', { key: 'a' }, '真峰'), span('', { key: 'b' }, audio.loudness.truePeak === null ? '—' : String(audio.loudness.truePeak) + ' dBTP')]),
                  div('mwb-kv', { key: 'fmt' }, [span('', { key: 'a' }, '格式'), span('', { key: 'b' }, String(audio.format.codec) + ' · ' + String(audio.format.khz) + ' kHz · ' + String(audio.format.channels) + ' ch · ' + String(audio.format.duration))]),
                ]),
                audio.loudnessMeasured ? div('mwb-note', { key: 'adv' }, '到 -14 LUFS 参考母带：' + (audio.headline.gainToReference === null ? '—' : (audio.headline.gainToReference <= 0 ? '衰减 ' : '提升 ') + Math.abs(audio.headline.gainToReference) + ' dB')) : null,
              ]),
              div('mwb-card', { key: 'platforms' }, [
                div('mwb-cardtitle', { key: 't' }, '逐平台判定'),
                div('mwb-scroll', { key: 'scroll' }, h('table', { className: 'mwb-table' }, [
                  h('thead', { key: 'h' }, h('tr', {}, ['平台', '目标 LUFS', '真峰上限', '增益', '判定'].map((label) => h('th', { key: label }, label)))),
                  h('tbody', { key: 'b' }, audio.platforms.map((platform) => h('tr', { key: platform.id }, [
                    h('td', { key: 'l' }, platform.label),
                    h('td', { key: 'i', className: 'is-num' }, String(platform.integrated)),
                    h('td', { key: 'tp', className: 'is-num' }, String(platform.truePeakLimit)),
                    h('td', { key: 'g', className: 'is-num' }, platform.gainDb === null ? '—' : (platform.gainDb > 0 ? '+' : '') + String(platform.gainDb) + ' dB'),
                    h('td', { key: 'v' }, [span('mwb-badge ' + (platform.verdict === 'ok' ? 'is-ok' : platform.verdict === 'unknown' ? '' : 'is-warn'), { key: 'b' }, platform.verdict), span('mwb-note', { key: 'a' }, ' ' + platform.advice)]),
                  ]))),
                ])),
                div('mwb-note', { key: 'src' }, String(audio.source || '')),
              ]),
              audio.findings.length > 0 ? div('mwb-card', { key: 'f' }, [div('mwb-cardtitle', { key: 't' }, '检查'), findingsList(audio.findings.map((entry) => Object.assign({}, entry, { message: entry.expected + ' / 实际 ' + entry.actual + ' → ' + entry.fix })), 'af')]) : null,
            ]),
      ])

      const deliverPanel = div('mwb-panel', { key: 'deliver', role: 'tabpanel', id: 'mwb-panel-deliver', 'aria-labelledby': 'mwb-tab-deliver' }, [
        div('mwb-card', { key: 'notation' }, [
          div('mwb-cardtitle', { key: 't' }, '记谱（MusicXML / ABC）'),
          div('mwb-note', { key: 'h' }, '主旋律 + 和弦符号 + 歌词音节，写出 score.musicxml（MuseScore/Dorico 可直接打开）与 score.abc。leadsheet 级：不写连音与多声部。'),
          div('mwb-row', { key: 'r' }, [
            button('导出记谱', exportNotation, { small: true, disabled: busy !== '' || current === null }),
            notationReport === null ? null : span('mwb-note', { key: 'o' }, String(notationReport.measures) + ' 小节 · ' + String(notationReport.notes) + ' 音符 · ' + String(notationReport.chords) + ' 和弦 · ' + String(notationReport.xmlBytes) + ' bytes'
              + ' · 歌词 ' + String(notationReport.lyricsAligned) + (notationReport.lyricsDropped > 0 ? '（' + String(notationReport.lyricsDropped) + ' 未落位）' : '')),
          ]),
        ]),
        div('mwb-card', { key: 'scoreview' }, [
          div('mwb-cardtitle', { key: 't' }, '乐谱预览（Verovio）'),
          div('mwb-note', { key: 'h' }, '把 MusicXML 在本地渲染成 SVG（内置 Verovio wasm，不联网）。生成后可直接看谱，SVG 也能拖进排版软件。'),
          div('mwb-row', { key: 'r' }, [
            button('生成乐谱', renderScore, { small: true, disabled: busy !== '' || current === null }),
            scoreReport === null ? null : span('mwb-note', { key: 'o' }, String(scoreReport.bytes) + ' 字节 · ' + String(scoreReport.pages) + ' 页'),
          ]),
          scoreReport === null || scoreReport.dataUri === undefined
            ? null
            : scoreImage(scoreReport),
        ]),
        div('mwb-card', { key: 'meta' }, [
          div('mwb-cardtitle', { key: 't' }, '元数据'),
          div('mwb-grid', { key: 'g1' }, [
            field('标题', inputBox(deliveryTitle, setDeliveryTitle, spec.title || '')),
            field('艺人', inputBox(deliveryArtist, setDeliveryArtist, '')),
            field('ISRC', inputBox(isrc, setIsrc, 'CC-XXX-YY-NNNNN')),
            field('ISWC', inputBox(iswc, setIswc, 'T 加 10 位')),
            field('发行日期', inputBox(releaseDate, setReleaseDate, 'YYYY-MM-DD')),
            field('内容分级', selectBox(explicit, setExplicit, [{ value: '', label: '未填' }, { value: 'false', label: 'Clean' }, { value: 'true', label: 'Explicit' }])),
          ]),
        ]),
        div('mwb-card', { key: 'split' }, [
          div('mwb-cardtitle', { key: 't' }, '词曲作者与分账（合计需 100%）'),
          writers.map((entry, index) => div('mwb-grid', { key: 'w' + String(index) }, [
            field('作者 ' + String(index + 1), inputBox(entry.name, (value) => setWriters((previous) => previous.map((row, rowIndex) => rowIndex === index ? Object.assign({}, row, { name: value }) : row)), '实名')),
            field('角色', selectBox(entry.role, (value) => setWriters((previous) => previous.map((row, rowIndex) => rowIndex === index ? Object.assign({}, row, { role: value }) : row)), [{ value: 'composer', label: '作曲' }, { value: 'lyricist', label: '作词' }, { value: 'both', label: '词曲' }, { value: 'producer', label: '制作' }])),
            field('份额 %', inputBox(entry.share, (value) => setWriters((previous) => previous.map((row, rowIndex) => rowIndex === index ? Object.assign({}, row, { share: value }) : row)), '50', { inputMode: 'numeric' })),
          ])),
          div('mwb-row', { key: 'r' }, [
            button('添加作者', () => setWriters((previous) => previous.concat([{ name: '', role: 'composer', share: '0' }])), { small: true }),
            writers.length > 1 ? button('删除最后一位', () => setWriters((previous) => previous.slice(0, previous.length - 1)), { small: true, ghost: true }) : null,
            (() => {
              const sum = writers.reduce((total, entry) => total + (Number(entry.share) || 0), 0)
              return span('mwb-badge ' + (Math.abs(sum - 100) < 0.01 ? 'is-ok' : 'is-block'), { key: 'sum' }, '合计 ' + String(Math.round(sum * 100) / 100) + '%')
            })(),
          ]),
        ]),
        div('mwb-card', { key: 'disclosure' }, [
          div('mwb-cardtitle', { key: 't' }, 'AI 披露与授权'),
          div('mwb-row', { key: 'r1' }, [
            check(aiInvolved, setAiInvolved, '这条曲目包含 AI 生成成分'),
            field('披露标签', selectBox(disclosureLabel, setDisclosureLabel, [{ value: '', label: '未填' }, { value: 'ai-generated', label: 'AI 生成' }, { value: 'ai-assisted', label: 'AI 辅助' }, { value: 'none', label: '无 AI' }])),
          ]),
          div('mwb-chiplist', { key: 'dest' }, platformOptions.map((platform) => h('span', { key: platform.id }, check(destinations.includes(platform.id), (value) => setDestinations((previous) => value ? Array.from(new Set(previous.concat([platform.id]))) : previous.filter((entry) => entry !== platform.id)), platform.label)))),
          check(licenseAcknowledged, setLicenseAcknowledged, '我已阅读并接受生成引擎的授权条款'),
        ]),
        div('mwb-card', { key: 'art' }, [
          div('mwb-cardtitle', { key: 't' }, '封面'),
          div('mwb-grid', { key: 'g' }, [
            field('宽 px', inputBox(artWidth, setArtWidth, '3000', { inputMode: 'numeric' })),
            field('高 px', inputBox(artHeight, setArtHeight, '3000', { inputMode: 'numeric' })),
            field('格式', selectBox(artFormat, setArtFormat, [{ value: 'jpg', label: 'JPEG' }, { value: 'png', label: 'PNG' }, { value: 'webp', label: 'WebP' }])),
          ]),
        ]),
        div('mwb-card', { key: 'session' }, [
          div('mwb-cardtitle', { key: 't' }, '分轨 · DAW 工程 · 混音'),
          div('mwb-note', { key: 'h' }, '按当前作曲生成每条乐器一个 MIDI 分轨、一个 REAPER 工程（含 tempo/拍号与段落 marker），以及按曲风与方言定制的总线处理与目标电平。'),
          div('mwb-row', { key: 'r' }, [
            button('导出分轨', writeStems, { small: true, disabled: busy !== '' || current === null }),
            button('生成 REAPER 工程', writeRpp, { small: true, disabled: busy !== '' || current === null }),
            button('混音方案', loadMix, { small: true, disabled: busy !== '' || current === null }),
            button('渲染 WAV', renderAudio, { small: true, disabled: busy !== '' || current === null }),
          ]),
          div('mwb-row', { key: 'r2' }, [
            button('相位检测', () => runMixExtra('phase'), { small: true, disabled: busy !== '' || current === null }),
            button('增益建议', () => runMixExtra('gains'), { small: true, disabled: busy !== '' || current === null }),
            button('两遍母带', () => runMixExtra('master'), { small: true, disabled: busy !== '' || current === null }),
          ]),
          mixExtra === null ? null : div('mwb-note', { key: 'extra' }, mixExtra.topic === 'phase'
            ? '相位：' + (mixExtra.result.stems || []).map((stem) => stem.id + ' ' + stem.correlation).join(' · ') + ' ｜ 低频 ' + String(mixExtra.result.lowEnd && mixExtra.result.lowEnd.verdict)
            : mixExtra.topic === 'gains'
              ? '增益：' + (mixExtra.result.stems || []).map((stem) => stem.id + ' ' + (stem.gainDb > 0 ? '+' : '') + stem.gainDb + 'dB').join(' · ')
              : '母带：' + String(mixExtra.result.master.file) + (mixExtra.result.master.after ? ' · 实测 ' + String(mixExtra.result.master.after.integrated) + ' LUFS / ' + String(mixExtra.result.master.after.truePeak) + ' dBTP' : '')),
          renderInfo === null ? null : div('mwb-note', { key: 'render' },
            '渲染：`' + String(renderInfo.mix.file) + '` · ' + String(renderInfo.seconds) + 's · 峰值目标 -1 dB'
            + (renderInfo.measurement ? ' · 实测 ' + String(renderInfo.measurement.integrated) + ' LUFS / ' + String(renderInfo.measurement.truePeak) + ' dBTP' : '')),
          sessionInfo === null ? null : div('mwb-note', { key: 'out' }, sessionInfo.kind === 'rpp'
            ? 'REAPER 工程：' + String(sessionInfo.result.rpp.file) + ' · ' + String(sessionInfo.result.rpp.tracks) + ' 轨 · ' + String(sessionInfo.result.rpp.markers) + ' markers'
            : '分轨：' + (sessionInfo.result.files || []).map((file) => file.name.split('/').pop()).join(', ')),
          mixBus === null ? null : h(React.Fragment, { key: 'mix' }, [
            div('mwb-scroll', { key: 'scroll' }, h('table', { className: 'mwb-table' }, [
              h('thead', { key: 'h' }, h('tr', {}, ['总线', '目标峰值', '目标短时', '处理'].map((label) => h('th', { key: label }, label)))),
              h('tbody', { key: 'b' }, (mixBus.buses || []).map((bus) => h('tr', { key: bus.id }, [
                h('td', { key: 'l' }, bus.label),
                h('td', { key: 'p', className: 'is-num' }, String(bus.targets.peakDb) + ' dBFS'),
                h('td', { key: 's', className: 'is-num' }, String(bus.targets.shortTermLufs) + ' LUFS'),
                h('td', { key: 'd' }, (bus.processing || []).join('；')),
              ]))),
            ])),
            div('mwb-note', { key: 'master' }, '母带：' + (mixBus.master ? String(mixBus.master.targetLufs) + ' LUFS-I / ' + String(mixBus.master.truePeakDb) + ' dBTP' : '—') + (mixBus.notes && mixBus.notes.length > 0 ? ' · ' + mixBus.notes.join(' ') : '')),
          ]),
        ]),
        div('mwb-row', { key: 'go' }, [
          button('过交付闸门', checkGate, { primary: true, disabled: busy !== '' || current === null }),
          current === null ? span('mwb-note', { key: 'h' }, '先建立蓝图') : null,
        ]),
        gate === null
          ? null
          : div('mwb-card', { key: 'gate' }, [
            div('mwb-cardtitle', { key: 't' }, '闸门结果 · ' + (gate.verdict === 'ready' ? '可提交' : gate.verdict === 'review' ? '需复核' : '被阻塞')),
            div('mwb-row', { key: 'r' }, [
              span('mwb-badge ' + (gate.verdict === 'ready' ? 'is-ok' : gate.verdict === 'review' ? 'is-warn' : 'is-block'), { key: 'v' }, gate.verdict),
              span('mwb-note', { key: 'c' }, '阻塞 ' + gate.counts.block + ' · 警告 ' + gate.counts.warning + ' · 提示 ' + gate.counts.info),
            ]),
            div('mwb-chiplist', { key: 'checklist' }, gate.checklist.map((item) => span('mwb-chip', { key: item.id }, (item.done ? '✓ ' : '✗ ') + item.label))),
            findingsList(gate.findings.map((entry) => Object.assign({}, entry, { message: entry.where + '：期望 ' + entry.expected + '，实际 ' + entry.actual + '。' + entry.fix })), 'gf'),
          ]),
      ])

      const takesPanel = div('mwb-panel', { key: 'takes', role: 'tabpanel', id: 'mwb-panel-takes', 'aria-labelledby': 'mwb-tab-takes' }, [
        div('mwb-card', { key: 'add' }, [
          div('mwb-cardtitle', { key: 't' }, '记录一次生成'),
          div('mwb-grid', { key: 'g' }, [
            field('引擎', selectBox(engine, setEngine, engineOptions.length > 0 ? engineOptions : [{ value: 'suno-v5.5', label: 'Suno v5.5' }])),
            field('模型', inputBox(takeModel, setTakeModel, 'v5.5 / custom model')),
            field('Seed', inputBox(takeSeed, setTakeSeed, '可留空', { inputMode: 'numeric' })),
            field('音频路径', inputBox(takeAudio, setTakeAudio, '该 take 的文件路径')),
          ]),
          field('备注', inputBox(takeNote, setTakeNote, '这次改了什么')),
          div('mwb-row', { key: 'r' }, [button('记录 take', addTake, { primary: true, disabled: busy !== '' || current === null })]),
        ]),
        div('mwb-card', { key: 'list' }, [
          div('mwb-cardtitle', { key: 't' }, 'Take 谱系（' + String(takes.length) + '）'),
          takes.length === 0
            ? div('mwb-note', { key: 'e' }, '还没有 take。每生成一版就记一条：引擎、seed、提示词 hash、音频路径，之后才复现得出来。')
            : div('mwb-scroll', { key: 'scroll' }, h('table', { className: 'mwb-table' }, [
              h('thead', { key: 'h' }, h('tr', {}, ['id', '引擎', '模型', 'seed', '音频', '备注'].map((label) => h('th', { key: label }, label)))),
              h('tbody', { key: 'b' }, takes.map((take) => h('tr', { key: take.id }, [
                h('td', { key: 'id', className: 'is-num' }, take.id),
                h('td', { key: 'e' }, take.engine),
                h('td', { key: 'm' }, take.model || '—'),
                h('td', { key: 's', className: 'is-num' }, take.seed === null ? '—' : String(take.seed)),
                h('td', { key: 'a' }, take.audioPath || '—'),
                h('td', { key: 'n' }, take.note || '—'),
              ]))),
            ])),
        ]),
        div('mwb-card', { key: 'export' }, [
          div('mwb-cardtitle', { key: 't' }, '导出交付包'),
          div('mwb-row', { key: 'r' }, [
            button('导出', doExport, { primary: true, disabled: busy !== '' || current === null }),
            span('mwb-note', { key: 'h' }, 'plan.md · prompts/<engine>.md · lyrics.txt · lyrics-qc.md · structure.mid · energy.svg · project.json'),
          ]),
          exported === null ? null : div('mwb-card', { key: 'out' }, [
            div('mwb-kv', { key: 'dir' }, [span('', { key: 'a' }, '目录'), span('', { key: 'b' }, String(exported.dir || ''))]),
            h('ul', { key: 'files', className: 'mwb-findings' }, (exported.files || []).map((file, index) => h('li', { key: String(index), className: 'mwb-finding' }, [span('mwb-chip', { key: 'n' }, file.name), span('mwb-note', { key: 'b' }, String(file.bytes) + ' bytes')]))),
          ]),
        ]),
      ])

      const intakeQuestion = intakeState === null || intakeState.question === undefined ? null : intakeState.question
      const intakePair = intakeState === null || intakeState.left === undefined ? null : intakeState
      const intakeResult = intakeState === null || intakeState.readback === undefined ? null : intakeState

      const intakePanel = div('mwb-panel', { key: 'intake-panel', role: 'tabpanel', id: 'mwb-panel-intake', 'aria-labelledby': 'mwb-tab-intake' }, [
        div('mwb-card', { key: 'start' }, [
          div('mwb-cardtitle', { key: 't' }, '创作会话'),
          div('mwb-note', { key: 'h', 'aria-live': 'polite' }, '像聊天一样把需求说清楚：哼一段、丢几个词，或者只做几道选择题。每题都会说明为什么问，随时可以跳过直接生成。'),
          div('mwb-row', { key: 'r' }, [
            button(intakeState === null ? '开始会话' : '重新开始', startIntake, { primary: intakeState === null, small: true, disabled: busy !== '' }),
            button('试听 A/B', sampleIntake, { small: true, disabled: busy !== '' || intakeState === null }),
            button('收口生成参数', finalizeIntake, { small: true, disabled: busy !== '' || intakeState === null }),
          ]),
          intakeState === null || intakeState.id === undefined ? null : span('mwb-note', { key: 'id' }, '会话 ' + String(intakeState.id) + ' · 阶段 ' + String(intakeState.stage || 'intake')),
        ]),
        intakeQuestion === null ? null : div('mwb-card', { key: 'q' }, [
          div('mwb-cardtitle', { key: 't' }, '为什么问这个'),
          div('mwb-note', { key: 'w' }, String(intakeQuestion.why)),
          div('mwb-row', { key: 'o', role: 'group', 'aria-label': '第 ' + String(intakeQuestion.id) + ' 题选项' }, (intakeQuestion.options || []).map((option) => button(option.label, () => answerIntake(intakeQuestion.id, option.value), { small: true, disabled: busy !== '' }))),
        ]),
        intakePair === null ? null : div('mwb-card', { key: 'ab' }, [
          div('mwb-cardtitle', { key: 't' }, '试听比较 · 第 ' + String(intakePair.round) + ' 轮'),
          div('mwb-row', { key: 'a', role: 'group', 'aria-label': 'A/B 试听选择' }, [
            button('A：' + String(intakePair.left.label) + '（亮度 ' + String(intakePair.left.brightness) + '）', () => chooseIntake('left'), { small: true, disabled: busy !== '' }),
            button('B：' + String(intakePair.right.label) + '（亮度 ' + String(intakePair.right.brightness) + '）', () => chooseIntake('right'), { small: true, disabled: busy !== '' }),
            button('都不像', () => chooseIntake('neither'), { small: true, disabled: busy !== '' }),
          ]),
          div('mwb-note', { key: 'n' }, String(intakePair.note || '')),
          intakePair.audio === undefined ? null : div('mwb-note', { key: 'au' }, 'A 音频：' + String(intakePair.audio.left && intakePair.audio.left.file ? intakePair.audio.left.file : '渲染失败') + ' · B 音频：' + String(intakePair.audio.right && intakePair.audio.right.file ? intakePair.audio.right.file : '渲染失败')),
        ]),
        intakeResult === null ? null : div('mwb-card', { key: 'fin' }, [
          div('mwb-cardtitle', { key: 't' }, '我理解你要的是'),
          div('mwb-note', { key: 'r' }, String(intakeResult.readback)),
          div('mwb-row', { key: 'go' }, [
            button('按这个生成', () => run('compose', Object.assign({ slug: current === null ? undefined : current.slug }, intakeResult.composeArgs || {}), '生成').then((result) => { if (result.ok === true) setComposition(result.composition) }), { primary: true, small: true, disabled: busy !== '' || current === null }),
            span('mwb-note', { key: 'm' }, (intakeResult.missing || []).length === 0 ? '所有槽位都有明确来源' : '用了默认值的槽位：' + (intakeResult.missing || []).join('、')),
          ]),
        ]),
        intakeState === null || intakeState.session === undefined ? null : div('mwb-card', { key: 'log' }, [
          div('mwb-cardtitle', { key: 't' }, '会话日志（可回放）'),
          h('ul', { key: 'l', className: 'mwb-findings' }, (intakeState.session.log || []).slice(-8).map((entry, index) => h('li', { key: 'l' + index }, String(entry.kind) + '：' + String(entry.detail)))),
        ]),
      ])

      const panels = { intake: intakePanel, plan: planPanel, compose: composePanel, prompt: promptPanel, lyrics: lyricPanel, voice: voicePanel, master: masterPanel, deliver: deliverPanel, takes: takesPanel }

      // ---- 录音棚工作台外壳：走带 / 导航 / 轨道 / 段落时间轴 ----
      const shellPlan = current === null || current === undefined
        ? {}
        : (current.project && current.project.plan ? current.project.plan : (current.plan !== undefined && current.plan !== null ? current.plan : {}))
      const shellSpec = shellPlan.spec || {}
      const sectionList = Array.isArray(shellPlan.sections) ? shellPlan.sections : []
      const totalBars = sectionList.reduce((sum, section) => sum + (Number(section.bars) || 0), 0)
      const transportReadouts = [
        ['BPM', current === null ? '—' : String(shellPlan.bpm === undefined || shellPlan.bpm === null ? (shellSpec.bpm === undefined ? '—' : shellSpec.bpm) : shellPlan.bpm)],
        ['KEY', current === null ? '—' : String(shellPlan.key === undefined || shellPlan.key === null ? (shellSpec.key === undefined ? '—' : shellSpec.key) : shellPlan.key)],
        ['METER', current === null ? '—' : String((shellPlan.meter && shellPlan.meter.id) || shellSpec.meter || '4/4')],
        ['BARS', totalBars === 0 ? '—' : String(totalBars)],
      ]
      function seekSection(index) {
        const at = sectionStartSeconds(sectionList, index, Number(shellPlan.bpm) || 108, (shellPlan.meter && shellPlan.meter.id) || '4/4')
        const audio = audioRef.current
        if (audio === null || audio === undefined) { setNotice('还没有可试听的产物，先点「生成一首歌」'); return }
        try {
          audio.currentTime = at.start
          setPlayhead(at.start)
          setNotice('已跳到第 ' + String(index + 1) + ' 段（' + formatClock(at.start) + '）')
        } catch { setNotice('音频还没加载好，稍等一下再点') }
      }

      function deleteSection(index) {
        if (current === null || busy !== '') return
        const next = sectionList
          .filter((entry, position) => position !== index)
          .map((entry) => ({ kind: entry.kind, bars: entry.bars }))
        if (next.length === 0) { setError('至少保留一个段落'); return }
        setError('')
        run('structure', { slug: current.slug, sections: next }, '删除段落').then((result) => {
          if (result.ok === true) {
            setNotice('已删除第 ' + String(index + 1) + ' 段（和弦与 MIDI 已重写；试听音频要重新渲染才是新的）')
            openProject(current.slug)
          }
        })
      }

      function humSong() {
        if (busy !== '') return
        const target = voicePath.trim()
        if (target === '') { setError('先点「开始录音」，哼 3–5 个音再停'); return }
        const tonal = keyToScaleTonic(shellPlan.key || 'C major')
        setError('')
        setBusy('识别哼唱')
        run('intake', { topic: 'humming', path: target, scale: tonal.scale, tonicPc: tonal.tonicPc }, '识别哼唱').then((hum) => {
          setBusy('')
          if (hum.ok !== true) return
          setHumResult(hum)
          const seed = (Array.isArray(hum.melody) ? hum.melody : []).map((note) => Number(note && note.midi)).filter((value) => Number.isFinite(value))
          if (seed.length < 2) { setError('只识别到 ' + String(seed.length) + ' 个音，太短了'); return }
          const draft = simpleDraft.trim() !== '' ? simpleDraft.trim() : ('哼唱动机 ' + seed.slice(0, 4).join('-'))
          makeSongNow(draft, seed)
        })
      }

      function loadClips() {
        fetch('/music-hub/clips?limit=20&kind=hum')
          .then((response) => (response.ok ? response.json() : null))
          .then((payload) => {
            if (payload !== null && payload !== undefined && Array.isArray(payload.clips)) setClips(payload.clips)
          })
          .catch(() => { /* 片段库读不到不影响主流程 */ })
      }

      function clipLabel(rel) {
        return String(rel).split('/').pop()
      }

      // 把"听着有电流声"变成可核对的数字：削波 / 工频 / 嘶声 / 底噪
      function diagnoseClip(clip) {
        const rel = String(clip.rel)
        setDiag({ rel, pending: true })
        fetch('/music-hub/audio-diag?rel=' + encodeURIComponent(rel))
          .then((response) => (response.ok ? response.json() : null))
          .then((report) => {
            if (report !== null && report !== undefined && report.ok === true) {
              setDiag({ rel, report })
            } else {
              setDiag({ rel, error: String((report && report.error) || '诊断接口没返回') })
            }
          })
          .catch(() => setDiag({ rel, error: '诊断接口不可用' }))
      }

      function useClip(clip) {
        setVoicePath(String(clip.wav || ''))
        setHumResult(null)
        setNotice('已选用 ' + clipLabel(clip.rel) + '（' + String(clip.seconds) + ' 秒）：接着点「哼唱 → 候选旋律」或「用哼唱生成一首歌」')
      }

      function removeClip(clip) {
        const rel = String(clip.rel)
        if (clipBusy !== '') return
        setClipBusy(rel)
        setError('')
        fetch('/music-hub/clips?rel=' + encodeURIComponent(rel), { method: 'DELETE' })
          .then((response) => (response.ok ? response.json() : null))
          .then((payload) => {
            setClipBusy('')
            if (payload === null || payload.ok !== true) {
              setError('删除失败：' + String(payload && payload.error ? payload.error : '接口没返回'))
              return
            }
            if (voicePath.trim() !== '' && voicePath.trim() === String(clip.wav || '')) {
              setVoicePath('')
              setHumResult(null)
            }
            setNotice('已删除 ' + clipLabel(rel) + '（wav 与原始 webm 一起删掉）')
            loadClips()
          })
          .catch(() => { setClipBusy(''); setError('删除失败：网络或接口不可用') })
      }

      // 已录片段：能重新播放、能删、能选用——不是只能"选或不选"的下拉框
      // 输入通道管理器：设备层（选哪个麦克风）+ 通道层（是否原始信号）
      function inputPanel() {
        return div('mwb-input', { key: 'input', 'aria-label': '输入通道' }, [
          div('mwb-row', { key: 'hd' }, [
            span('mwb-cardtitle', { key: 't' }, '输入通道'),
            button('刷新设备', () => { refreshInputs().then(() => setNotice('设备列表已刷新')) }, { small: true, ghost: true }),
            button(recording === true ? '录着…' : '试 3 秒', testInput, { small: true, disabled: recording === true }),
          ]),
          selectBox(inputDevice, pickInput, [{ value: '', label: '系统默认输入' }].concat(inputs.map((device) => ({
            value: String(device.deviceId),
            label: inputLabel(device),
          })))),
          check(rawInput, setRawInput, '按原始信号录（关掉 AGC / 降噪 / 回声消除）——音乐录更准，底噪也会进来'),
          span('mwb-note', { key: 'n', 'aria-live': 'polite' }, inputNote),
          recording === true ? levelMeter() : null,
        ])
      }

      function clipLibrary() {
        return div('mwb-clip-lib', { key: 'clip-lib', 'aria-label': '已录片段' }, [
          div('mwb-row', { key: 'hd' }, [
            span('mwb-cardtitle', { key: 't' }, '已录片段 · ' + String(clips.length)),
            button('刷新', loadClips, { small: true, ghost: true }),
          ]),
          clips.length === 0
            ? span('mwb-note', { key: 'empty' }, '还没有录音：点上面的「开始录音」哼一段，这里就会出现可重播、可删除的条目。')
            : null,
          ...clips.map((clip) => div('mwb-clip-row' + (voicePath.trim() !== '' && voicePath.trim() === String(clip.wav || '') ? ' is-picked' : ''), { key: 'clip-' + String(clip.rel) }, [
            div('mwb-clip-meta', { key: 'm' }, [
              span('mwb-clip-name', { key: 'n' }, clipLabel(clip.rel)),
              span('mwb-note', { key: 'd' }, String(clip.seconds) + ' 秒 · ' + String(Math.max(1, Math.round(Number(clip.bytes || 0) / 1024))) + 'KB · ' + String(clip.createdAt || '').slice(0, 10)),
            ]),
            h('audio', {
              key: 'a',
              className: 'mwb-audio is-clip',
              controls: true,
              preload: 'none',
              src: '/music-hub/clip?path=' + encodeURIComponent(String(clip.rel)),
              'aria-label': '重播 ' + clipLabel(clip.rel),
            }),
            div('mwb-row', { key: 'acts' }, [
              button(clipBusy === String(clip.rel) ? '删除中…' : '用这段', () => useClip(clip), { small: true, disabled: clipBusy !== '' }),
              button('删除', () => removeClip(clip), { small: true, danger: true, disabled: clipBusy !== '' }),
              button('诊断', () => diagnoseClip(clip), { small: true, ghost: true, disabled: clipBusy !== '' }),
            ]),
            diag === null || diag.rel !== String(clip.rel)
              ? null
              : div('mwb-diag', { key: 'diag', role: 'status' }, diag.pending === true
                ? '正在诊断……'
                : diag.error !== undefined
                  ? span('mwb-note is-error', { key: 'e' }, diag.error)
                  : [
                    span('mwb-note', { key: 'm' }, '峰值 ' + String(diag.report.peakDb) + ' dBFS · RMS ' + String(diag.report.rmsDb) + ' · 底噪 ' + String(diag.report.noiseFloorDb) + ' dB · 工频 ' + String(diag.report.humDb) + ' dB · 嘶声 ' + String(diag.report.hissDb) + ' dB · 削波 ' + String(diag.report.clippedSamples) + ' 样本'),
                    ...(Array.isArray(diag.report.findings) ? diag.report.findings : []).map((item, index) => div('mwb-note' + (item.level === 'warn' ? ' is-warn' : item.level === 'error' ? ' is-error' : ' is-ok'), { key: 'f' + String(index) }, item.text)),
                  ]),
          ])),
        ])
      }

      function takeAction(payload, label) {
        if (current === null || busy !== '') return
        setError('')
        run('take', Object.assign({ slug: current.slug }, payload), label).then((result) => {
          if (result.ok !== true) return
          setTakes(Array.isArray(result.takes) ? result.takes : [])
          if (payload.takeAction === 'promote') setNotice('已把 ' + String(payload.id) + ' 设为当前：mix.wav 换成它了')
          if (payload.takeAction === 'remove') {
            if (takePlaying === String(payload.id)) stopTake()
            setNotice('已删除片段 ' + String(payload.id))
          }
          loadArtifacts()
          openProject(current.slug)
        })
      }

      function switchCompare(side) {
        if (side === compareSide) return
        const audio = compareRef.current
        if (audio !== null && audio !== undefined) {
          compareTimeRef.current = Number(audio.currentTime) || 0
          setComparePlaying(audio.paused !== true)
        }
        setCompareSide(side)
      }

      function patchesFor(stem) {
        const families = { chords: ['pad', 'pluck'], melody: ['lead', 'air', 'pluck'], bass: ['bass'], drums: ['kit'] }[stem] || []
        return patchList.filter((item) => families.includes(String(item.family)))
      }

      function selectedPatches() {
        const result = {}
        if (patchChords !== '') result.chords = patchChords
        if (patchMelody !== '') result.melody = patchMelody
        if (patchBass !== '') result.bass = patchBass
        if (patchDrums !== '') result.drums = patchDrums
        return result
      }

      function renderWithPatches() {
        if (current === null || busy !== '') return
        const patches = selectedPatches()
        if (Object.keys(patches).length === 0) { setNotice('先在「音色」里选至少一个轨道，再点换音色'); return }
        setError('')
        run('mix', { slug: current.slug, topic: 'render', keepStems: false, patches }, '换音色重渲染').then((result) => {
          if (result.ok !== true) return
          setNotice('已按所选音色重渲染：' + Object.entries(patches).map(([stem, id]) => stem + '→' + id).join(' · ') + '（老片段留在 takes 里）')
          loadArtifacts()
          openProject(current.slug)
        })
      }

      function rerunWithTweaks() {
        if (current === null || busy !== '') return
        const seed = tweakSeed === true && humResult !== null && Array.isArray(humResult.melody)
          ? humResult.melody.map((note) => Number(note && note.midi)).filter((value) => Number.isFinite(value))
          : []
        setError('')
        run('compose', {
          slug: current.slug,
          voicing: tweakVoicing === '' ? undefined : tweakVoicing,
          humanize: tweakHumanize === '' ? undefined : tweakHumanize,
          melodySeed: seed.length >= 2 ? seed : undefined,
          melodySeedDur: seed.length >= 2 && humResult !== null && Array.isArray(humResult.melodyDur) ? humResult.melodyDur.map(Number) : undefined,
          seedSections: seed.length >= 2 && humAllSections === true ? 'vocal' : undefined,
          double: tweakDouble,
          harmony: tweakHarmony,
          patches: selectedPatches(),
          variantSeed: freshVariantSeed(),
        }, '按微调重作曲').then((result) => {
          if (result.ok !== true) return
          return run('mix', { slug: current.slug, topic: 'render', keepStems: false }, '重新渲染').then((rendered) => {
            if (rendered.ok !== true) return
            setNotice('已按微调重跑：' + String(rendered.render && rendered.render.measurement ? rendered.render.measurement.integrated : '?') + ' LUFS · 新 mix.wav 已落盘')
            loadArtifacts()
            openProject(current.slug)
          })
        })
      }

      useEffect(() => {
        const audio = compareRef.current
        if (audio === null || audio === undefined || compareA === '') return
        try { audio.currentTime = compareTimeRef.current } catch { /* 忽略 */ }
        if (comparePlaying === true) {
          const played = audio.play()
          if (played !== null && played !== undefined && typeof played.then === 'function') {
            played.then(() => setComparePlaying(true)).catch(() => setComparePlaying(false))
          }
        }
      }, [compareSide, compareA, compareB])

      function stopTake() {
        const audio = takeAudioRef.current
        if (audio !== null && audio !== undefined) {
          try { audio.pause() } catch { /* 忽略 */ }
          try { audio.currentTime = 0 } catch { /* 忽略 */ }
        }
        setTakePlaying('')
      }

      function toggleTake(take) {
        if (current === null) return
        const id = String(take.id)
        const url = buildAudioUrl(current.slug, projectDirNow(), String(take.audioPath || ''))
        let audio = takeAudioRef.current
        if (audio === null || audio === undefined) {
          audio = new Audio()
          takeAudioRef.current = audio
        }
        if (audio.dataset.src !== url) {
          audio.pause()
          audio.dataset.src = url
          audio.src = url
          audio.addEventListener('ended', () => setTakePlaying(''))
        }
        if (takePlaying === id) {
          audio.pause()
          setTakePlaying('')
          return
        }
        try { audio.currentTime = 0 } catch { /* 忽略 */ }
        const played = audio.play()
        if (played !== null && played !== undefined && typeof played.then === 'function') {
          played.then(() => setTakePlaying(id)).catch(() => { setTakePlaying(''); setError('浏览器拦了自动播放，再点一次试听') })
        } else {
          setTakePlaying(id)
        }
      }

      function selectArtifact(name) {
        const file = String(name)
        setSelectedFile(file)
        setNotice('已选中产物 ' + file + '：底部播放条放的就是这一段')
        wantPlayRef.current = true
      }

      function analyzeHum() {
        const target = voicePath.trim()
        if (target === '') { setError('先录一段哼唱，或填一个音频路径'); return }
        setHumResult(null)
        setError('')
        const tonal = keyToScaleTonic(shellPlan.key)
        run('intake', { topic: 'humming', path: target, scale: tonal.scale, tonicPc: tonal.tonicPc }, '哼唱 → 候选旋律').then((result) => {
          if (result.ok === true) setHumResult(result)
        })
      }

      async function composeFromHum() {
        if (humResult === null || current === null || busy !== '') return
        const melody = Array.isArray(humResult.melody) ? humResult.melody : []
        const seed = melody.map((note) => Number(note && note.midi)).filter((value) => Number.isFinite(value))
        if (seed.length < 2) { setError('哼唱只识别到 ' + String(seed.length) + ' 个音，太短了'); return }
        setError('')
        const sectionsNow = current.project && current.project.plan && Array.isArray(current.project.plan.sections) ? current.project.plan.sections : []
        if (sectionsNow.some((section) => section !== null && section !== undefined && section.instrumental !== true) !== true) {
          const specNow = current.project.plan && current.project.plan.spec ? current.project.plan.spec : {}
          setNotice('当前结构里没有歌唱段（只有器乐），哼唱种子没有落点——先重排默认结构')
          const replanned = await run('plan', {
            slug: current.slug,
            title: specNow.title,
            brief: specNow.brief,
            genre: specNow.genreId,
            bpm: specNow.bpm,
            key: specNow.key,
            dialect: specNow.dialectId === undefined || specNow.dialectId === null ? undefined : specNow.dialectId,
          }, '恢复默认结构')
          if (replanned.ok !== true) return
        }
        run('compose', { slug: current.slug, melodySeed: seed, melodySeedDur: humResult !== null && Array.isArray(humResult.melodyDur) ? humResult.melodyDur : undefined, seedSections: humAllSections === true ? 'vocal' : 'first', double: tweakDouble, harmony: tweakHarmony, variantSeed: freshVariantSeed() }, '照哼唱作曲').then((result) => {
          if (result.ok !== true) return
          setNotice('主歌旋律已按哼唱重写：' + String(seed.length) + ' 个音')
          if (humPatch === '') {
            openProject(current.slug)
            loadArtifacts()
            return
          }
          return run('mix', { slug: current.slug, topic: 'render', keepStems: false, patches: { melody: humPatch } }, '用所选乐器渲染').then((rendered) => {
            if (rendered.ok !== true) return
            setNotice('已按哼唱重写并用「' + humPatchLabel() + '」渲染：' + String(rendered.render && rendered.render.measurement ? rendered.render.measurement.integrated : '?') + ' LUFS')
            openProject(current.slug)
            loadArtifacts()
          })
        })
      }

      function recordName() {
        const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
        return 'hum-' + stamp + '.webm'
      }

      // 录音时把麦克风接到 AnalyserNode，实时算 RMS 驱动电平条——让"正在录"看得见
      function inputLabel(device) {
        const name = String((device && device.label) || '').trim()
        if (name === '') return '麦克风（未命名，先允许权限）'
        return name
      }

      function refreshInputs() {
        const devices = typeof navigator !== 'undefined' && navigator !== null && navigator.mediaDevices ? navigator.mediaDevices : null
        if (devices === null || typeof devices.enumerateDevices !== 'function') {
          setInputNote('这个环境拿不到设备列表（需要 https 或 localhost）')
          return Promise.resolve([])
        }
        return devices.enumerateDevices().then((list) => {
          const audioInputs = list.filter((device) => device.kind === 'audioinput')
          setInputs(audioInputs)
          const named = audioInputs.filter((device) => String(device.label || '').trim() !== '')
          setInputNote(audioInputs.length === 0
            ? '没检测到麦克风：插上设备后点「刷新设备」'
            : named.length === 0
              ? '看到 ' + String(audioInputs.length) + ' 个输入，但名字被浏览器遮住了——先点一次录音允许权限'
              : '检测到 ' + String(audioInputs.length) + ' 个输入设备')
          return audioInputs
        }).catch(() => {
          setInputNote('读设备列表失败')
          return []
        })
      }

      function pickHumPatch(value) {
        const next = String(value || '')
        setHumPatch(next)
        try { window.localStorage.setItem('music-hub:humPatch', next) } catch { /* 忽略 */ }
        setNotice(next === '' ? '哼唱主奏乐器：跟随默认' : '哼唱主奏乐器：' + next)
      }

      function humPatches() {
        return patchList.filter((item) => ['lead', 'air', 'pluck'].includes(String(item.family)))
      }

      function humPatchLabel() {
        const found = humPatches().find((item) => item.id === humPatch)
        return found === undefined ? '默认（现代锯齿主音）' : String(found.labelZh || found.label)
      }

      function pickInput(deviceId) {
        const next = String(deviceId || '')
        setInputDevice(next)
        try { window.localStorage.setItem('music-hub:input', next) } catch { /* 忽略 */ }
        const picked = inputs.find((device) => String(device.deviceId) === next)
        setNotice(picked === undefined ? '已改用系统默认输入' : '输入通道改成：' + inputLabel(picked))
      }

      function audioConstraints() {
        const base = {
          echoCancellation: rawInput !== true,
          noiseSuppression: rawInput !== true,
          autoGainControl: rawInput !== true,
        }
        if (inputDevice !== '') base.deviceId = { exact: inputDevice }
        return base
      }

      function testInput() {
        const devices = typeof navigator !== 'undefined' && navigator !== null && navigator.mediaDevices ? navigator.mediaDevices : null
        if (devices === null || typeof devices.getUserMedia !== 'function') { setError('这个环境拿不到麦克风'); return }
        setError('')
        setInputNote('正在开 3 秒试音……对着麦克风说话/哼一声')
        devices.getUserMedia({ audio: audioConstraints() }).then((stream) => {
          startMeter(stream)
          const track = stream.getAudioTracks()[0]
          const settings = track !== undefined && typeof track.getSettings === 'function' ? track.getSettings() : {}
          refreshInputs()
          setTimeout(() => {
            stopMeter()
            try { stream.getTracks().forEach((item) => item.stop()) } catch { /* 忽略 */ }
            setInputNote('试音结束 · 实际使用：' + (String(settings.deviceId || '') === '' ? '默认设备' : inputLabel(inputs.find((item) => String(item.deviceId) === String(settings.deviceId)) || { label: '设备 ' + String(settings.deviceId).slice(0, 6) })) + (settings.sampleRate ? ' · ' + String(settings.sampleRate) + ' Hz' : ''))
          }, 3000)
        }).catch((error) => {
          setInputNote('打不开这个输入：' + String(error && error.message ? error.message : error))
        })
      }

      function startMeter(stream) {
        const Ctx = typeof window !== 'undefined' && window !== null ? (window.AudioContext || window.webkitAudioContext) : null
        if (typeof Ctx !== 'function') return
        try {
          const ctx = new Ctx()
          const source = ctx.createMediaStreamSource(stream)
          const analyser = ctx.createAnalyser()
          analyser.fftSize = 1024
          source.connect(analyser)
          const data = new Uint8Array(analyser.fftSize)
          const startedAt = Date.now()
          const tick = () => {
            analyser.getByteTimeDomainData(data)
            let sum = 0
            for (let index = 0; index < data.length; index += 1) {
              const value = (data[index] - 128) / 128
              sum += value * value
            }
            setLevel(meterLevel(Math.sqrt(sum / data.length)))
            setRecSecs(Math.round((Date.now() - startedAt) / 1000))
            if (meterRef.current !== null) meterRef.current.raf = requestAnimationFrame(tick)
          }
          meterRef.current = { ctx, raf: requestAnimationFrame(tick) }
          setRecSecs(0)
          setLevel(0)
        } catch { /* 电平表失败不影响录音本身 */ }
      }

      function stopMeter() {
        const meter = meterRef.current
        meterRef.current = null
        setLevel(0)
        setRecSecs(0)
        if (meter === null) return
        cancelAnimationFrame(meter.raf)
        try { meter.ctx.close() } catch { /* 忽略 */ }
      }

      function levelMeter() {
        const segments = 16
        const lit = Math.round(level * segments)
        return div('mwb-meter', {
          key: 'meter',
          role: 'meter',
          'aria-label': '麦克风输入电平',
          'aria-valuemin': '0',
          'aria-valuemax': '100',
          'aria-valuenow': String(Math.round(level * 100)),
          'aria-valuetext': '输入电平 ' + String(Math.round(level * 100)) + '%',
        }, [
          div('mwb-meter-segs', { key: 'segs' }, Array.from({ length: segments }, (unused, index) => span(
            'mwb-meter-seg' + (index < lit ? ' is-on' : '') + (index >= segments - 3 ? ' is-hot' : ''),
            { key: 'seg' + String(index) },
          ))),
          span('mwb-meter-time', { key: 't', 'aria-live': 'polite' }, '● 录制中 ' + formatClock(recSecs)),
        ])
      }

      function startRecording() {
        setError('')
        const devices = typeof navigator !== 'undefined' && navigator !== null && navigator.mediaDevices ? navigator.mediaDevices : null
        if (devices === null || typeof devices.getUserMedia !== 'function') { setError('这个环境拿不到麦克风（需要 https 或 localhost）'); return }
        if (typeof MediaRecorder !== 'function') { setError('这个浏览器不支持 MediaRecorder'); return }
        devices.getUserMedia({ audio: audioConstraints() }).then((stream) => {
          const usedTrack = stream.getAudioTracks()[0]
          const usedSettings = usedTrack !== undefined && typeof usedTrack.getSettings === 'function' ? usedTrack.getSettings() : {}
          if (inputDevice !== '' && String(usedSettings.deviceId || '') !== '' && String(usedSettings.deviceId) !== inputDevice) {
            setNotice('浏览器没给到选中的设备，已退回：' + String(usedSettings.deviceId).slice(0, 6))
          }
          refreshInputs()
          const chunks = []
          const recorder = new MediaRecorder(stream)
          const autoStop = setTimeout(() => {
            try { recorder.stop() } catch { /* 忽略 */ }
          }, 30000)
          recorder.ondataavailable = (event) => { if (event.data && event.data.size > 0) chunks.push(event.data) }
          recorder.onstop = () => {
            clearTimeout(autoStop)
            stopMeter()
            stream.getTracks().forEach((track) => { try { track.stop() } catch { /* 忽略 */ } })
            const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' })
            blob.arrayBuffer()
              .then((buffer) => fetch('/music-hub/upload?kind=hum&ext=webm', {
                method: 'POST',
                headers: { 'content-type': 'application/octet-stream' },
                body: buffer,
              }))
              .then((response) => (response.ok ? response.json() : null))
              .then((payload) => {
                if (payload !== null && payload !== undefined && payload.ok === true) {
                  setVoicePath(String(payload.wav))
                  setNotice('录音已转成 wav：' + String(payload.rel) + '（' + String(payload.seconds || '?') + ' 秒），可以点「分析声纹」了')
                } else {
                  setError('上传失败：' + String(payload && payload.error ? payload.error : '接口没返回'))
                }
              })
              .catch(() => setError('上传失败：网络或接口不可用'))
          }
          recorder.start()
          recorderRef.current = recorder
          startMeter(stream)
          setRecording(true)
        }).catch((error) => {
          setError('拿不到麦克风：' + String(error && error.message ? error.message : error))
        })
      }

      function stopRecording() {
        const recorder = recorderRef.current
        recorderRef.current = null
        setRecording(false)
        if (recorder === null || recorder === undefined) return
        try { recorder.stop() } catch { /* 忽略 */ }
      }

      function togglePlay() {
        const audio = audioRef.current
        if (audio === null || audio === undefined) return
        if (audio.paused === true) {
          const started = audio.play()
          if (started !== undefined && started !== null && typeof started.then === 'function') {
            started.then(() => setPlaying(true)).catch(() => { setPlaying(false); setError('浏览器拦了自动播放，手动点一下播放键') })
          } else { setPlaying(true) }
        } else {
          audio.pause()
          setPlaying(false)
        }
      }

      useEffect(() => {
        if (metronome !== true) return undefined
        const tempo = Number(shellPlan.bpm) > 0 ? Number(shellPlan.bpm) : 108
        const meterId = (shellPlan.meter && shellPlan.meter.id) || '4/4'
        const looped = loopOn === true ? loopRangeSeconds({ from: loopFrom, to: loopTo }, tempo, meterId) : null
        const bars = looped !== null && looped.ok === true ? Math.max(1, Number(loopTo) - Number(loopFrom) + 1) : 1
        const gap = looped !== null && looped.ok === true ? 1 : 0
        const src = '/music-hub/click?bpm=' + encodeURIComponent(String(tempo)) + '&meter=' + encodeURIComponent(meterId) + '&bars=' + String(bars) + '&gap=' + String(gap)
        let audio = null
        // 防抖：循环小节是输入框，每敲一个字符都重建音频会听见"咔"的一声
        const timer = setTimeout(() => {
          try {
            audio = new Audio(src)
            audio.loop = true
            audio.volume = 0.6
            const played = audio.play()
            if (played !== undefined && played !== null && typeof played.catch === 'function') {
              played.catch(() => setNotice('节拍器被浏览器拦了自动播放，点一下页面再试'))
            }
          } catch {
            audio = null
            setNotice('这个环境不支持音频播放，节拍器不可用')
          }
        }, 350)
        return () => {
          clearTimeout(timer)
          if (audio === null) return
          try { audio.pause() } catch { /* 忽略 */ }
          try { audio.src = '' } catch { /* 忽略 */ }
        }
      }, [metronome, shellPlan.bpm, loopOn, loopFrom, loopTo])

      const transport = div('mwb-transport', { key: 'transport' }, [
        h('button', { key: 'play', type: 'button', className: 'mwb-play', 'aria-label': '走带（示意，不播放音频）', title: '走带（示意）' }, '▶'),
        div('', { key: 'nm' }, [
          div('mwb-transport-name', { key: 'n' }, current === null ? '未打开工程' : String(shellPlan.title || current.slug)),
          div('mwb-transport-sub', { key: 's' }, current === null ? '先生成蓝图' : String(current.slug) + ' · ' + String(shellSpec.genreLabel || shellSpec.genreId || 'pop')),
        ]),
        ...transportReadouts.map(([label, value]) => readoutCell(label, value)),
        h('button', {
          key: 'metronome',
          type: 'button',
          className: 'mwb-toggle' + (metronome === true ? ' is-on' : ''),
          'aria-pressed': metronome === true ? 'true' : 'false',
          title: '按 BPM 打拍子',
          onClick: () => setMetronome(metronome !== true),
        }, '节拍器'),
        h('button', {
          key: 'clickpreview',
          type: 'button',
          className: 'mwb-toggle',
          title: '试听两小节点击音',
          onClick: () => {
            try {
              const tempo = Number(shellPlan.bpm) > 0 ? Number(shellPlan.bpm) : 108
              const meterId = (shellPlan.meter && shellPlan.meter.id) || '4/4'
              const preview = new Audio('/music-hub/click?bpm=' + encodeURIComponent(String(tempo)) + '&meter=' + encodeURIComponent(meterId) + '&bars=2')
              preview.volume = 0.7
              preview.play().catch(() => setNotice('试听被浏览器拦了，先点一下页面'))
            } catch { setNotice('这个环境不支持音频播放') }
          },
        }, '试听节拍'),
        h('button', {
          key: 'loop',
          type: 'button',
          className: 'mwb-toggle' + (loopOn === true ? ' is-on' : ''),
          'aria-pressed': loopOn === true ? 'true' : 'false',
          title: '按小节循环试听',
          onClick: () => setLoopOn(loopOn !== true),
        }, '循环'),
        loopOn === true ? span('mwb-loop-range', { key: 'looprange' }, [
          h('input', { key: 'from', className: 'mwb-loop-input', value: loopFrom, 'aria-label': '循环起点小节', onChange: (event) => setLoopFrom(event.target.value) }),
          span('mwb-loop-dash', { key: 'dash' }, '–'),
          h('input', { key: 'to', className: 'mwb-loop-input', value: loopTo, 'aria-label': '循环终点小节', onChange: (event) => setLoopTo(event.target.value) }),
        ]) : null,
        simpleMode === true ? null : h('button', {
          key: 'projmenu',
          type: 'button',
          className: 'mwb-toolbar-toggle',
          'aria-expanded': projectMenu === true ? 'true' : 'false',
          'aria-controls': 'mwb-project-menu',
          onClick: () => setProjectMenu(projectMenu !== true),
        }, projectMenu === true ? '工程 ▴' : '工程 ▾'),
      ])

      const nav = h('nav', { key: 'nav', className: 'mwb-nav', role: 'tablist', 'aria-label': '工作台分区' }, tabs.map((entry) =>
        h('button', {
          key: entry.id,
          type: 'button',
          role: 'tab',
          id: 'mwb-tab-' + entry.id,
          'aria-selected': tab === entry.id ? 'true' : 'false',
          'aria-controls': 'mwb-panel-' + entry.id,
          className: 'mwb-navitem',
          onClick: () => setTab(entry.id),
        }, [span('mwb-navdot', { key: 'd' }), entry.label])))

      const trackRows = composition === null || composition.patches === undefined
        ? []
        : Object.entries(composition.patches).map(([stem, patchId], index) => {
          const patch = catalog !== null && Array.isArray(catalog.patches) ? catalog.patches.find((entry) => entry.id === patchId) : null
          const level = 30 + ((index * 17) % 55)
          return div('mwb-track', { key: 'tr-' + stem }, [
            div('mwb-track-head', { key: 'h' }, [
              span('', { key: 'n' }, String(stem)),
              span('mwb-track-patch', { key: 'p' }, patch === null ? String(patchId) : String(patch.label || patchId)),
            ]),
            div('mwb-meter', { key: 'm', role: 'img', 'aria-label': String(stem) + ' 电平示意 ' + String(level) + '%' }, [
              div('mwb-meter-fill', { key: 'f', style: { width: String(level) + '%' } }),
            ]),
          ])
        })

      // 选中的产物决定底部播放条放哪一段；rail 也要用它标选中态，所以在 rail 之前算
      const wavNames = artifacts !== null && artifacts !== undefined && artifacts.exists === true && Array.isArray(artifacts.files)
        ? artifacts.files.filter((file) => /\.wav$/i.test(String(file && file.name))).map((file) => String(file.name))
        : []
      const mixName = selectedFile !== '' && wavNames.includes(selectedFile) ? selectedFile : (wavNames.length > 0 ? wavNames[0] : '')
      const planSections = current !== null && current.project && current.project.plan && Array.isArray(current.project.plan.sections) ? current.project.plan.sections : []
      const planHasVocal = planSections.some((section) => section !== null && section !== undefined && section.instrumental !== true)

      const rail = div('aside', { key: 'rail', className: 'mwb-rail', 'aria-label': '产物与轨道' }, [
        div('mwb-rail-title', { key: 'pt' }, '产物'),
        artifacts === null || artifacts.exists !== true
          ? div('', { key: 'pe-block' }, [
            div('mwb-note', { key: 'pe' }, current === null ? '还没有工程：先点「生成一首歌」，或直接打开一个已有工程' : '这个工程还没有产物：点「生成一首歌」'),
            current !== null || projects.length === 0 ? null : div('mwb-recent', { key: 'recent' }, projects.slice(0, 3).map((entry) => h('button', {
              key: 'open-' + String(entry.slug),
              type: 'button',
              className: 'mwb-recent-item',
              title: '打开工程 ' + String(entry.slug),
              onClick: () => openProject(String(entry.slug)),
            }, String(entry.slug)))),
          ])
          : div('', { key: 'pb' }, [
            div('mwb-note mwb-path', { key: 'dir' }, String(artifacts.dir || '')),
            ...(Array.isArray(artifacts.files) ? artifacts.files : []).filter((file) => /\.wav$/i.test(file.name)).slice(0, 3).map((file) => div('mwb-artifact-row' + (mixName === String(file.name) ? ' is-selected' : ''), { key: 'ar-' + file.name }, [
              h('button', {
                key: 'pick',
                type: 'button',
                className: 'mwb-artifact-pick',
                'aria-pressed': mixName === String(file.name),
                'aria-label': '选中产物 ' + String(file.name) + '，用底部播放条试听',
                title: '点一下：底部播放条换成这一段',
                onClick: () => selectArtifact(String(file.name)),
              }, [
                span('mwb-artifact-pick-dot', { key: 'd', 'aria-hidden': 'true' }, mixName === String(file.name) ? '●' : '○'),
                span('mwb-artifact-name', { key: 'n' }, String(file.name) + ' · ' + String(Math.max(1, Math.round(file.bytes / 1024))) + 'KB'),
                file.mtimeMs === undefined ? null : span('mwb-note', { key: 'mt' }, '生成 ' + stampOf(file.mtimeMs)),
              ]),
              // 只有当前选中的那一条给播放器；其余 wav 收成一行，右栏才装得下下面的 take 操作
              mixName === String(file.name)
                ? h('audio', { key: 'a', className: 'mwb-audio is-artifact', controls: true, preload: 'none', src: buildAudioUrl(current.slug, projectDirNow(), String(file.name)), 'aria-label': '试听 ' + String(file.name) })
                : null,
            ])),
            ...(Array.isArray(artifacts.files) ? artifacts.files : []).filter((file) => /\.wav$/i.test(file.name) === false).slice(0, 4).map((file) => span('mwb-artifact', { key: 'f-' + file.name }, String(file.name) + ' · ' + String(Math.max(1, Math.round(file.bytes / 1024))) + 'KB')),
          ]),
        div('mwb-row', { key: 'pr' }, [button('刷新产物', loadArtifacts, { small: true, ghost: true, disabled: current === null })]),

        // 来源核对：这条产物到底是不是"我哼唱之后"生成的
        (() => {
          const picked = clips.find((clip) => String(clip.wav || '') === voicePath.trim())
          const humMs = picked === undefined ? 0 : Date.parse(String(picked.createdAt || ''))
          const target = artifacts !== null && artifacts.exists === true && Array.isArray(artifacts.files)
            ? artifacts.files.find((file) => String(file.name) === mixName)
            : undefined
          const verdict = provenanceOf(target === undefined ? 0 : target.mtimeMs, humMs)
          if (verdict.verdict === 'unknown') return null
          return div('mwb-trace-card', { key: 'prov' }, [
            div('mwb-cardtitle', { key: 't' }, '来源核对'),
            span('mwb-note ' + (verdict.verdict === 'before' ? 'is-error' : 'is-ok'), { key: 'v', role: 'status' }, verdict.text),
            picked === undefined
              ? null
              : span('mwb-note', { key: 'h' }, '对照片段：' + String(picked.rel).split('/').pop() + '（' + stampOf(humMs) + '）'),
            artifacts !== null && artifacts.exists === true && Array.isArray(artifacts.files) && artifacts.files.some((file) => String(file.name) === 'stems/melody.wav')
              ? div('', { key: 'mel' }, [
                span('mwb-note', { key: 't' }, '你哼的那条旋律线（纯旋律轨，方便和哼唱对比）'),
                h('audio', {
                  key: 'a',
                  className: 'mwb-audio is-clip',
                  controls: true,
                  preload: 'none',
                  src: buildAudioUrl(current === null ? '' : current.slug, projectDirNow(), 'stems/melody.wav'),
                  'aria-label': '试听旋律分轨',
                }),
              ])
              : null,
          ])
        })(),

        // 每次生成都是独立片段：列出所有 take，各自能播
        current === null || Array.isArray(current.project.takes) !== true || current.project.takes.length === 0
          ? null
          : div('mwb-trace-card', { key: 'takes' }, [
            div('mwb-row', { key: 'hd' }, [
              span('mwb-cardtitle', { key: 't' }, '生成的片段 · ' + String(current.project.takes.length)),
              takePlaying === '' ? null : span('mwb-note', { key: 'np', role: 'status' }, '正在放 ' + String(takePlaying)),
              takePlaying === '' ? null : button('⏹ 停止播放', stopTake, { small: true, danger: true }),
            ]),
            ...current.project.takes.slice().reverse().map((take) => div('mwb-take-row', { key: String(take.id) }, [
              div('mwb-row', { key: 'hdr' }, [
                span('mwb-take-id', { key: 'i' }, String(take.id)),
                span('mwb-note', { key: 'm' }, stampOf(Date.parse(String(take.createdAt || ''))) + (take.loudness && take.loudness.integrated !== undefined ? ' · ' + String(take.loudness.integrated) + ' LUFS' : '') + (take.seed !== null && take.seed !== undefined ? ' · 种子 ' + String(take.seed) : '')),
                div('mwb-take-ops', { key: 'ops', role: 'group', 'aria-label': String(take.id) + ' 的操作' }, [
                  button(takePlaying === String(take.id) ? '⏸ 停止' : '▶ 试听', () => toggleTake(take), { small: true, disabled: busy !== '' }),
                  button(compareA === String(take.id) ? 'A ✓' : '设为 A', () => setCompareA(String(take.id)), { small: true, ghost: true, disabled: busy !== '' }),
                  button(compareA === String(take.id) ? 'A ✓' : '设为 A', () => setCompareA(String(take.id)), { small: true, ghost: true, disabled: busy !== '' }),
                  button(compareB === String(take.id) ? 'B ✓' : '设为 B', () => setCompareB(String(take.id)), { small: true, ghost: true, disabled: busy !== '' }),
                  button('设为当前', () => takeAction({ takeAction: 'promote', id: String(take.id) }, '设为当前'), { small: true, disabled: busy !== '' }),
                  button('删除', () => takeAction({ takeAction: 'remove', id: String(take.id) }, '删除片段'), { small: true, danger: true, disabled: busy !== '' }),
                ]),
              ]),
              takePlaying === String(take.id) ? span('mwb-note', { key: 'ps' }, '正在放 ' + String(take.id) + '（再点一次停）') : null,
            ])),
            compareA === '' || compareB === ''
              ? span('mwb-note', { key: 'cmp-hint' }, '把两条片段分别设成 A / B，就能在同一进度上对比：')
              : div('mwb-compare', { key: 'compare' }, [
                div('mwb-row', { key: 'row' }, [
                  button('听 A · ' + compareA, () => switchCompare('A'), { small: true, primary: compareSide === 'A', disabled: busy !== '' }),
                  button('听 B · ' + compareB, () => switchCompare('B'), { small: true, primary: compareSide === 'B', disabled: busy !== '' }),
                  span('mwb-note', { key: 'pos' }, '切换时保留进度；' + (comparePlaying === true ? '继续播放' : '从当前位置继续')),
                ]),
                h('audio', {
                  key: 'cmp-audio',
                  ref: compareRef,
                  className: 'mwb-audio is-clip',
                  controls: true,
                  preload: 'none',
                  src: buildAudioUrl(current.slug, projectDirNow(), String((current.project.takes.find((take) => String(take.id) === (compareSide === 'A' ? compareA : compareB)) || {}).audioPath || 'mix.wav')),
                  'aria-label': 'A/B 对比试听',
                  onPlay: () => setComparePlaying(true),
                  onPause: () => setComparePlaying(false),
                  onEnded: () => setComparePlaying(false),
                }),
              ]),
          ]),

        // 生产记录：阶段 / 时间 / 参数
        current === null || Array.isArray(current.project.trace) !== true || current.project.trace.length === 0
          ? null
          : div('mwb-trace-card', { key: 'trace' }, [
            div('mwb-cardtitle', { key: 't' }, '生产记录 · ' + String(current.project.trace.length)),
            ...current.project.trace.slice(-8).reverse().map((entry, index) => div('mwb-trace-row', { key: 'tr' + String(index) }, [
              span('mwb-trace-stage', { key: 's' }, String(entry.stage || '?')),
              span('mwb-trace-time', { key: 'a' }, stampOf(Date.parse(String(entry.at || '')))),
              span('mwb-note', { key: 'p' }, [
                entry.stage === 'plan' ? String(entry.bpm || '?') + ' BPM ' + String(entry.key && entry.key.name ? entry.key.name : (entry.key || '')) + ' · ' + String(entry.sections || '?') + ' 段' : '',
                entry.stage === 'compose' ? String(entry.bpm || '?') + ' BPM ' + String(entry.key && entry.key.name ? entry.key.name : '') + ' · ' + String(entry.seedNotes || 0) + ' 音种子(' + String(entry.seedSections || 'first') + ') · ' + String(entry.warnings || 0) + ' 条建议' : '',
                entry.stage === 'render' ? String(entry.seconds || '?') + ' 秒 · ' + String(entry.sampleRate || '?') + ' Hz · ' + (entry.integrated === null || entry.integrated === undefined ? '?' : String(entry.integrated)) + ' LUFS' : '',
              ].filter((text) => text !== '').join(' · ')),
            ])),
          ]),

        // 微调后重跑
        current === null ? null : div('mwb-trace-card', { key: 'tweak' }, [
          div('mwb-cardtitle', { key: 't' }, '微调后重跑'),
          div('mwb-row', { key: 'r1' }, [
            selectBox(tweakVoicing, setTweakVoicing, [
              { value: '', label: '排列：默认' },
              { value: 'close', label: '排列：close' },
              { value: 'drop2', label: '排列：drop2' },
              { value: 'open', label: '排列：open' },
              { value: 'quartal', label: '排列：quartal' },
            ]),
            selectBox(tweakHumanize, setTweakHumanize, [
              { value: '', label: '律动：默认' },
              { value: 'tight', label: '律动：tight' },
              { value: 'mpc54', label: '律动：mpc54' },
              { value: 'triplet', label: '律动：triplet' },
              { value: 'lazy', label: '律动：lazy' },
            ]),
          ]),
          check(tweakSeed, setTweakSeed, '用当前哼唱作旋律种子'),
          check(tweakDouble, setTweakDouble, '副歌八度叠奏（旋律加高八度层）'),
          check(tweakHarmony, setTweakHarmony, '副歌和声线（调内三度下行，写进对位轨）'),
          div('mwb-row', { key: 'r2' }, [
            selectBox(patchChords, setPatchChords, [{ value: '', label: '和弦音色：默认' }].concat(patchesFor('chords').map((item) => ({ value: item.id, label: item.labelZh || item.label })))),
            selectBox(patchMelody, setPatchMelody, [{ value: '', label: '旋律音色：默认' }].concat(patchesFor('melody').map((item) => ({ value: item.id, label: item.labelZh || item.label })))),
          ]),
          div('mwb-row', { key: 'r3' }, [
            selectBox(patchBass, setPatchBass, [{ value: '', label: '贝斯音色：默认' }].concat(patchesFor('bass').map((item) => ({ value: item.id, label: item.labelZh || item.label })))),
            selectBox(patchDrums, setPatchDrums, [{ value: '', label: '鼓组音色：默认' }].concat(patchesFor('drums').map((item) => ({ value: item.id, label: item.labelZh || item.label })))),
          ]),
          button('换音色重渲染', renderWithPatches, { small: true, ghost: true, disabled: busy !== '' }),
          button(busy === '' ? '按这些参数重跑' : busy, rerunWithTweaks, { small: true, primary: true, disabled: busy !== '' }),
        ]),

        div('mwb-rail-title', { key: 't' }, '轨道 · ' + String(trackRows.length)),
        trackRows.length === 0 ? span('mwb-note', { key: 'e' }, '还没有作曲') : null,
        ...trackRows,
      ])

      const timeline = div('div', { key: 'timeline', className: 'mwb-timeline', role: 'list', 'aria-label': '段落时间轴' }, (
        sectionList.length === 0
          ? [span('mwb-note', { key: 'empty' }, '还没有段落：生成蓝图后这里会出现 Intro / Verse / Chorus 的时间轴')]
          : sectionList.map((section, index) => div('mwb-seg' + ((Number(section.energy) || 0) >= 80 ? ' mwb-seg-energy' : ''), { key: 'seg-' + index, role: 'listitem' }, [
            h('button', {
              key: 'seek',
              type: 'button',
              className: 'mwb-seg-seek',
              title: '从这一段开始试听',
              onClick: () => seekSection(index),
            }, [
              span('mwb-seg-label', { key: 'l' }, String(section.label || section.kind || '段落')),
              span('mwb-seg-bars', { key: 'b' }, String(section.bars) + ' 小节'),
            ]),
            h('button', {
              key: 'del',
              type: 'button',
              className: 'mwb-seg-del',
              'aria-label': '删除段落 ' + String(section.label || section.kind || ''),
              title: '删除这一段',
              disabled: sectionList.length <= 1 || busy !== '' || current === null,
              onClick: () => deleteSection(index),
            }, '✕'),
          ]))
      ))

      useEffect(() => {
        const audio = audioRef.current
        if (audio === null || audio === undefined) return
        try { audio.pause() } catch { /* 忽略 */ }
        try { audio.currentTime = 0 } catch { /* 忽略 */ }
        setPlayhead(0)
        setPlaying(false)
        if (wantPlayRef.current !== true) return
        wantPlayRef.current = false
        let played = null
        try { played = audio.play() } catch { played = null }
        if (played !== null && played !== undefined && typeof played.then === 'function') {
          played.then(() => setPlaying(true)).catch(() => setNotice('自动播放被拦了，点 ▶ 试听'))
        } else {
          setPlaying(true)
        }
      }, [mixName])

      const playerBar = mixName === '' ? null : div('mwb-player', { key: 'player' }, [
        h('audio', {
          key: 'audio',
          ref: audioRef,
          className: 'mwb-player-audio',
          src: buildAudioUrl(current === null ? '' : current.slug, projectDirNow(), mixName),
          preload: 'none',
          hidden: true,
          onLoadedMetadata: (event) => setDuration(Number(event.target.duration) || 0),
          onEnded: () => setPlaying(false),
          onTimeUpdate: (event) => {
            const audio = event.target
            setPlayhead(Number(audio.currentTime) || 0)
            if (loopOn !== true) return
            const range = loopRangeSeconds({ from: loopFrom, to: loopTo }, Number(shellPlan.bpm) || 108, (shellPlan.meter && shellPlan.meter.id) || '4/4')
            if (range.ok === true && audio.currentTime >= range.end) {
              try { audio.currentTime = range.start } catch { /* 忽略 */ }
            }
          },
        }),
        h('button', {
          key: 'play',
          type: 'button',
          className: 'mwb-player-btn',
          'aria-label': playing === true ? '暂停' : '播放',
          onClick: togglePlay,
        }, playing === true ? '⏸' : '▶'),
        span('mwb-player-time', { key: 't' }, formatClock(playhead) + ' / ' + formatClock(duration)),
        span('mwb-player-name', { key: 'n' }, '正在放：' + mixName),
        loopOn === true ? span('mwb-player-loop', { key: 'loop' }, '循环 ' + String(loopFrom) + '–' + String(loopTo) + ' 小节') : null,
      ])

      const stepDone = computeStepDone(current, artifacts)
      const stepItems = [
        { id: 'direction', label: '方向', tab: 'plan' },
        { id: 'plan', label: '蓝图', tab: 'plan' },
        { id: 'compose', label: '作曲', tab: 'compose' },
        { id: 'render', label: '渲染', tab: 'master' },
      ]
      const stepsStrip = simpleMode === true ? null : div('mwb-steps', { key: 'steps', role: 'group', 'aria-label': '制作进度' }, stepItems.map((item, index) => {
        const disabled = current === null && item.id !== 'direction'
        return h('button', {
          key: item.id,
          type: 'button',
          'aria-current': tab === item.tab ? 'step' : undefined,
          className: 'mwb-step' + (stepDone[item.id] === true ? ' is-done' : '') + (tab === item.tab ? ' is-current' : ''),
          disabled,
          title: disabled ? '先生成蓝图' : '跳到「' + item.label + '」',
          onClick: () => setTab(item.tab),
        }, [
          span('mwb-step-index', { key: 'i' }, stepDone[item.id] === true ? '✓' : String(index + 1)),
          span('mwb-step-label', { key: 'l' }, item.label),
        ])
      }))

      const simplePanel = div('mwb-panel mwb-simple', { key: 'simple' }, [
        div('mwb-simple-hero', { key: 'hero' }, [
          div('mwb-simple-title', { key: 't' }, '用一句话做一首歌'),
          div('mwb-simple-sub', { key: 's' }, '写下你想要的感觉，一次跑完蓝图 → 作曲 → 渲染，产出可播放的 mix.wav。'),
          areaBox(simpleDraft, setSimpleDraft, '例如：夜路驾车，霓虹与雨，克制的怀旧，女声，108 BPM', 3, 'simple-draft'),
          div('mwb-simple-row', { key: 'r' }, [
            button(busy === '' ? '生成一首歌' : busy, runSimple, { primary: true, disabled: busy !== '' }),
            span('mwb-note', { key: 'hint' }, busy === '' ? '约 15–25 秒' : '正在：' + busy),
          ]),
          div('mwb-simple-row', { key: 'hum' }, [
            button(recording === true ? '停止录音' : '① 哼一段（3–5 个音）', recording === true ? stopRecording : startRecording, { small: true }),
            recording === true ? levelMeter() : null,
            button('② 用哼唱生成一首歌', humSong, { small: true, disabled: busy !== '' }),
            humResult === null
              ? span('mwb-note', { key: 'h' }, voicePath.trim() === '' ? '录完会自动上传；也可以直接填音频路径' : '已就绪：' + voicePath.trim().split(/[\\/]/).pop())
              : span('mwb-note', { key: 'h2' }, '哼唱识别到 ' + String((humResult.melody || []).length) + ' 个音，平均误差 ' + String(humResult.averageError) + ' 半音'
                + (humResult.detected ? ' · 听着更像 ' + ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'][Number(humResult.detected.tonicPc) || 0] + (humResult.detected.scaleId === 'natural-minor' ? ' 小调' : ' 大调') : '')
                + (humResult.transposeSemitones ? '（整体移 ' + String(humResult.transposeSemitones) + ' 半音保留音程）' : '')
                + (humResult.modeMismatch ? ' · 调式不同（会按工程调吸附）' : '')),
          ]),
          div('mwb-simple-row', { key: 'inst' }, [
            span('mwb-note', { key: 'l' }, '这条旋律由谁演奏：'),
            selectBox(humPatch, pickHumPatch, [{ value: '', label: '乐器：默认（现代锯齿主音）' }].concat(humPatches().map((item) => ({ value: String(item.id), label: String(item.labelZh || item.label) })))),
            span('mwb-note', { key: 'cur' }, '当前：' + humPatchLabel() + '（换乐器只换音色；旋律由你的哼唱种子决定，不会随乐器变）'),
          ]),
          div('mwb-simple-row', { key: 'ace' }, [
            span('mwb-note', { key: 'l' }, 'ACE-Step 真音色（CPU 推理，10 秒约 2–3 分钟）：'),
            selectBox(String(aceSec), (value) => setAceSec(Number(value)), [
              { value: '15', label: '15 秒' },
              { value: '30', label: '30 秒' },
              { value: '60', label: '60 秒' },
            ]),
            button('ACE-Step 出成品', renderAce, { small: true, disabled: busy !== '' }),
          ]),
          current !== null && planHasVocal !== true
            ? div('mwb-simple-note is-error', { key: 'no-vocal', role: 'alert' }, [
              span('', { key: 't' }, '当前结构里没有歌唱段（只有器乐）——你哼的旋律不会被写进歌里。'),
              button('恢复默认结构', () => {
                const specNow = current.project.plan && current.project.plan.spec ? current.project.plan.spec : {}
                run('plan', { slug: current.slug, title: specNow.title, brief: specNow.brief, genre: specNow.genreId, bpm: specNow.bpm, key: specNow.key, dialect: specNow.dialectId === undefined || specNow.dialectId === null ? undefined : specNow.dialectId }, '恢复默认结构').then((result) => { if (result.ok === true) { setNotice('已恢复默认结构（含 Verse / Chorus）；再点「照哼唱作曲」就会把哼唱写进去'); openProject(current.slug) } })
              }, { small: true }),
            ])
            : null,
          inputPanel(),
          clipLibrary(),
          chainNote === '' ? null : div('mwb-simple-note is-done', { key: 'done', role: 'status' }, chainNote),
          notice === '' ? null : div('mwb-simple-note is-done', { key: 'notice', role: 'status' }, notice),
          error === '' ? null : div('mwb-simple-note is-error', { key: 'err', role: 'alert' }, error),
        ]),
        artifacts === null || artifacts.exists !== true
          ? div('mwb-simple-empty', { key: 'empty' }, '还没有产物：写完上面那句话，点「生成一首歌」。')
          : div('mwb-card', { key: 'result' }, [
            div('mwb-cardtitle', { key: 't' }, '产物'),
            ...(Array.isArray(artifacts.files) ? artifacts.files : []).filter((file) => /\.wav$/i.test(String(file.name))).slice(0, 1).map((file) => div('', { key: 'w-' + String(file.name) }, [
              div('mwb-simple-file', { key: 'n' }, String(file.name) + ' · ' + String(Math.max(1, Math.round(Number(file.bytes || 0) / 1024))) + 'KB'),
              h('audio', { key: 'a', className: 'mwb-audio is-artifact', controls: true, preload: 'none', src: buildAudioUrl(current.slug, projectDirNow(), String(file.name)), 'aria-label': '试听 ' + String(file.name) }),
              div('mwb-row', { key: 'acts' }, [
                button('设为母带参考', useAsReference, { small: true }),
                button('去母带', () => setTab('master'), { small: true, ghost: true }),
                button('去交付', () => setTab('deliver'), { small: true, ghost: true }),
              ]),
            ])),
          ]),
      ])

      const rootClass = 'mwb-root'
        + (simpleMode === true ? ' is-simple' : '')
        + (playerBar === null || simpleMode === true ? '' : ' has-player')
      return div(rootClass, {}, [
        h('style', { key: 'style', dangerouslySetInnerHTML: { __html: CSS_TEXT } }),
        transport,
        projectMenu === true && simpleMode !== true
          ? div('mwb-popover', { key: 'projpop', id: 'mwb-project-menu' }, [toolbar])
          : null,
        modeFab,
        simpleMode === true ? null : nav,
        div('main', { key: 'main', className: 'mwb-main' }, [
          header,
        error !== '' ? div('mwb-card', { key: 'error' }, div('mwb-note is-error', { className: 'mwb-note is-error' }, error)) : null,
        notice !== '' && simpleMode !== true ? div('mwb-card', { key: 'notice' }, div('mwb-note', {}, notice)) : null,
        catalogError !== '' ? div('mwb-card', { key: 'cerr' }, div('mwb-note is-warn', {}, catalogError)) : null,
          stepsStrip,
          simpleMode === true ? simplePanel : (panels[tab] || planPanel),
        ]),
        rail,
        simpleMode === true ? null : timeline,
        simpleMode === true ? null : playerBar,
      ])
    }

    function MusicIcon() {
      return h('svg', { viewBox: '0 0 24 24', width: 18, height: 18, fill: 'none', 'aria-hidden': 'true' }, [
        h('path', { key: 'a', d: 'M9 18V6l10-2v12', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' }),
        h('circle', { key: 'b', cx: 6.5, cy: 18, r: 2.5, stroke: 'currentColor', strokeWidth: 1.6 }),
        h('circle', { key: 'c', cx: 16.5, cy: 16, r: 2.5, stroke: 'currentColor', strokeWidth: 1.6 }),
      ])
    }

    function apply(ctx) {
      try {
        ctx.effect(function () {
          return ctx.slots.inject('sidebar.panellist', function () {
            return ctx.slots.register({ name: 'sidebar.panellist', id: PANEL_ID, order: 78, label: function () { return 'Music' } }, MusicIcon)
          })
        }, 'ai-music-workbench: sidebar entry')
      } catch (error) { void error }
      try {
        ctx.effect(function () {
          return ctx.slots.inject('main', function () {
            const PanelSafe = function PanelSafe(props) { return h(MwbBoundary, {}, h(Panel, props)) }
            return ctx.slots.register({ name: 'main', key: PANEL_ID }, PanelSafe)
          })
        }, 'ai-music-workbench: main panel')
      } catch (error) { void error }
    }

    return { inject: ['slots'], apply: apply, __internals: {
        scoreImage, Panel: Panel, runSongChain: runSongChain, projectDirOfCurrent: projectDirOfCurrent, projectRootOf: projectRootOf, buildPlanOverride: buildPlanOverride, computeStepDone: computeStepDone, keyToScaleTonic: keyToScaleTonic, meterLevel: meterLevel, stampOf: stampOf, freshVariantSeed: freshVariantSeed, relativeOf: relativeOf, provenanceOf: provenanceOf, loopRangeSeconds: loopRangeSeconds, sectionStartSeconds: sectionStartSeconds, buildArtifactsUrl: buildArtifactsUrl, buildAudioUrl: buildAudioUrl } }
  },
})
