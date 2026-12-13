window.__ModuleLoader__.load({
  id: 'dsh-ai-music-workbench',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useCallback } = React

    const PANEL_ID = 'ai-music-workbench'

    const CSS_TEXT = [
  ':root{--mwb-accent:var(--dsw-alias-brand-primary,#e0a44a);--mwb-ink:var(--dsw-alias-label-primary,#f2efe9);--mwb-ink-2:var(--dsw-alias-label-secondary,#a8a49c);--mwb-line:var(--dsw-alias-border-l1,#2e2b27);--mwb-panel:var(--dsw-alias-bg-layer-1,#171614);--mwb-panel-2:var(--dsw-alias-bg-layer-2,#1e1c19);--mwb-radius:10px;--mwb-gap:12px}',
  '.mwb-root{display:grid;grid-template-columns:auto minmax(0,1fr) 200px;grid-template-rows:auto auto minmax(0,1fr) auto auto;gap:var(--mwb-gap);padding:16px 16px 20px;background:var(--mwb-panel);color:var(--mwb-ink);width:100%;height:100%;min-height:100%;min-height:100dvh;max-width:none;margin:0;box-sizing:border-box;align-content:stretch}',
  '.mwb-transport{grid-row:1;grid-column:1/-1;position:relative;display:flex;flex-wrap:nowrap;align-items:center;gap:10px;padding:6px 12px;min-height:48px;border:1px solid var(--mwb-line);border-radius:var(--mwb-radius);background:linear-gradient(180deg,var(--mwb-panel-2),var(--mwb-panel))}',
  '.mwb-transport-name{font-size:13px;font-weight:600;letter-spacing:.01em}',
  '.mwb-transport-sub{font-size:12px;color:var(--mwb-ink-2)}',
  '.mwb-readout{display:flex;flex-direction:column;gap:2px;min-width:56px}',
  '.mwb-transport-id{display:flex;flex-direction:column;gap:1px;min-width:0}',
  '.mwb-transport-spacer{flex:1 1 auto}',
  '.mwb-readouts{display:flex;align-items:center;gap:14px;flex-wrap:nowrap}',
  '.mwb-readout{min-width:0;gap:0}',
  '.mwb-readout-label{font-size:10px;letter-spacing:.06em}',
  '.mwb-readout-value{font-size:13px}',
  '.mwb-transport.is-minimal{min-height:44px}',
  '.mwb-readout{border:0;background:transparent;padding:2px 6px;border-radius:6px;font:inherit;color:inherit;cursor:default;text-align:left}',
  '.mwb-readout.is-clickable{cursor:pointer;pointer-events:auto}',
  '.mwb-readout.is-clickable:hover{background:var(--mwb-panel-2);outline:1px solid var(--mwb-line)}',
  '.mwb-readout.is-clickable:focus-visible{outline:2px solid var(--mwb-accent);outline-offset:1px}',
  '.mwb-readout.is-editing{gap:2px}',
  '.mwb-readout-input{width:88px;font:inherit;font-size:13px;padding:3px 6px;border:1px solid var(--mwb-accent);border-radius:6px;background:var(--mwb-panel);color:var(--mwb-ink)}',
  '.mwb-toggle{appearance:none;border:1px solid var(--mwb-line);background:var(--mwb-panel-2);color:var(--mwb-ink-2);font:inherit;font-size:12px;padding:6px 10px;border-radius:8px;cursor:pointer;min-height:32px;white-space:nowrap}',
  '.mwb-toggle:hover{border-color:var(--mwb-accent);color:var(--mwb-ink)}',
  '.mwb-toggle.is-on{border-color:var(--mwb-accent);color:var(--mwb-accent);background:var(--mwb-panel)}',
  '.mwb-toggle:focus-visible{outline:2px solid var(--mwb-accent);outline-offset:2px}',
  '.mwb-loop-range{display:flex;align-items:center;gap:6px}',
  '.mwb-loop-input{width:64px;font:inherit;font-size:12px;padding:4px 6px;border:1px solid var(--mwb-line);border-radius:6px;background:var(--mwb-panel);color:var(--mwb-ink)}',
  '.mwb-popover{position:absolute;top:100%;right:8px;z-index:40;width:min(520px,92vw);display:flex;flex-direction:column;gap:8px;padding:12px;border:1px solid var(--mwb-line);border-radius:10px;background:var(--mwb-panel);box-shadow:0 12px 32px rgba(0,0,0,.38)}',

  '.mwb-readout-label{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--mwb-ink-2)}',
  '.mwb-readout-value{font-size:14px;font-weight:600;font-variant-numeric:tabular-nums;color:var(--mwb-ink)}',
  '.mwb-play{width:36px;height:36px;border-radius:50%;border:1px solid var(--mwb-line);background:var(--mwb-panel-2);color:var(--mwb-accent);font-size:14px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}',
  '.mwb-play:hover{border-color:var(--mwb-accent)}',
  '.mwb-play:focus-visible{outline:2px solid var(--mwb-accent);outline-offset:2px}',
  '.mwb-nav{grid-row:3;display:flex;flex-direction:column;gap:4px;padding:8px;border:1px solid var(--mwb-line);border-radius:var(--mwb-radius);background:var(--mwb-panel-2);align-self:start}',
  '.mwb-navitem{appearance:none;border:0;background:transparent;color:var(--mwb-ink-2);font:inherit;font-size:12px;text-align:left;padding:8px 12px;border-radius:8px;cursor:pointer;display:flex;align-items:center;gap:8px;min-height:36px;white-space:nowrap}',
  '.mwb-navitem:hover{background:var(--mwb-panel);color:var(--mwb-ink)}',
  '.mwb-navitem[aria-selected=\"true\"]{background:var(--mwb-panel);color:var(--mwb-ink);box-shadow:inset 2px 0 0 var(--mwb-accent)}',
  '.mwb-navitem:focus-visible{outline:2px solid var(--mwb-accent);outline-offset:-2px}',
  '.mwb-navdot{width:6px;height:6px;border-radius:50%;background:var(--mwb-ink-2);flex:0 0 auto}',
  '.mwb-navitem[aria-selected=\"true\"] .mwb-navdot{background:var(--mwb-accent)}',
  '.mwb-root.is-simple{grid-template-columns:minmax(0,1fr) 260px}',
  '.mwb-root.is-simple .mwb-nav{display:none}',
  '.mwb-path{word-break:break-all;font-family:ui-monospace,monospace;font-size:11px;line-height:1.5}',
  '.mwb-artifact-row{display:flex;flex-direction:column;gap:4px;padding:6px 0;border-bottom:1px dashed var(--mwb-line)}',
  '.mwb-artifact-name{font-size:12px;color:var(--mwb-ink)}',
  '.mwb-audio.is-artifact{height:32px;width:100%}',
  '.mwb-artifact{display:block;font-size:12px;color:var(--mwb-ink);padding:2px 0;border-bottom:1px dashed var(--mwb-line)}',
  '.mwb-clip-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}',
  '.mwb-clip{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px;border:1px solid var(--mwb-line);border-radius:8px;background:var(--mwb-panel)}',
  '.mwb-clip-meta{font-size:12px;color:var(--mwb-ink-2);min-width:140px}',
  '.mwb-audio.is-clip{flex:1 1 160px}',
  '.mwb-bar{height:4px;border-radius:2px;background:var(--mwb-panel-2);overflow:hidden}',
  '.mwb-bar-fill{height:100%;width:40%;background:var(--mwb-accent);animation:mwb-slide 1.1s ease-in-out infinite}',
  '@keyframes mwb-slide{0%{transform:translateX(-100%)}100%{transform:translateX(250%)}}',
  '@media (prefers-reduced-motion: reduce){.mwb-bar-fill{animation:none;width:100%}}',
  '.mwb-rec{display:flex;flex-direction:column;gap:6px;padding:8px;border:1px solid var(--mwb-line);border-radius:8px;background:var(--mwb-panel)}',
  '.mwb-rec.is-live{border-color:#d9534f}',
  '.mwb-rec-head{display:flex;align-items:center;gap:8px}',
  '.mwb-rec-dot{width:8px;height:8px;border-radius:50%;background:var(--mwb-ink-2)}',
  '.mwb-rec.is-live .mwb-rec-dot{background:#d9534f;animation:mwb-pulse 1s ease-in-out infinite}',
  '@keyframes mwb-pulse{0%,100%{opacity:1}50%{opacity:.35}}',
  '.mwb-rec-text{font-size:12px;font-family:ui-monospace,monospace}',
  '.mwb-rec-track{height:4px;border-radius:2px;background:var(--mwb-panel-2);overflow:hidden}',
  '.mwb-rec-fill{height:100%;background:var(--mwb-accent);transition:width .1s linear}',
  '.mwb-rec-meter{height:8px;border-radius:4px;background:var(--mwb-panel-2);overflow:hidden}',
  '.mwb-rec-level{height:100%;background:#4caf50;transition:width .08s linear}',
  '@media (prefers-reduced-motion: reduce){.mwb-rec.is-live .mwb-rec-dot{animation:none}}',
  '.mwb-simple{display:flex;flex-direction:column;gap:12px;max-width:820px}',
  '.mwb-simple .mwb-brief{min-height:120px;font-size:16px}',
  '.mwb-main{grid-row:3;min-width:0;min-height:0;display:flex;flex-direction:column;gap:12px;overflow:auto;padding-right:4px}',
  '.mwb-rail{grid-row:3;display:flex;flex-direction:column;gap:8px;padding:12px;border:1px solid var(--mwb-line);border-radius:var(--mwb-radius);background:var(--mwb-panel-2);align-self:start}',
  '.mwb-rail-title{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--mwb-ink-2)}',
  '.mwb-track{display:flex;flex-direction:column;gap:4px}',
  '.mwb-track-head{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-size:12px;color:var(--mwb-ink)}',
  '.mwb-track-patch{font-size:12px;color:var(--mwb-ink-2);font-variant-numeric:tabular-nums}',
  '.mwb-meter{height:4px;border-radius:2px;background:var(--mwb-panel);overflow:hidden}',
  '.mwb-meter-fill{height:100%;background:var(--mwb-accent);opacity:.75;border-radius:2px}',
  '.mwb-chords{display:flex;flex-wrap:wrap;gap:4px;max-height:72px;overflow:auto}',
  '.mwb-chord{display:flex;flex-direction:column;gap:2px;padding:4px 8px;border:1px solid var(--mwb-line);border-radius:6px;background:var(--mwb-panel);font-size:12px;line-height:1.2}',
  '.mwb-chord.is-now{border-color:var(--mwb-accent);background:var(--mwb-panel-2);box-shadow:0 0 0 1px var(--mwb-accent) inset}',
  '.mwb-chord-roman{font-size:10px;color:var(--mwb-ink-2)}',
  '.mwb-visuals-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px}',
  '.mwb-mini{display:flex;flex-direction:column;gap:4px;padding:8px;border:1px solid var(--mwb-line);border-radius:8px;background:var(--mwb-panel)}',
  '.mwb-mini-title{font-size:12px;color:var(--mwb-ink-2)}',
  '.mwb-mini-svg{width:100%;height:40px}',
  '.mwb-mini-bar{fill:var(--mwb-accent);opacity:.55}',
  '.mwb-mini-line{fill:none;stroke:var(--mwb-accent);stroke-width:1.2}',
  '.mwb-mini-target{stroke:var(--mwb-ink-2);stroke-width:.6;stroke-dasharray:2 2}',
  '.mwb-mini-note{font-size:12px;color:var(--mwb-ink)}',
  '.mwb-align{display:flex;flex-wrap:wrap;gap:6px}',
  '.mwb-align-item{font-size:12px;padding:2px 8px;border-radius:999px;border:1px solid var(--mwb-line);color:var(--mwb-ink-2)}',
  '.mwb-align-item.is-warn{border-color:var(--mwb-accent);color:var(--mwb-ink)}',
  '.mwb-guide-backdrop{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(0,0,0,.62)}',
  '.mwb-guide{width:100%;max-width:560px;max-height:82vh;overflow:auto;display:flex;flex-direction:column;gap:12px;padding:20px;border:1px solid var(--mwb-line);border-radius:12px;background:var(--mwb-panel-2);box-shadow:0 16px 48px rgba(0,0,0,.5)}',
  '.mwb-guide-head{display:flex;align-items:center;justify-content:space-between;gap:8px}',
  '.mwb-guide-count{font-size:12px;color:var(--mwb-ink-2);font-variant-numeric:tabular-nums}',
  '.mwb-guide-title{margin:0;font-size:18px;font-weight:650;line-height:1.35}',
  '.mwb-guide-body{margin:0;font-size:13px;line-height:1.7;color:var(--mwb-ink-2)}',
  '.mwb-guide-actions{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;margin-top:4px}',
  '.mwb-cap-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}',
  '.mwb-cap{display:flex;flex-direction:column;gap:4px;padding:12px;border:1px solid var(--mwb-line);border-radius:8px;background:var(--mwb-panel);color:var(--mwb-ink);text-align:left;cursor:pointer;font:inherit;min-height:64px}',
  '.mwb-cap:hover{border-color:var(--mwb-accent)}',
  '.mwb-cap:focus-visible{outline:2px solid var(--mwb-accent);outline-offset:2px}',
  '.mwb-cap b{font-size:13px;font-weight:600}',
  '.mwb-cap span{font-size:12px;line-height:1.5;color:var(--mwb-ink-2)}',
  '.mwb-steps{grid-row:2;grid-column:1/-1;display:flex;flex-wrap:wrap;gap:8px;pointer-events:auto}',
  '.mwb-step{flex:1 1 140px;min-height:44px;padding:8px 12px;border:1px solid var(--mwb-line);border-radius:8px;background:var(--mwb-panel-2);font:inherit;font-size:12px;color:var(--mwb-ink-2);display:flex;flex-direction:column;gap:2px;text-align:left;cursor:pointer;pointer-events:auto}',
  '.mwb-step-label{font-size:12px;font-weight:600;color:var(--mwb-ink-2)}',
  '.mwb-step-hint{font-size:12px;color:var(--mwb-ink-2)}',
  '.mwb-step:hover{border-color:var(--mwb-accent)}',
  '.mwb-step:focus-visible{outline:2px solid var(--mwb-accent);outline-offset:2px}',
  '.mwb-step.is-done{color:var(--mwb-ink)}',
  '.mwb-step.is-now{border-color:var(--mwb-accent);color:var(--mwb-ink)}',
  '.mwb-step.is-now b{color:var(--mwb-accent)}',
  '.mwb-brief{width:100%;min-height:88px;padding:12px;border-radius:10px;border:1px solid var(--mwb-line);background:var(--mwb-panel);color:var(--mwb-ink);font:inherit;font-size:14px;line-height:1.6;resize:vertical;box-sizing:border-box}',
  '.mwb-brief:focus-visible{outline:2px solid var(--mwb-accent);outline-offset:1px}',
  '.mwb-brief::placeholder{color:#5c6577}',
  '.mwb-action{display:flex;flex-direction:column;gap:8px;padding:16px;border:1px solid var(--mwb-line);border-radius:10px;background:var(--mwb-panel);text-align:left;color:var(--mwb-ink);cursor:pointer;font:inherit;min-height:96px}',
  '.mwb-action:hover{border-color:var(--mwb-accent)}',
  '.mwb-action:focus-visible{outline:2px solid var(--mwb-accent);outline-offset:2px}',
  '.mwb-action b{font-size:14px}',
  '.mwb-action span{font-size:12px;color:var(--mwb-ink-2);line-height:1.5}',
  '.mwb-actions{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;width:100%}',
  '.mwb-empty-state{display:flex;flex-direction:column;gap:16px;align-items:center;text-align:center;padding:24px 16px}',
  '.mwb-empty-state h2{margin:0;font-size:17px;font-weight:600}',
  '.mwb-empty-state p{margin:0;max-width:46ch;font-size:13px;line-height:1.6;color:var(--mwb-ink-2)}',
  '.mwb-player{grid-row:5;grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:center;gap:12px;padding:12px;border:1px solid var(--mwb-line);border-radius:var(--mwb-radius);background:linear-gradient(180deg,var(--mwb-panel-2),var(--mwb-panel))}',
  '.mwb-audio{height:36px;max-width:100%;flex:1 1 220px;filter:saturate(.8) contrast(1.05);border-radius:8px}',
  '.mwb-audio:focus-visible{outline:2px solid var(--mwb-accent);outline-offset:2px}',
  '.mwb-player-now{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1 1 160px}',
  '.mwb-player-now b{font-size:13px}',
  '.mwb-player-now span{font-size:12px;color:var(--mwb-ink-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  '.mwb-wave{position:relative;flex:2 1 160px;height:28px;min-width:120px;cursor:pointer;border-radius:4px;background:var(--mwb-panel);overflow:hidden}',
  '.mwb-wave:focus-visible{outline:2px solid var(--mwb-accent);outline-offset:2px}',
  '.mwb-wave-svg{display:block;width:100%;height:100%}',
  '.mwb-wave-bar{fill:var(--mwb-accent);opacity:.45}',
  '.mwb-wave-bar.is-played{opacity:.92}',
  '.mwb-wave-baseline{stroke:var(--mwb-ink-2);stroke-width:1}',
  '.mwb-wave-head{position:absolute;top:0;bottom:0;width:2px;background:var(--mwb-ink);opacity:.9;pointer-events:none}',
  '.mwb-timeline{grid-row:4;grid-column:1/-1;display:flex;flex-wrap:wrap;gap:4px;padding:12px 12px;border:1px solid var(--mwb-line);border-radius:var(--mwb-radius);background:var(--mwb-panel-2)}',
  '.mwb-seg{flex:1 1 64px;min-width:48px;border-radius:6px;padding:8px 8px;background:var(--mwb-panel);border:1px solid var(--mwb-line);display:flex;flex-direction:column;gap:2px}',
  '.mwb-seg-label{font-size:12px;color:var(--mwb-ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  '.mwb-seg-bars{font-size:12px;color:var(--mwb-ink-2);font-variant-numeric:tabular-nums}',
  '.mwb-seg-energy{border-top:2px solid var(--mwb-accent)}',
  '.mwb-seg-meter{height:3px;border-radius:2px;background:var(--mwb-panel);overflow:hidden;margin-top:4px}',
  '.mwb-seg-meter i{display:block;height:100%;background:var(--mwb-accent);opacity:.65}',
  '.mwb-seg-row{display:flex;justify-content:space-between;align-items:baseline;gap:4px}',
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
  '.mwb-busy{border-color:var(--mwb-accent);color:var(--mwb-ink);background:var(--mwb-panel-2)}',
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
  '@media (max-width: 900px){.mwb-root{width:100%;max-width:none;grid-template-rows:auto auto auto minmax(0,1fr) auto auto;grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto minmax(0,1fr) auto}.mwb-nav{grid-row:3;flex-direction:row;flex-wrap:wrap}.mwb-rail{grid-row:3;flex-direction:row;flex-wrap:wrap}.mwb-main{grid-row:3}}',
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

    function areaBox(value, onChange, placeholder, rows) {
      return h('textarea', {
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

    // ---- 交互日志：所有点击 / 请求 / 报错都进队列，批量发到宿主落盘 ----
    const LOG_QUEUE = []
    let logTimer = null

    function flushLogs() {
      if (LOG_QUEUE.length === 0) return
      const batch = LOG_QUEUE.splice(0, LOG_QUEUE.length)
      try {
        fetch('/music-hub/log', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ entries: batch }),
          keepalive: true,
        }).catch(() => { /* 宿主不可用时丢弃，不阻塞 UI */ })
      } catch { /* 忽略 */ }
    }

    // 录音句柄：让「停止」按钮能提前结束录音
    const RECORDER = { stop: null }

    function logEvent(kind, detail) {
      try {
        LOG_QUEUE.push(Object.assign({ kind: kind, at: new Date().toISOString() }, detail || {}))
        if (LOG_QUEUE.length > 200) LOG_QUEUE.shift()
        if (logTimer === null) {
          logTimer = setTimeout(() => { logTimer = null; flushLogs() }, 800)
        }
      } catch { /* 日志不能影响主流程 */ }
    }

    const canBind = typeof window !== 'undefined' && typeof window.addEventListener === 'function' && typeof document !== 'undefined' && typeof document.addEventListener === 'function'
    if (canBind && window.__mwbLogBound !== true) {
      try {
      window.__mwbLogBound = true
      window.addEventListener('error', (event) => logEvent('window-error', {
        label: String(event && event.message ? event.message : 'unknown'),
        detail: String(event && event.filename ? event.filename + ':' + event.lineno : ''),
        ok: false,
      }), true)
      window.addEventListener('unhandledrejection', (event) => logEvent('unhandled-rejection', {
        label: String(event && event.reason && event.reason.message ? event.reason.message : event && event.reason),
        ok: false,
      }))
      document.addEventListener('click', (event) => {
        const node = event.target
        if (node === null || node === undefined) return
        const button = typeof node.closest === 'function' ? node.closest('button, [role="button"], [role="tab"], a, label') : null
        const element = button === null ? node : button
        const text = String((element.textContent || '')).trim().slice(0, 60)
        logEvent('click', {
          target: String(element.tagName || '').toLowerCase() + (button === null ? '（非按钮）' : ''),
          label: text,
          disabled: Boolean(element.disabled) || element.getAttribute === undefined ? Boolean(element.disabled) : Boolean(element.disabled),
        })
      }, true)
      } catch (error) { /* 日志绑定失败不影响面板 */ }
    }

    function api(op, payload) {
      const startedAt = Date.now()
      return fetch('/music-hub/api', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(Object.assign({ op }, payload || {})),
      }).then((response) => response.json().catch(() => ({ ok: false, error: 'HTTP ' + String(response.status) })))
        .catch((error) => ({ ok: false, error: '请求失败：' + String(error && error.message ? error.message : error) }))
        .then((result) => {
          logEvent('api', {
            op: String(op),
            ok: result !== null && result !== undefined && result.ok !== false,
            ms: Date.now() - startedAt,
            detail: result !== null && result !== undefined && result.ok === false ? String(result.error || '') : '',
          })
          return result
        })
    }

    // 工程可能没有 plan（新建未生成蓝图），统一补齐，避免渲染时读 undefined.bpm。
    function normalizeProject(project, slug) {
      const safe = project !== null && project !== undefined && typeof project === 'object' ? project : {}
      const plan = safe.plan !== null && safe.plan !== undefined && typeof safe.plan === 'object' ? safe.plan : {}
      return Object.assign({}, safe, {
        slug: safe.slug === undefined ? slug : safe.slug,
        plan: Object.assign({ bpm: undefined, key: undefined, meter: undefined }, plan, {
          spec: plan.spec !== null && plan.spec !== undefined && typeof plan.spec === 'object' ? plan.spec : {},
          sections: Array.isArray(plan.sections) ? plan.sections : [],
        }),
        lyrics: typeof safe.lyrics === 'string' ? safe.lyrics : '',
        takes: Array.isArray(safe.takes) ? safe.takes : [],
      })
    }

    function loadCatalog() {
      return fetch('/music-hub/catalog', { headers: { accept: 'application/json' } })
        .then((response) => response.json())
        .then((payload) => {
          logEvent('catalog', {
            ok: payload !== null && payload !== undefined,
            detail: payload === null || payload === undefined ? 'catalog 为空' : '项目 ' + String((payload.projects || []).length) + ' 个',
          })
          return payload
        })
        .catch((error) => {
          logEvent('catalog', { ok: false, detail: String(error && error.message ? error.message : error) })
          return null
        })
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

    // 步骤条的四步完成判定：纯函数，便于单测（不要内联到渲染里，历史上这里漏声明过变量导致白屏）
// 走带读数：从 plan / spec / totals / composition 多处回退取值，纯函数便于单测
function transportBpmFallback(text) {
  const matched = /(\d{2,3})/.exec(String(text === undefined || text === null ? '' : text))
  if (matched === null) return 100
  const value = Number(matched[1])
  if (Number.isFinite(value) === false) return 100
  return Math.max(40, Math.min(240, value))
}

// 「生成一首歌」的三步链路：注入 api 就能单测，避免再出现"点了不出东西"却无法定位的情况
// ---- 恢复重建：纯函数与链路 ----
function computeStepDone(current, composition, lyrics, notationReport, qc) {
  if (current === null || current === undefined) return [false, false, false, false]
  const lyricsReady = typeof lyrics === 'string' ? lyrics.trim() !== '' : (current.lyrics !== undefined && String(current.lyrics).trim() !== '')
  return [true, composition !== null && composition !== undefined, lyricsReady, (notationReport != null) || (qc != null)]
}

function computeTransportReadouts(current, plan, composition) {
  if (current === null || current === undefined) return [['BPM', '—'], ['KEY', '—'], ['METER', '—'], ['BARS', '—'], ['LEN', '—']]
  const safePlan = plan != null ? plan : {}
  const spec = safePlan.spec || {}
  const totals = safePlan.totals || {}
  const comp = composition != null ? composition : null
  const pick = (...values) => {
    for (const value of values) {
      if (value === undefined || value === null || value === '') continue
      return String(value)
    }
    return '—'
  }
  const meterValue = safePlan.meter !== null && typeof safePlan.meter === 'object' ? safePlan.meter.id : safePlan.meter
  const sections = Array.isArray(safePlan.sections) ? safePlan.sections : []
  const summed = sections.reduce((sum, section) => sum + (Number(section.bars) || 0), 0)
  const bars = Number(totals.bars) > 0 ? Number(totals.bars) : (summed > 0 ? summed : Number(comp && comp.midi && comp.midi.bars) || 0)
  return [
    ['BPM', pick(safePlan.bpm, spec.bpm, totals.bpm, comp && comp.bpm)],
    ['KEY', pick(safePlan.key, spec.key, comp && comp.key && comp.key.name)],
    ['METER', pick(meterValue, spec.meter, totals.meter)],
    ['BARS', bars > 0 ? String(bars) : '—'],
    ['LEN', pick(totals.duration, safePlan.duration)],
  ]
}

function projectDirOfCurrent(current, fallback) {
  if (current !== null && current !== undefined && typeof current.file === 'string' && current.file !== '') {
    const normalized = current.file.replace(/\\/g, '/')
    const cut = normalized.lastIndexOf('/')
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

function transportBpmFallback(value) {
  const matched = /(\d{2,3})/.exec(String(value == null ? '' : value))
  if (matched === null) return 100
  return Math.max(40, Math.min(240, Number(matched[1]) || 100))
}

function persistMode(value) {
  try { window.localStorage.setItem('music-hub:mode', value ? 'simple' : 'pro') } catch { /* 忽略 */ }
}

async function runSongChain(options) {
  const input = options || {}
  if (typeof input.api !== 'function') return { ok: false, stage: '初始化', op: 'api', error: '缺少注入的 api', done: [] }
  const stages = [
    ['plan', { title: String(input.brief || '').slice(0, 40), brief: String(input.brief || ''), genre: input.genreId }, '① 生成蓝图'],
    ['compose', {}, '② 写和弦与旋律'],
    ['mix', { topic: 'render', keepStems: false }, '③ 渲染小样'],
  ]
  const done = []
  let slug = input.slug
  for (const [op, payload, label] of stages) {
    if (typeof input.onStage === 'function') input.onStage(label)
    const args = Object.assign({}, input.projectArg || {}, payload, slug === undefined || slug === '' ? {} : { slug })
    let result = null
    try {
      result = await input.api(op, args)
    } catch (error) {
      return { ok: false, stage: label, op, error: String(error && error.message ? error.message : error), done, slug }
    }
    if (result == null || result.ok === false) {
      return { ok: false, stage: label, op, error: (result && result.error) || (op + ' 失败'), done, slug }
    }
    done.push(label)
    const next = result.slug || (result.project && result.project.slug)
    if (typeof next === 'string' && next !== '') slug = next
  }
  return { ok: true, slug, done, stage: '完成' }
}
// ---- 恢复重建结束 ----


function Panel() {
  const [recorder, setRecorder] = useState({ active: false, kind: '', max: 0, elapsed: 0, level: 0 }) // gen
  const setTakeModel = null
  const takeModel = null
  const setArtFormat = null
  const artFormat = null
  const setArtHeight = null
  const artHeight = null
  const setArtWidth = null
  const artWidth = null
  const setLicenseAcknowledged = null
  const licenseAcknowledged = null
  const setDisclosureLabel = null
  const disclosureLabel = null
  const setAiInvolved = null
  const aiInvolved = null
  const setExplicit = null
  const explicit = null
  const setReleaseDate = null
  const releaseDate = ''
  const setIswc = null
  const iswc = ''
  const setIsrc = null
  const isrc = ''
  const setDeliveryArtist = null
  const deliveryArtist = ''
  const setDeliveryTitle = null
  const deliveryTitle = ''
  const [audio, setAudio] = useState(null)
  const setAudioPath = null
  const audioPath = ''
  const setVoicePath = null
  const voicePath = ''
  const setRhymeWord = null
  const rhymeWord = ''
  const setPinyinText = null
  const pinyinText = ''
  const setCues = null
  const cues = null
  const setEngine = null
  const engine = null
  const setVoicingSel = null
  const voicingSel = null
  const setReharmOn = null
  const reharmOn = null
  const setTensionsOn = null
  const tensionsOn = null
  const setArrangeOn = null
  const arrangeOn = null
  const setSearchOn = null
  const searchOn = false // gen
  const [aceOutput, setAceOutput] = useState(null) // gen
  const [artifacts, setArtifacts] = useState(null) // gen
  const [brief, setBrief] = useState('') // gen
  const [busy, setBusy] = useState('') // gen
  const [clips, setClips] = useState([]) // gen
  const [composition, setComposition] = useState(null) // gen
  const [craftReport, setCraftReport] = useState(null) // gen
  const [current, setCurrent] = useState(null) // gen
  const [destinations, setDestinations] = useState([]) // gen
  const [diagnostics, setDiagnostics] = useState(null) // gen
  const [duration, setDuration] = useState(0) // gen
  const [editingField, setEditingField] = useState(null) // gen
  const [error, setError] = useState('') // gen
  const [exported, setExported] = useState(false) // gen
  const [feelReport, setFeelReport] = useState(null) // gen
  const [fieldDraft, setFieldDraft] = useState(null) // gen
  const [gate, setGate] = useState(null) // gen
  const [genreId, setGenreId] = useState('') // gen
  const [guideOpen, setGuideOpen] = useState(false) // gen
  const [guideStep, setGuideStep] = useState(0) // gen
  const [humResult, setHumResult] = useState(null) // gen
  const [intakeState, setIntakeState] = useState(null) // gen
  const [keyName, setKeyName] = useState('') // gen
  const [loopEnd, setLoopEnd] = useState(8) // gen
  const [loopOn, setLoopOn] = useState(false) // gen
  const [loopStart, setLoopStart] = useState(0) // gen
  const [lyrics, setLyrics] = useState('') // gen
  const [metronomeOn, setMetronomeOn] = useState(false) // gen
  const [mixBus, setMixBus] = useState(null) // gen
  const [mixExtra, setMixExtra] = useState(null) // gen
  const [notationReport, setNotationReport] = useState(null) // gen
  const [notice, setNotice] = useState('') // gen
  const setPlan = () => { /* 后文接管 plan */ } // gen
  const [planAdvanced, setPlanAdvanced] = useState(false) // gen
  const [playAt, setPlayAt] = useState(0) // gen
  const [prompts, setPrompts] = useState(null) // gen
  const [prosodyReport, setProsodyReport] = useState(null) // gen
  const [qc, setQc] = useState(null) // gen
  const [referencePath, setReferencePath] = useState(null) // gen
  const [renderInfo, setRenderInfo] = useState(null) // gen
  const [rhyme, setRhyme] = useState(null) // gen
  const [scoreReport, setScoreReport] = useState(null) // gen
  const [searchResult, setSearchResult] = useState(null) // gen
  const [sessionInfo, setSessionInfo] = useState(null) // gen
  const [showProjectMenu, setShowProjectMenu] = useState(false) // gen
  const [simpleMode, setSimpleMode] = useState(true) // gen
  const [structureDraft, setStructureDraft] = useState([]) // gen
  const [tab, setTab] = useState('') // gen
  const [takeAudio, setTakeAudio] = useState('') // gen
  const [takeNote, setTakeNote] = useState('') // gen
  const [takeSeed, setTakeSeed] = useState(null) // gen
  const [takes, setTakes] = useState([]) // gen
  const [theory, setTheory] = useState(null) // gen
  const [trackLevels, setTrackLevels] = useState(null) // gen
  const [verdict, setVerdict] = useState(null) // gen
  const [visualsData, setVisualsData] = useState(null) // gen
  const [voice, setVoice] = useState(null) // gen
  const [voiceResult, setVoiceResult] = useState(null) // gen
  const [waveformPeaks, setWaveformPeaks] = useState(null) // gen
  const [writers, setWriters] = useState([]) // gen
  const [projectDir, setProjectDir] = useState('') // gen
  const [catalog, setCatalog] = useState(null) // gen
  const [projects, setProjects] = useState([]) // gen
  const projectArg = projectDir === '' ? {} : { project: projectDir } // gen
  function b(key, props, children) { return span('', Object.assign({ key: key || 'b' }, props || {}), children) } // gen
  async function run(op, args, label) { // gen
    setBusy(label || op)
    try {
      const result = await api(op, Object.assign({}, projectArg, args || {}))
      if (result != null && result.ok === false) setError(result.error || (op + ' 失败'))
      return result
    } catch (error) {
      setError(String(error && error.message ? error.message : error))
      return { ok: false, error: String(error) }
    } finally {
      setBusy('')
    }
  }
  function downloadText(fileName, content) { // gen
    if (typeof document === 'undefined') return false
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = fileName
    anchor.click()
    URL.revokeObjectURL(url)
    return true
  }
  function loadProjects() { // gen
    api('list').then((result) => { if (result != null && result.ok === true) setProjects(Array.isArray(result.projects) ? result.projects : []) }).catch(() => {})
  }
  function refreshList() { return loadProjects() } // gen
  useEffect(() => { loadProjects() }, []) // gen
  useEffect(() => { api('catalog').then((result) => { if (result != null && result.ok === true) setCatalog(result) }).catch(() => {}) }, []) // gen

      function openProject(slug) {
        if (slug === '') { setCurrent(null); return }
        run('get', { slug }, '载入项目').then((result) => {
          if (result.ok === true) setCurrent({ slug: result.slug, project: normalizeProject(result.project, result.slug), file: result.file })
        logEvent('project-open', { ok: result.ok === true, label: String(slug), detail: result.ok === true ? '' : String(result.error || '') })
        })
      }

      useEffect(() => {
        if (current === null) { setVisualsData(null); return }
        let cancelled = false
        fetch('/music-hub/visuals?slug=' + encodeURIComponent(String(current.slug)))
          .then((response) => (response.ok ? response.json() : null))
          .then((payload) => { if (cancelled !== true) setVisualsData(payload !== null && payload.ok === true ? payload : null) })
          .catch(() => { if (cancelled !== true) setVisualsData(null) })
        return () => { cancelled = true }
      }, [current === null ? '' : current.slug])

      useEffect(() => {
        if (current === null) { setWaveformPeaks(null); return }
        let cancelled = false
        fetch('/music-hub/waveform?slug=' + encodeURIComponent(String(current.slug)) + '&buckets=240')
          .then((response) => (response.ok ? response.json() : null))
          .then((payload) => { if (cancelled !== true) setWaveformPeaks(payload !== null && payload.ok === true ? payload.peaks : null) })
          .catch(() => { if (cancelled !== true) setWaveformPeaks(null) })
        return () => { cancelled = true }
      }, [current === null ? '' : current.slug])

      useEffect(() => {
        if (current === null) { setTrackLevels(null); return }
        let cancelled = false
        const timer = setTimeout(() => {
          fetch('/music-hub/levels?slug=' + encodeURIComponent(String(current.slug)) + '&at=' + String(Math.max(0, Number(playAt) || 0)))
            .then((response) => (response.ok ? response.json() : null))
            .then((payload) => { if (cancelled !== true) setTrackLevels(payload !== null && payload.available === true ? payload : null) })
            .catch(() => { if (cancelled !== true) setTrackLevels(null) })
        }, 300)
        return () => { cancelled = true; clearTimeout(timer) }
      }, [current === null ? '' : current.slug, playAt])

      // 用参考曲做母带：调用本机 Matchering（已装 2.0.6），输出到 exports/
      async function masterWithReference() {
        if (busy !== '' || current === null || referencePath === '') return
        const outName = String(current.slug) + '-matched.wav'
        const outPath = 'F:/AI-Music-Hub/exports/' + outName
        setError('')
        setBusy('Matchering 母带匹配')
        const result = await api('mix', Object.assign({}, projectArg, {
          topic: 'match',
          slug: current.slug,
          reference: 'F:/AI-Music-Hub/projects/' + String(current.slug) + '/' + referencePath,
          out: outPath,
        }))
        setBusy('')
        if (result === null || result.ok === false) {
          setError((result && result.error) || '母带匹配失败（检查 Matchering 是否可用）')
          return
        }
        setNotice('母带完成：' + outPath + '（参考 ' + referencePath + '）')
        logEvent('master-match', { ok: true, label: outPath })
        loadArtifacts()
      }

      // 循环区间：播放到终点自动回到起点
      function attachLoopGuard(audio) {
        if (audio === null || audio === undefined || loopOn === false) return undefined
        const handler = () => {
          if (audio.currentTime >= loopEnd) audio.currentTime = loopStart
        }
        audio.addEventListener('timeupdate', handler)
        return () => audio.removeEventListener('timeupdate', handler)
      }

      // 顶部走带按钮：播当前工程的 mix.wav；没有产物就提示而不是假装播放
      // 就地改 BPM / KEY / METER：重新出蓝图 → 重新作曲 → 重新渲染小样
      async function applyTransportEdit(field, rawValue) {
        if (current === null || busy !== '') return
        const value = String(rawValue || '').trim()
        if (value === '') { setEditingField(''); return }
        const args = Object.assign({}, projectArg, { slug: current.slug })
        if (field === 'BPM') {
          const bpm = Number(value)
          if (!Number.isFinite(bpm) || bpm < 40 || bpm > 240) { setError('BPM 要在 40–240 之间'); return }
          args.bpm = bpm
        } else if (field === 'KEY') {
          if (/^[A-Ga-g](#|b)?\s+(major|minor)$/.test(value) === false) { setError('调性写成「C major」或「F# minor」'); return }
          args.key = value
        } else if (field === 'METER') {
          if (/^\d{1,2}\/\d{1,2}$/.test(value) === false) { setError('拍号写成「4/4」或「6/8」'); return }
          args.meter = value
        }
        const spec = (plan !== null && plan.spec) || (current.plan && current.plan.spec) || {}
        if (spec.brief !== undefined) args.brief = spec.brief
        args.genre = spec.genreId || args.genre
        setEditingField('')
        setError('')
        try {
          setBusy('按新' + (field === 'BPM' ? '速度' : field === 'KEY' ? '调性' : '拍号') + '重出蓝图')
          const planned = await api('plan', args)
          if (planned === null || planned.ok === false) { setBusy(''); setError((planned && planned.error) || '蓝图失败'); return }
          setPlan(planned.plan || null)
          setBusy('重新作曲')
          const composed = await api('compose', Object.assign({}, projectArg, { slug: current.slug }))
          if (composed !== null && composed.ok === true) setComposition(composed.composition)
          setBusy('重新渲染小样')
          const rendered = await api('mix', Object.assign({}, projectArg, { slug: current.slug, topic: 'render' }))
          setBusy('')
          setNotice('已按 ' + field + ' ' + value + ' 重新生成' + (rendered !== null && rendered.ok === true ? '（含小样）' : '（渲染未完成）'))
          logEvent('transport-edit', { ok: true, label: field + '=' + value })
          loadArtifacts()
        } catch (error) {
          setBusy('')
          setError('重算失败：' + String(error && error.message ? error.message : error))
        }
      }

      function playMix() {
        if (current === null) return
        const audio = typeof document === 'undefined' ? null : (document.getElementById('mwb-hero-audio') || document.querySelector('audio.mwb-audio'))
        if (audio === null || audio === undefined) { setNotice('这个工程还没有 mix.wav，先点「生成一首歌」'); return }
        attachLoopGuard(audio)
        if (audio.paused === true) { audio.play().catch(() => setNotice('浏览器拦住了自动播放，点一下播放器')) } else { audio.pause() }
      }

      function loadArtifacts() {
        if (current === null) { setArtifacts(null); return }
        fetch(buildArtifactsUrl(current.slug, projectDirOfCurrent(current, projectDir)))
          .then((response) => (response.ok ? response.json() : null))
          .then((payload) => { if (payload !== null && payload.ok === true) setArtifacts(payload) })
          .catch(() => { /* 读不到产物不影响主流程 */ })
      }

      function loadClips() {
        fetch('/music-hub/clips?limit=50')
          .then((response) => (response.ok ? response.json() : null))
          .then((payload) => { if (payload !== null && payload.ok === true) setClips(Array.isArray(payload.clips) ? payload.clips : []) })
          .catch(() => { /* 片段库读不到不影响主流程 */ })
      }

      function loadDiagnostics() {
        fetch('/music-hub/diagnostics?tail=60')
          .then((response) => (response.ok ? response.json() : null))
          .then((payload) => {
            setDiagnostics(payload)
            logEvent('diagnostics-view', { ok: payload !== null, detail: payload === null ? '读取失败' : '共 ' + String(payload.total) + ' 条' })
          })
          .catch(() => setDiagnostics({ ok: false, failures: [], byKind: {} }))
      }

      // 一键做歌：蓝图 → 作曲 → 渲染小样，三步串起来，用户只按一次。
      // 录音：实时电平 + 倒计时 + 可随时停止 → 上传到宿主 → 返回 wav 路径
      async function recordAndUpload(kind, maxSeconds) {
        if (typeof navigator === 'undefined' || navigator.mediaDevices === undefined) return { ok: false, error: '当前环境不支持录音' }
        const max = Math.min(Math.max(2, Number(maxSeconds) || 6), 30)
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        const mime = typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : ''
        const recorder = mime === '' ? new MediaRecorder(stream) : new MediaRecorder(stream, { mimeType: mime })
        const chunks = []
        recorder.ondataavailable = (event) => { if (event.data !== undefined && event.data.size > 0) chunks.push(event.data) }

        // 电平表：AnalyserNode 取时域 RMS，放大到 0..1
        let analyser = null
        let audioContext = null
        try {
          const Ctor = typeof AudioContext !== 'undefined' ? AudioContext : (typeof webkitAudioContext !== 'undefined' ? webkitAudioContext : null)
          if (Ctor !== null) {
            audioContext = new Ctor()
            analyser = audioContext.createAnalyser()
            analyser.fftSize = 1024
            audioContext.createMediaStreamSource(stream).connect(analyser)
          }
        } catch { analyser = null }

        let stopRequested = false
        RECORDER.stop = () => { stopRequested = true }
        setRecorder({ active: true, kind, max, elapsed: 0, level: 0 })
        setNotice('')
        recorder.start()
        const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now()
        const buffer = analyser === null ? null : new Float32Array(analyser.fftSize)
        for (;;) {
          await new Promise((resolveWait) => setTimeout(resolveWait, 100))
          const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
          const elapsed = Math.min(max, (now - startedAt) / 1000)
          let level = 0
          if (analyser !== null && buffer !== null) {
            analyser.getFloatTimeDomainData(buffer)
            let sum = 0
            for (let index = 0; index < buffer.length; index += 1) sum += buffer[index] * buffer[index]
            level = Math.min(1, Math.sqrt(sum / buffer.length) * 6)
          }
          setRecorder({ active: true, kind, max, elapsed, level })
          if (stopRequested || elapsed >= max) break
        }
        recorder.stop()
        stream.getTracks().forEach((track) => track.stop())
        if (audioContext !== null) { try { audioContext.close() } catch { /* 忽略 */ } }
        setRecorder({ active: false, kind: '', max, elapsed: 0, level: 0 })
        RECORDER.stop = null
        const blob = await new Promise((resolveBlob) => { recorder.onstop = () => resolveBlob(new Blob(chunks, { type: mime === '' ? 'audio/webm' : mime })) })
        if (blob.size === 0) return { ok: false, error: '没录到声音（检查麦克风权限）' }
        setBusy('上传并分析')
        const response = await fetch('/music-hub/upload?kind=' + encodeURIComponent(kind) + '&ext=webm', { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body: blob })
        const payload = await response.json().catch(() => null)
        if (payload === null || payload.ok !== true) return { ok: false, error: (payload && payload.error) || '上传失败' }
        return { ok: true, wav: payload.wav, rel: payload.rel || '' }
      }

      // 统一处理识别结果：过滤低频噪声、按出现最多的音级定调、写入结果
      function absorbHum(result, rel) {
        const rawNotes = result.humming && Array.isArray(result.humming.notes) ? result.humming.notes : []
        const notes = rawNotes.filter((note) => Number(note.midi) >= 45 && Number(note.midi) <= 84)
        const dropped = rawNotes.length - notes.length
        const counts = new Map()
        for (const note of notes) {
          const midi = Number(note.midi)
          if (!Number.isFinite(midi)) continue
          const pc = ((midi % 12) + 12) % 12
          counts.set(pc, (counts.get(pc) || 0) + 1)
        }
        let keyPc = null
        let keyCount = 0
        for (const [pc, count] of counts) if (count > keyCount) { keyPc = pc; keyCount = count }
        const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
        if (keyPc !== null) setKeyName(NAMES[keyPc] + ' major')
        const low = notes.length === 0 ? null : Math.min.apply(null, notes.map((note) => Number(note.midi)))
        const high = notes.length === 0 ? null : Math.max.apply(null, notes.map((note) => Number(note.midi)))
        const range = low === null ? null : { low, high, lowName: NAMES[((low % 12) + 12) % 12] + String(Math.floor(low / 12) - 1), highName: NAMES[((high % 12) + 12) % 12] + String(Math.floor(high / 12) - 1) }
        setHumResult({ notes, range, rel: rel || '', dropped })
        setNotice(notes.length >= 3
          ? '认出 ' + String(notes.length) + ' 个音，调已按它设成 ' + (keyPc === null ? '—' : NAMES[keyPc] + ' major') + '；按下面的「③ 生成一首歌」继续'
          : '音不够清楚：离麦克风近一点，哼 4–6 个清楚的长音再试')
        logEvent('hum', { ok: notes.length >= 3, label: String(notes.length) + ' notes, dropped ' + String(dropped) })
        return { notes, range, dropped }
      }

      // 用 ACE-Step 1.5 在本机生成音频（CPU 推理，约 1.5–2 分钟/6 秒）
      async function makeWithModel() {
        if (busy !== '' || current === null) return
        setError('')
        setBusy('ACE-Step 推理中（CPU，约 90 秒）')
        const startedAt = Date.now()
        const result = await api('engine', Object.assign({}, projectArg, {
          topic: 'ace',
          slug: current.slug,
          durationSec: 8,
          steps: 4,
          prompt: brief.trim() === '' ? undefined : brief.trim(),
        }))
        setBusy('')
        const seconds = Math.round((Date.now() - startedAt) / 1000)
        if (result === null || result.ok !== true) {
          setError((result && result.error) || ('ACE-Step 生成失败' + (result && result.note ? '：' + result.note : '')))
          return
        }
        setNotice('模型生成完成：' + String(result.out || '') + '（' + String(seconds) + ' 秒，' + String(result.device || 'cpu') + '）')
        logEvent('ace-generate', { ok: true, label: String(result.out || ''), ms: seconds * 1000 })
        loadArtifacts()
        setAceOutput(String(result.out || ''))
      }

      // 用片段库里的一段：识别 → 直接生成一首歌（一次点击走完全程）
      async function useClip(clip) {
        if (busy !== '' || clip === null || clip === undefined) return
        try {
          setError('')
          setBusy('① 识别这段哼唱')
          const target = clip.wav !== '' && clip.wav !== undefined ? clip.wav : clip.rel
          const result = await api('intake', Object.assign({}, projectArg, { topic: 'humming', path: target }))
          if (result === null || result.ok === false) { setBusy(''); setError((result && result.error) || '识别失败'); return }
          const absorbed = absorbHum(result, clip.rel || '')
          logEvent('clip-use', { ok: true, label: String(clip.rel || clip.id) })
          if (absorbed.notes.length < 3) { setBusy(''); setError('这段哼唱只认出 ' + String(absorbed.notes.length) + ' 个音（至少要 3 个）：换一段，或靠近麦克风哼长一点的音'); loadArtifacts(); return }
          await makeSong()
        } catch (error) {
          setBusy('')
          setError('识别或生成失败：' + String(error && error.message ? error.message : error))
        }
      }

      // 删除一段片段（先从列表移除，再请求宿主删文件）
      function deleteClip(clip) {
        if (clip === null || clip === undefined) return
        const label = String(clip.kind === 'voice' ? '说话' : '哼唱') + ' ' + String(clip.seconds || '?') + 's'
        const confirmed = typeof window === 'undefined' || typeof window.confirm !== 'function' ? true : window.confirm('删除这段片段？' + label + '（会删掉文件，不能恢复）')
        if (confirmed !== true) return
        setClips((previous) => previous.filter((entry) => entry.rel !== clip.rel))
        fetch('/music-hub/clips?rel=' + encodeURIComponent(String(clip.rel)), { method: 'DELETE' })
          .then(() => loadClips())
          .catch(() => loadClips())
        logEvent('clip-delete', { ok: true, label: String(clip.rel) })
      }

      // 哼一段：识别音高 → 生成一首歌（用检测到的调与音域）
      async function humToSong() {
        if (busy !== '') return
        try {
          setError('')
          setBusy('录音：哼 6 秒')
          const clip = await recordAndUpload('hum', 6)
          if (clip.ok !== true) { setBusy(''); setError(clip.error); return }
          setBusy('识别音高')
          const result = await api('intake', Object.assign({}, projectArg, { topic: 'humming', path: clip.wav }))
          if (result === null || result.ok === false) { setBusy(''); setError((result && result.error) || '识别失败'); return }
          absorbHum(result, clip.rel || '')
        } catch (error) {
          setBusy('')
          setError('录音或识别失败：' + String(error && error.message ? error.message : error))
        }
      }

      // 录一句话测声纹
      async function speakToVoice() {
        if (busy !== '') return
        try {
          setError('')
          setBusy('录音：说 8 秒')
          const clip = await recordAndUpload('voice', 8)
          if (clip.ok !== true) { setBusy(''); setError(clip.error); return }
          setBusy('测声纹')
          const result = await api('voice', Object.assign({}, projectArg, { path: clip.wav, seconds: 20 }))
          if (result === null || result.ok === false) { setBusy(''); setError((result && result.error) || '声纹分析失败'); return }
          setVoiceResult(result.voice || result)
          setBusy('')
          setNotice('声纹测好了：可以用它来定旋律音域')
          logEvent('voice-capture', { ok: true })
        } catch (error) {
          setBusy('')
          setError('录音或分析失败：' + String(error && error.message ? error.message : error))
        }
      }

      async function makeSong() {
        if (busy !== '') return
        const draft = brief.trim() === '' ? '一首能让人安静下来的歌' : brief.trim()
        const stages = [
          ['plan', { title: draft.slice(0, 40), brief: draft, genre: genreId }, '① 生成蓝图'],
          ['compose', {}, '② 写和弦与旋律'],
          ['mix', { topic: 'render', keepStems: false }, '③ 渲染小样'],
        ]
        setError('')
        setNotice('')
        let slug = current === null ? undefined : current.slug
        for (const [op, payload, label] of stages) {
          setBusy(label)
          const result = await api(op, Object.assign({}, projectArg, payload, slug === undefined || slug === '' ? {} : { slug }))
          if (result === null || result === undefined || result.ok === false) {
            setBusy('')
            setError((result && result.error) || (op + ' 失败'))
            logEvent('simple-make', { ok: false, op, detail: String((result && result.error) || '') })
            return
          }
          const nextSlug = result.slug || (result.project && result.project.slug)
          if (typeof nextSlug === 'string' && nextSlug !== '') slug = nextSlug
        }
        setBusy('')
        logEvent('simple-make', { ok: true, label: String(slug) })
        if (slug !== undefined && slug !== '') openProject(slug)
        // 关键：按「这个工程真实所在目录」立刻刷新产物，否则右栏会一直显示还没有产物
        loadArtifacts()
        setNotice('三步都跑完了：蓝图、作曲、小样。右栏「产物」里应能看到 mix.wav，点 ▶ 可试听。')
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
            if (fresh.ok === true) setCurrent({ slug: fresh.slug, project: normalizeProject(fresh.project, fresh.slug), file: fresh.file })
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


      const statusLine = busy !== '' ? span('mwb-badge', { key: 'busy' }, '处理中：' + busy) : null

      function projectSelect() {
        return h('select', {
          className: 'mwb-select',
          value: current === null ? '' : current.slug,
          'aria-label': '选择项目',
          onChange: (event) => openProject(event.target.value),
        }, [h('option', { key: '', value: '' }, projects.length === 0 ? '还没有项目' : '选择项目…')].concat(projects.map((entry) => h('option', { key: entry.slug, value: entry.slug }, entry.title + ' · ' + entry.genre + ' · ' + (entry.duration || '—') + 's'))))
      }

      const header = div('mwb-head', { key: 'head' }, [
        div('', { key: 'l' }, [
          div('mwb-title', { key: 't' }, 'AI 音乐制作工作台'),
          div('mwb-sub', { key: 's' }, '蓝图 → 提示词 → 歌词 → 母带 → 交付。全部离线可复现；不代替引擎出声。'),
        ]),
        div('mwb-row', { key: 'r' }, [
          current !== null ? span('mwb-badge', { key: 'slug' }, '`' + current.slug + '`') : span('mwb-status', { key: 'none' }, '未载入项目'),
          span('mwb-badge mwb-tab-now', { key: 'tabnow' }, '当前分区：' + String((tabs.find((entry) => entry.id === tab) || { label: tab }).label)),
          statusLine,
          button(simpleMode ? '专业模式' : '返回简单模式', () => { const next = !simpleMode; setSimpleMode(next); persistMode(next) }, { small: true, ghost: true, title: '在简单/专业之间切换' }),
          button('使用指南', () => { setGuideOpen(true); setGuideStep(0) }, { small: true, ghost: true, title: '重新打开使用向导' }),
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

      const planPanel = div('mwb-panel', { key: 'plan', role: 'tabpanel', id: 'mwb-panel-plan', 'aria-labelledby': 'mwb-tab-plan' }, [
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
        div('mwb-card', { key: 'hero' }, [
          div('mwb-cardtitle', { key: 't' }, '你想要一首什么样的歌？'),
          div('mwb-note', { key: 'hint' }, '用一句话说清感觉、场景或参考；想不清楚就先去「会话」让我问你几道题。'),
          h('label', { key: 'lb', htmlFor: 'mwb-brief', className: 'mwb-note' }, '描述'),
          h('textarea', {
            key: 'brief',
            id: 'mwb-brief',
            className: 'mwb-brief',
            value: brief,
            placeholder: '例：深夜开车回家，女声，城市流行，带一点怀旧；不要太吵。',
            onChange: (event) => setBrief(event.target.value),
          }),
          div('mwb-row', { key: 'go' }, [
            button('生成蓝图', makePlan, { primary: true, disabled: busy !== '' }),
            button(planAdvanced ? '收起高级设置' : '高级设置（风格 / 拍号 / 速度…）', () => setPlanAdvanced(!planAdvanced), { ghost: true }),
            span('mwb-note', { key: 'h' }, '全部在本机完成，不上传音频'),
          ]),
          div('mwb-row', { key: 'chips' }, (catalog !== null && Array.isArray(catalog.genres) ? catalog.genres : []).slice(0, 6).map((entry) =>
            button(String(entry.label || entry.id), () => setGenreId(entry.id), { small: true, ghost: genreId === entry.id }))),
        ]),
        planAdvanced ? div('mwb-card', { key: 'form' }, [
          div('mwb-cardtitle', { key: 't' }, '高级设置'),
          div('mwb-grid', { key: 'grid1' }, [
            field('标题', inputBox(title, setTitle, 'Midnight Avenue')),
            field('艺人', inputBox(artist, setArtist, '可留空')),
            field('曲风', selectBox(genreId, setGenreId, genreOptions.length > 0 ? genreOptions : [{ value: 'pop', label: '流行 Pop' }])),
            field('音乐方言', selectBox(dialectId, setDialectId, [{ value: '', label: '不用方言' }].concat(dialectOptions))),
            field('语言', selectBox(language, setLanguage, [{ value: 'en', label: 'English' }, { value: 'zh', label: '中文' }, { value: 'ja', label: '日本語' }])),
          ]),
          field('创作 brief', areaBox(brief, setBrief, '画面、情绪、参考场景', 3)),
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
        ]) : null,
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
      // 走带依赖的蓝图：优先用已加载的 plan 状态，其次 current.plan（两者历史上会不同步）
      const planLoaded = plan !== null && plan !== undefined && (plan.spec !== undefined || plan.sections !== undefined)
      const shellPlan = planLoaded
        ? plan
        : (current !== null && current.plan !== undefined && current.plan !== null ? current.plan : {})
      const shellSpec = shellPlan.spec || {}
      const sectionList = Array.isArray(shellPlan.sections) ? shellPlan.sections : []
      const totalBars = sectionList.reduce((sum, section) => sum + (Number(section.bars) || 0), 0)
      const shellTotals = shellPlan.totals || {}
      const shellComposition = current !== null && current.composition !== undefined && current.composition !== null ? current.composition : null
      const transportReadouts = computeTransportReadouts(current, shellPlan, shellComposition)
      // 节拍器 BPM：从走带读数里取，保证和界面显示一致
      const metronomeBpm = transportBpmFallback((transportReadouts.find(([label]) => label === 'BPM') || [])[1])
      useEffect(() => {
        if (metronomeOn === false) return undefined
        if (typeof window === 'undefined') return undefined
        const Ctx = window.AudioContext || window.webkitAudioContext
        if (Ctx === undefined) return undefined
        const ctx = new Ctx()
        const beatMs = 60000 / Math.max(40, Math.min(240, metronomeBpm))
        let beat = 0
        const tick = () => {
          const osc = ctx.createOscillator()
          const gain = ctx.createGain()
          osc.frequency.value = beat % 4 === 0 ? 1600 : 1000
          gain.gain.setValueAtTime(0.0001, ctx.currentTime)
          gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + 0.005)
          gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.06)
          osc.connect(gain)
          gain.connect(ctx.destination)
          osc.start()
          osc.stop(ctx.currentTime + 0.07)
          beat += 1
        }
        tick()
        const timer = setInterval(tick, beatMs)
        return () => { clearInterval(timer); try { ctx.close() } catch { /* 忽略 */ } }
      }, [metronomeOn, metronomeBpm])
      const transportMinimal = simpleMode === true
      const transport = div('mwb-transport' + (transportMinimal ? ' is-minimal' : ''), { key: 'transport' }, [
        h('button', {
          key: 'play',
          type: 'button',
          className: 'mwb-play',
          'aria-label': current === null ? '未打开工程' : '试听当前工程的 mix.wav',
          title: current === null ? '先打开或新建工程' : '试听 mix.wav',
          disabled: current === null,
          onClick: () => playMix(),
        }, '▶'),
        div('mwb-transport-id', { key: 'nm' }, [
          div('mwb-transport-name', { key: 'n' }, current === null ? '未打开工程' : String(shellPlan.title || current.slug)),
          div('mwb-transport-sub', { key: 's' }, current === null ? '先生成蓝图' : String(shellSpec.genreLabel || shellSpec.genreId || 'pop') + ' · ' + String(current.slug)),
        ]),
        transportMinimal ? null : div('mwb-readouts', { key: 'ro' }, transportReadouts.map(([label, value]) => {
          const editable = label === 'BPM' || label === 'KEY' || label === 'METER'
          const isEditing = editingField === label
          if (isEditing) {
            return div('mwb-readout is-editing', { key: 'r-' + label }, [
              span('mwb-readout-label', { key: 'l' }, label),
              h('input', {
                key: 'i',
                className: 'mwb-readout-input',
                value: fieldDraft,
                autoFocus: true,
                'aria-label': label + ' 新值',
                onChange: (event) => setFieldDraft(event.target.value),
                onKeyDown: (event) => {
                  if (event.key === 'Enter') { applyTransportEdit(label, fieldDraft) }
                  if (event.key === 'Escape') { setEditingField(''); setFieldDraft('') }
                },
              }),
              div('mwb-row', { key: 'a' }, [
                button('确定', () => applyTransportEdit(label, fieldDraft), { small: true, primary: true, disabled: busy !== '' }),
                button('取消', () => { setEditingField(''); setFieldDraft('') }, { small: true, ghost: true }),
              ]),
            ])
          }
          if (editable === false || current === null) {
            return div('mwb-readout', { key: 'r-' + label, title: label }, [
              span('mwb-readout-label', { key: 'l' }, label),
              span('mwb-readout-value', { key: 'v' }, value),
            ])
          }
          return h('button', {
            key: 'r-' + label,
            type: 'button',
            className: 'mwb-readout is-clickable',
            title: '点击修改 ' + label + '（会重新作曲并渲染）',
            disabled: busy !== '',
            onClick: () => { setEditingField(label); setFieldDraft(value === '—' ? '' : String(value)) },
          }, [
            span('mwb-readout-label', { key: 'l' }, label),
            span('mwb-readout-value', { key: 'v' }, value + ' ✎'),
          ])
        })),
        transportMinimal ? null : div('mwb-transport-spacer', { key: 'sp' }),
        transportMinimal ? null : h('button', {
          key: 'metro',
          type: 'button',
          className: 'mwb-toggle' + (metronomeOn ? ' is-on' : ''),
          'aria-pressed': metronomeOn ? 'true' : 'false',
          title: '节拍器：按当前 BPM 打拍（每 4 拍重音）',
          onClick: () => setMetronomeOn(metronomeOn === false),
        }, metronomeOn ? '♩ 节拍器 开' : '♩ 节拍器'),
        transportMinimal ? null : h('button', {
          key: 'loop',
          type: 'button',
          className: 'mwb-toggle' + (loopOn ? ' is-on' : ''),
          'aria-pressed': loopOn ? 'true' : 'false',
          title: '循环：播放到终点回到起点',
          onClick: () => setLoopOn(loopOn === false),
        }, loopOn ? '↻ 循环 开' : '↻ 循环'),
        transportMinimal || loopOn === false ? null : div('mwb-loop-range', { key: 'lr' }, [
          span('mwb-readout-label', { key: 'l1' }, '起'),
          h('input', { key: 's', className: 'mwb-loop-input', type: 'number', min: 0, step: 0.5, value: loopStart, 'aria-label': '循环起点（秒）', onChange: (event) => setLoopStart(Number(event.target.value) || 0) }),
          span('mwb-readout-label', { key: 'l2' }, '止'),
          h('input', { key: 'e', className: 'mwb-loop-input', type: 'number', min: 0, step: 0.5, value: loopEnd, 'aria-label': '循环终点（秒）', onChange: (event) => setLoopEnd(Number(event.target.value) || 0) }),
        ]),
        transportMinimal ? null : button('工程 ▾', () => setShowProjectMenu(showProjectMenu === false), { small: true, ghost: true, 'aria-expanded': showProjectMenu ? 'true' : 'false' }),
        transportMinimal || showProjectMenu === false ? null : div('mwb-popover', { key: 'menu', role: 'dialog', 'aria-label': '工程设置' }, [
          div('mwb-note', { key: 'hint' }, '项目位置决定文件写到哪里：留空用会话工作目录，实际写入 <目录>/.music-hub/。仓库模式下是 <home>/projects/<slug>/。'),
          toolbar,
          div('mwb-row', { key: 'close' }, [button('收起', () => setShowProjectMenu(false), { small: true, ghost: true })]),
        ]),
])

      const stepDone = computeStepDone(current, composition, lyrics, notationReport, qc)
      const stepsNow = stepDone.findIndex((flag) => flag === false)
      const steps = div('nav', { key: 'steps', className: 'mwb-steps', 'aria-label': '制作步骤' }, [
        ['1 · 方向', '风格与年代', 'plan'],
        ['2 · 作曲', '和弦与旋律', 'compose'],
        ['3 · 词与人声', '韵脚 · 声纹', 'lyrics'],
        ['4 · 母带与交付', '响度 · 分轨', 'master'],
      ].map(([label, hint, target], index) => h('button', {
        key: 'step-' + index,
        type: 'button',
        className: 'mwb-step' + (stepDone[index] ? ' is-done' : '') + (stepsNow === index ? ' is-now' : ''),
        onClick: () => { setSimpleMode(false); persistMode(false); setTab(target) },
        title: '跳到「' + hint + '」',
      }, [span('mwb-step-label', { key: 'b' }, label), span('mwb-step-hint', { key: 'h' }, hint)])))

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
          const live = trackLevels !== null && Array.isArray(trackLevels.stems) ? trackLevels.stems.find((entry) => entry.id === stem) : null
          const level = live === undefined || live === null ? 30 + ((index * 17) % 55) : Math.round(live.norm * 100)
          const levelLabel = live === undefined || live === null ? '示意' : String(live.rmsDb) + ' dB'
          return div('mwb-track', { key: 'tr-' + stem }, [
            div('mwb-track-head', { key: 'h' }, [
              span('', { key: 'n' }, String(stem)),
              span('mwb-track-patch', { key: 'p' }, patch === null ? String(patchId) : String(patch.label || patchId)),
            ]),
            div('mwb-meter', { key: 'm', role: 'img', 'aria-label': String(stem) + ' 电平 ' + levelLabel + '，' + String(level) + '%' }, [
              div('mwb-meter-fill', { key: 'f', style: { width: String(level) + '%' } }),
            ]),
          ])
        })

      const rail = div('aside', { key: 'rail', className: 'mwb-rail', 'aria-label': '产物与轨道' }, [
        div('mwb-rail-title', { key: 'at' }, '产物'),
        artifacts === null || artifacts.exists !== true
          ? div('mwb-note', { key: 'ae' }, current === null ? '还没有工程' : '还没有产物：生成一次就会有')
          : div('', { key: 'ab' }, [
            div('mwb-note', { key: 'dir', className: 'mwb-path' }, String(artifacts.dir)),
            ...artifacts.files.filter((file) => /\.wav$/i.test(file.name)).slice(0, 3).map((file) => div('mwb-artifact-row', { key: 'artifact-row-' + file.name }, [
              span('', { key: 'n', className: 'mwb-artifact-name' }, String(file.name) + ' · ' + String(Math.max(1, Math.round(file.bytes / 1024))) + 'KB'),
              h('audio', {
                key: 'a',
                className: 'mwb-audio is-artifact',
                controls: true,
                preload: 'none',
                src: buildAudioUrl(current.slug, projectDirOfCurrent(current, projectDir), String(file.name)),
                'aria-label': '试听 ' + String(file.name),
              }),
              button(referencePath === file.name ? '已是参考' : '设为参考', () => { setReferencePath(String(file.name)); setNotice('参考曲：' + String(file.name) + '（用「按参考曲做母带」时使用）') }, { small: true, ghost: true }),
            ])),
            ...artifacts.files.filter((file) => !/\.wav$/i.test(file.name)).slice(0, 5).map((file) => span('mwb-artifact', { key: file.name }, String(file.name) + ' · ' + String(Math.max(1, Math.round(file.bytes / 1024))) + 'KB')),
            artifacts.files.length === 0 ? span('mwb-note', { key: 'none' }, '目录在，但还没有文件') : null,
          ]),
        div('mwb-row', { key: 'ar' }, [
          button('刷新产物', loadArtifacts, { small: true, ghost: true, disabled: current === null }),
          referencePath === '' || current === null ? null : button('按参考曲做母带', masterWithReference, { small: true, disabled: busy !== '' }),
        ]),
        div('mwb-rail-title', { key: 't' }, '轨道 · ' + String(trackRows.length)),
        trackRows.length === 0 ? span('mwb-note', { key: 'e' }, '还没有作曲') : null,
        ...trackRows,
      ])

      const timeline = div('div', { key: 'timeline', className: 'mwb-timeline', role: 'list', 'aria-label': '段落时间轴' }, (
        sectionList.length === 0
          ? [span('mwb-note', { key: 'empty' }, '还没有段落：生成蓝图后这里会出现 Intro / Verse / Chorus 的时间轴')]
          : sectionList.map((section, index) => div('mwb-seg' + ((Number(section.energy) || 0) >= 80 ? ' mwb-seg-energy' : ''), { key: 'seg-' + index, role: 'listitem' }, [
            div('mwb-seg-row', { key: 'row' }, [
              span('mwb-seg-label', { key: 'l' }, String(section.label || section.kind || '段落')),
              span('mwb-seg-bars', { key: 'b' }, String(section.bars) + ' 小节'),
            ]),
            div('mwb-seg-meter', { key: 'm', role: 'img', 'aria-label': '能量 ' + String(Number(section.energy) || 0) + '%' }, [
              div('', { key: 'i', style: { width: String(Math.max(4, Math.min(100, Number(section.energy) || 0))) + '%' } }),
            ]),
          ]))
      ))

      // ---- 简单模式：一张卡说清楚「能做什么、怎么开始」 ----
      const simpleTitle = current !== null && current.plan !== undefined && current.plan !== null ? String(current.plan.title || current.slug) : ''
      const simpleBpm = current !== null && current.plan !== undefined && current.plan !== null && current.plan.bpm !== undefined ? String(current.plan.bpm) : '—'
      const simpleKey = current !== null && current.plan !== undefined && current.plan !== null && current.plan.key !== undefined ? String(current.plan.key) : '—'
      const simpleSections = current !== null && current.plan !== undefined && current.plan !== null && Array.isArray(current.plan.sections) ? current.plan.sections.length : 0
      // 录音状态：让用户明确知道「在录 / 录了多久 / 有没有声音」，并能随时停
      const recorderPercent = recorder != null && recorder.max > 0 ? Math.min(100, Math.round((recorder.elapsed / recorder.max) * 100)) : 0
      const recorderBar = div('div', { key: 'rec', className: 'mwb-rec' + (recorder.active ? ' is-live' : ''), role: 'status', 'aria-live': 'polite' }, [
        div('mwb-rec-head', { key: 'h' }, [
          span('mwb-rec-dot', { key: 'd', 'aria-hidden': 'true' }),
          span('mwb-rec-text', { key: 't' }, recorder.active
            ? '录音中 ' + recorder.elapsed.toFixed(1) + ' / ' + String(recorder.max) + ' 秒'
            : '未在录音'),
          recorder.active ? button('停止并分析', () => { if (typeof RECORDER.stop === 'function') RECORDER.stop() }, { small: true }) : null,
        ]),
        div('mwb-rec-track', { key: 'p', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': recorderPercent, 'aria-label': '录音进度' }, [
          div('mwb-rec-fill', { key: 'f', style: { width: String(recorderPercent) + '%' } }),
        ]),
        div('mwb-rec-meter', { key: 'm', role: 'img', 'aria-label': '输入电平 ' + String(Math.round(recorder.level * 100)) + '%' }, [
          div('mwb-rec-level', { key: 'l', style: { width: String(Math.round(recorder.level * 100)) + '%' } }),
        ]),
        h('span', { key: 'hint', className: 'mwb-note' }, recorder.active
          ? (recorder.level < 0.04 ? '没有检测到声音：靠近麦克风、大声一点' : '有声音，继续')
          : '点下面的按钮开始；录完会自动分析'),
      ])

      const simplePanel = div('mwb-simple', { key: 'simple' }, [
        busy === '' ? null : div('mwb-card', { key: 'progress', role: 'status', 'aria-live': 'polite' }, [
          div('mwb-note', { key: 't' }, '正在处理：' + busy + '（完成后结果会出现在下面，产物写在 F:\\AI-Music-Hub\\projects\\ 下）'),
          div('mwb-bar', { key: 'b' }, [div('mwb-bar-fill', { key: 'f' })]),
        ]),
        div('mwb-card', { key: 'make' }, [
          div('mwb-cardtitle', { key: 't' }, '用一句话做一首歌'),
          div('mwb-note', { key: 'h' }, (current === null ? '还没有工程？不用先建：直接在下面描述，一次点击就会建好并生成。' : '描述你想要的画面、情绪或参考；不用懂乐理。我负责出蓝图、和弦、旋律，并渲染一段可以听的小样。')),
          h('textarea', {
            key: 'brief',
            id: 'mwb-simple-brief',
            className: 'mwb-brief',
            value: brief,
            placeholder: '例：深夜开车回家，女声，城市流行，带一点怀旧；不要太吵。',
            onChange: (event) => setBrief(event.target.value),
          }),
          div('mwb-row', { key: 'chips' }, (catalog !== null && Array.isArray(catalog.genres) ? catalog.genres : []).slice(0, 6).map((entry) =>
            button(String(entry.label || entry.id).split(' ')[0], () => setGenreId(entry.id), { small: true, ghost: genreId === entry.id }))),
          div('mwb-row', { key: 'go' }, [
            button(busy === '' ? '生成一首歌' : busy, makeSong, { primary: true, disabled: busy !== '' }),
            span('mwb-note', { key: 's' }, '约 10–30 秒 · 全部在本机完成'),
          ]),
        ]),
        div('mwb-card', { key: 'hum' }, [
          div('mwb-cardtitle', { key: 't' }, '或者：哼一段，我接着写'),
          div('mwb-note', { key: 'n' }, '对着麦克风哼 4–6 个音（6 秒）。我识别出音高，用它的调与音域生成一首歌。'),
          recorder.active && recorder.kind === 'hum' ? recorderBar : null,
          div('mwb-row', { key: 'r' }, [
            button(busy === '' ? '开始哼唱（6 秒）' : busy, humToSong, { small: true, disabled: busy !== '' || recorder.active }),
            span('mwb-note', { key: 's' }, '不会唱也行：随便哼「嗯嗯嗯嗯」就可以'),
          ]),
          humResult === null ? null : div('', { key: 'out' }, [
            div('mwb-note', { key: 'title' }, '① 先听一下你刚才哼的：'),
            humResult.rel === '' ? div('mwb-note', { key: 'noaudio' }, '（这次没有拿到可回放的文件）') : h('audio', {
              key: 'clip',
              id: 'mwb-hum-audio',
              className: 'mwb-audio',
              controls: true,
              preload: 'auto',
              src: '/music-hub/clip?path=' + encodeURIComponent(String(humResult.rel)),
              'aria-label': '回放你哼的录音',
            }),
            div('mwb-note', { key: 'o' }, '② 认出的音：' + (humResult.notes || []).map((note) => String(note.name || note.midi)).join(' · ') + (humResult.dropped > 0 ? '（另有 ' + String(humResult.dropped) + ' 个低频噪声已忽略）' : '')),
            humResult.range === null ? null : div('mwb-note', { key: 'g' }, '音域 ' + String(humResult.range.lowName || '') + '–' + String(humResult.range.highName || '')),
            div('mwb-row', { key: 'go' }, [
              button('③ 用这段旋律生成一首歌', makeSong, { primary: true, small: true, disabled: busy !== '' }),
            ]),
          ]),
        ]),
        div('mwb-card', { key: 'model-card' }, [
          div('mwb-cardtitle', { key: 't' }, '用模型生成音频（ACE-Step 1.5）'),
          div('mwb-note', { key: 'n' }, current === null
            ? '先生成一首，或用上面的按钮建一个工程；模型会把工程的风格描述变成真实音频。'
            : '本机模型推理，不联网。CPU 上 8 秒音频约 90 秒；产物写到工程目录的 ace.wav。'),
          div('mwb-row', { key: 'r' }, [
            button(busy === '' ? '用模型生成 8 秒音频' : busy, makeWithModel, { small: true, primary: true, disabled: busy !== '' || current === null }),
            span('mwb-note', { key: 's' }, '模型：ACE-Step 1.5 · 权重 10.3GB 已在本机'),
          ]),
          aceOutput === '' ? null : h('audio', { key: 'a', className: 'mwb-audio', controls: true, preload: 'auto', src: '/music-hub/clip?path=' + encodeURIComponent(String(aceOutput).replace(/^.*models[\\/]/, '')), 'aria-label': '试听模型生成的音频' }),
          aceOutput === '' ? null : div('mwb-note', { key: 'o', className: 'mwb-path' }, '模型产物：' + String(aceOutput)),
        ]),
        div('mwb-card', { key: 'clips' }, [
          div('mwb-cardtitle', { key: 't' }, '我的片段（' + String(clips.length) + '）'),
          div('mwb-note', { key: 'n' }, clips.length === 0
            ? '还没有片段。哼一段或说一段，就会自动存到这里，随时可以复用。'
            : '每次哼唱/录音都保存在本机仓库的 uploads/ 下，不会丢。点「用它做歌」把某一段带进当前工程。'),
          clips.length === 0 ? null : h('ul', { key: 'l', className: 'mwb-clip-list' }, clips.slice(0, 8).map((clip) => h('li', { key: clip.rel, className: 'mwb-clip' }, [
            h('span', { key: 'm', className: 'mwb-clip-meta' }, String(clip.kind === 'voice' ? '说话' : '哼唱') + ' · ' + String(clip.seconds || '?') + 's · ' + String(clip.createdAt || '').slice(5, 16).replace('T', ' ')),
            h('audio', { key: 'a', className: 'mwb-audio is-clip', controls: true, preload: 'none', src: '/music-hub/clip?path=' + encodeURIComponent(String(clip.rel)), 'aria-label': '回放片段' }),
            button('用它生成一首歌', () => useClip(clip), { small: true, disabled: busy !== '' }),
            button('删除', () => deleteClip(clip), { small: true, ghost: true }),
          ]))),
          div('mwb-row', { key: 'r' }, [
            button('刷新片段列表', loadClips, { small: true, ghost: true }),
            span('mwb-note', { key: 'p' }, '片段位置：仓库 uploads/ 目录'),
          ]),
        ]),
        div('mwb-card', { key: 'voice' }, [
          div('mwb-cardtitle', { key: 't' }, '录一句话，测你的声纹'),
          div('mwb-note', { key: 'n' }, '随便说 8 秒话（念一段歌词也行）。我会测出音域与音色，后面的旋律会按你的音域来写。'),
          recorder.active && recorder.kind === 'voice' ? recorderBar : null,
          div('mwb-row', { key: 'r' }, [
            button(busy === '' ? '开始录音（8 秒）' : busy, speakToVoice, { small: true, disabled: busy !== '' || recorder.active }),
            span('mwb-note', { key: 's' }, '只在本机分析，不上传云端'),
          ]),
          voiceResult === null ? null : div('mwb-note', { key: 'o' }, '音域 ' + String(voiceResult.lowName || voiceResult.low || '—') + '–' + String(voiceResult.highName || voiceResult.high || '—') + ' · 音色 ' + String(voiceResult.timbre || voiceResult.character || '已记录')),
        ]),
        current === null ? null : div('mwb-card', { key: 'result' }, [
          div('mwb-cardtitle', { key: 't' }, '做好了：' + (simpleTitle === '' ? String(current.slug) : simpleTitle)),
          div('mwb-note', { key: 'n' }, 'BPM ' + simpleBpm + ' · ' + simpleKey + ' · ' + String(simpleSections) + ' 个段落'),
          div('mwb-note', { key: 'path' }, '产物目录：' + (current !== null && current.file !== undefined ? String(current.file).replace(/[\\/][^\\/]+$/, '') : '—') + '（mix.wav / composition.mid / stems/）'),
          composition === null
            ? div('mwb-note', { key: 'nomix' }, '还没有可播放的小样：点上面的「生成一首歌」它才会渲染 mix.wav')
            : h('audio', { key: 'a', id: 'mwb-simple-audio', className: 'mwb-audio', controls: true, preload: 'auto', src: '/music-hub/audio?slug=' + encodeURIComponent(String(current.slug)) + '&file=mix.wav', 'aria-label': '试听小样' }),
          div('mwb-row', { key: 'next' }, [
            button('听一遍', () => { const el = typeof document === 'undefined' ? null : document.getElementById('mwb-simple-audio'); if (el !== null) el.play() }, { small: true }),
            button('让我写歌词', () => { setTab('lyrics'); setSimpleMode(false); persistMode(false) }, { small: true, ghost: true }),
            button('给引擎的提示词', () => { setTab('prompt'); setSimpleMode(false); persistMode(false) }, { small: true, ghost: true }),
            button('导出交付包', doExport, { small: true, ghost: true, disabled: busy !== '' }),
          ]),
        ]),
        div('mwb-card', { key: 'what' }, [
          div('mwb-cardtitle', { key: 't' }, '它还能做什么'),
          h('ul', { key: 'l', className: 'mwb-findings' }, [
            '换一个风格或调：点上面风格按钮，再按一次「生成一首歌」',
            '改段落结构（多加一段副歌、缩短前奏）：进专业模式的「蓝图」',
            '写歌词 / 改韵脚：进专业模式的「歌词」',
            '测响度、导出给 Spotify 的交付包：进专业模式的「母带 / 交付」',
          ].map((line) => h('li', { key: line, className: 'mwb-finding' }, line))),
          div('mwb-row', { key: 'r' }, [
            button('进入专业模式', () => { setSimpleMode(false); persistMode(false) }, { small: true }),
          ]),
        ]),
      ])

      // ---- 使用向导：第一次进来把「能做什么 / 怎么上手 / 边界」讲清楚 ----
      function tabForLabel(label) {
        const map = {
          '会话': 'intake', '蓝图': 'plan', '作曲': 'compose', '歌词': 'lyrics',
          '提示词': 'prompt', '声纹': 'voice', '母带': 'master', '交付': 'deliver', '版本': 'takes',
        }
        return map[String(label)] || 'plan'
      }

      const guideSteps = [
        {
          title: '这是什么',
          body: '把一句描述或一段哼唱，做成一整套可以直接用的歌曲素材：蓝图、和弦、旋律、歌词、母带、交付包。全部在本机完成，不上传音频。',
          bullets: ['不需要懂乐理：会描述感觉就行', '不需要装 DAW：和弦与多轨 MIDI 自动生成', '不替代引擎出声：它产出的是可执行的制作指令与素材'],
        },
        {
          title: '它能给你什么',
          body: '九个分区，各管一件事。点下面任意一项可跳到对应分区。',
          capabilities: [
            ['会话', '不知道怎么描述时，一问一答把需求问清楚'],
            ['蓝图', 'BPM / 调 / 拍号 / 段落 / 每段能量与配器'],
            ['作曲', '和弦 + 旋律 + 贝斯 + 鼓 + 对位；多轨 MIDI 与分轨 WAV'],
            ['歌词', '韵脚、韵式、压行、钩子、避陈词检查'],
            ['提示词', '给 Suno / Udio / ACE-Step 用的风格与歌词提示词'],
            ['声纹', '实测音域与音色，给转调与咬字建议'],
            ['母带', '响度 / 真峰 / LRA 测量与跨平台交付目标'],
            ['交付', '打包分轨、MIDI、歌词、说明'],
            ['版本', 'A/B 对比与快照回放'],
          ],
        },
        {
          title: '三步上手',
          body: '第一次做，照这个顺序走一遍就有成品。',
          bullets: ['① 在「蓝图」里写一句话，或点「会话」让它问你几道题', '② 点「生成蓝图」，拿到 BPM、调、段落结构', '③ 去「作曲」生成，底部播放条可以试听；不满意就点「高级设置」改参数再来'],
        },
        {
          title: '边界（先说清楚）',
          body: '这些是我做不到或不该冒充的事，避免你按错误预期使用。',
          bullets: ['不生成人声、不克隆声音；本地渲染的是合成器小样，用来听结构', '方言、年代、音色都是近似推断，不是鉴定结论', '不联网、不调用云端模型；外部引擎需要你自己装并启动'],
        },
      ]
      const guideCurrent = guideSteps[Math.min(guideStep, guideSteps.length - 1)]
      const guideCard = guideOpen !== true ? null : div('div', { key: 'guide', className: 'mwb-guide-backdrop', role: 'dialog', 'aria-modal': 'true', 'aria-label': '使用向导' }, [
        div('div', { key: 'card', className: 'mwb-guide' }, [
          div('mwb-guide-head', { key: 'h' }, [
            span('mwb-guide-count', { key: 'c' }, String(guideStep + 1) + ' / ' + String(guideSteps.length)),
            button('关闭', () => { setGuideOpen(false); try { window.localStorage.setItem('music-hub:guide-seen', '1') } catch { /* 忽略 */ } }, { small: true, ghost: true }),
          ]),
          h('h2', { key: 't', className: 'mwb-guide-title' }, guideCurrent.title),
          h('p', { key: 'b', className: 'mwb-guide-body' }, guideCurrent.body),
          guideCurrent.capabilities === undefined ? null : div('mwb-cap-grid', { key: 'caps' }, guideCurrent.capabilities.map(([label, description]) =>
            h('button', {
              key: label,
              type: 'button',
              className: 'mwb-cap',
              onClick: () => { setTab(tabForLabel(label)); setGuideOpen(false) },
            }, [h('b', { key: 'l' }, label), h('span', { key: 'd' }, description)]))),
          guideCurrent.bullets === undefined ? null : h('ul', { key: 'ul', className: 'mwb-findings' }, guideCurrent.bullets.map((line) => h('li', { key: line, className: 'mwb-finding' }, line))),
          div('mwb-guide-actions', { key: 'a' }, [
            button('跳过', () => { setGuideOpen(false); try { window.localStorage.setItem('music-hub:guide-seen', '1') } catch { /* 忽略 */ } }, { ghost: true, small: true }),
            guideStep > 0 ? button('上一步', () => setGuideStep(guideStep - 1), { ghost: true, small: true }) : null,
            guideStep < guideSteps.length - 1
              ? button('下一步', () => setGuideStep(guideStep + 1), { primary: true, small: true })
              : button('开始做第一首歌', () => { setGuideOpen(false); setTab('plan'); try { window.localStorage.setItem('music-hub:guide-seen', '1') } catch { /* 忽略 */ } }, { primary: true, small: true }),
          ]),
        ]),
      ])

      // 波形 + 播放头：点击可定位（seek），有波形就画真实峰值，没有就画一条基线。
      const waveWidth = 100
      const waveHeight = 28
      const peaks = waveformPeaks !== null && Array.isArray(waveformPeaks.peaks) ? waveformPeaks.peaks : []
      const progressRatio = duration > 0 ? Math.max(0, Math.min(1, playAt / duration)) : 0
      const waveformSvg = div('mwb-wave', {
        key: 'wave',
        role: 'slider',
        tabIndex: 0,
        'aria-label': '波形与播放位置',
        'aria-valuemin': 0,
        'aria-valuemax': 100,
        'aria-valuenow': Math.round(progressRatio * 100),
        onClick: (event) => {
          const audio = typeof document === 'undefined' ? null : document.getElementById('mwb-audio')
          if (audio === null || duration <= 0) return
          const rect = event.currentTarget.getBoundingClientRect()
          const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / Math.max(1, rect.width)))
          audio.currentTime = ratio * duration
        },
        onKeyDown: (event) => {
          const audio = typeof document === 'undefined' ? null : document.getElementById('mwb-audio')
          if (audio === null || duration <= 0) return
          if (event.key === 'ArrowRight') { audio.currentTime = Math.min(duration, audio.currentTime + 5); event.preventDefault() }
          if (event.key === 'ArrowLeft') { audio.currentTime = Math.max(0, audio.currentTime - 5); event.preventDefault() }
        },
      }, [
        peaks.length === 0
          ? h('svg', { key: 'empty', viewBox: '0 0 ' + waveWidth + ' ' + waveHeight, preserveAspectRatio: 'none', className: 'mwb-wave-svg', 'aria-hidden': 'true' }, [
            h('line', { key: 'l', x1: 0, y1: waveHeight / 2, x2: waveWidth, y2: waveHeight / 2, className: 'mwb-wave-baseline' }),
          ])
          : h('svg', { key: 'svg', viewBox: '0 0 ' + waveWidth + ' ' + waveHeight, preserveAspectRatio: 'none', className: 'mwb-wave-svg', 'aria-hidden': 'true' }, peaks.map(([min, max], index) => {
            const x = (index / peaks.length) * waveWidth
            const top = (1 - Math.max(0, max)) * (waveHeight / 2)
            const bottom = (1 - Math.min(0, min)) * (waveHeight / 2)
            const played = progressRatio > 0 && index / peaks.length <= progressRatio
            return h('rect', { key: 'p' + index, x, y: top, width: Math.max(0.4, waveWidth / peaks.length - 0.2), height: Math.max(0.6, bottom - top), className: 'mwb-wave-bar' + (played ? ' is-played' : '') })
          })),
        h('div', { key: 'head', className: 'mwb-wave-head', style: { left: (progressRatio * 100) + '%' } }),
      ])

      // ---- 可视化区：和弦轨 / 频谱 / 响度 / 音域 / 歌词对齐 ----
      const visuals = visualsData
      const chordList = visuals !== null && Array.isArray(visuals.chords) ? visuals.chords : []
      const currentChord = chordList.find((chord) => playAt >= chord.startSec && playAt < chord.endSec) || null
      const chordStrip = chordList.length === 0 ? null : div('div', { key: 'chords', className: 'mwb-chords', role: 'list', 'aria-label': '和弦轨' }, chordList.slice(0, 64).map((chord, index) => div(
        'mwb-chord' + (currentChord !== null && currentChord.startSec === chord.startSec ? ' is-now' : ''),
        { key: 'c' + index, role: 'listitem', title: chord.section + ' · ' + chord.roman },
        [span('', { key: 'n' }, chord.name), span('mwb-chord-roman', { key: 'r' }, chord.roman)],
      )))

      const spectrum = visuals !== null && Array.isArray(visuals.spectrum) ? visuals.spectrum : null
      const spectrumChart = spectrum === null ? null : div('div', { key: 'spec', className: 'mwb-mini', role: 'img', 'aria-label': '频谱（24 个对数频段）' }, [
        span('mwb-mini-title', { key: 't' }, '频谱'),
        h('svg', { key: 's', viewBox: '0 0 100 24', preserveAspectRatio: 'none', className: 'mwb-mini-svg', 'aria-hidden': 'true' }, spectrum.map((value, index) => h('rect', {
          key: 'b' + index, x: (index / spectrum.length) * 100, y: 24 - Math.max(1, value * 22), width: Math.max(0.8, 100 / spectrum.length - 0.4), height: Math.max(1, value * 22), className: 'mwb-mini-bar',
        }))),
      ])

      const loudness = visuals !== null && Array.isArray(visuals.loudness) ? visuals.loudness : null
      const lufsMin = -40
      const lufsMax = -5
      const loudnessChart = loudness === null ? null : div('div', { key: 'loud', className: 'mwb-mini', role: 'img', 'aria-label': '响度曲线（近似 LUFS）' }, [
        span('mwb-mini-title', { key: 't' }, '响度'),
        h('svg', { key: 's', viewBox: '0 0 100 24', preserveAspectRatio: 'none', className: 'mwb-mini-svg', 'aria-hidden': 'true' }, [
          h('polyline', {
            key: 'p',
            className: 'mwb-mini-line',
            points: loudness.map((point, index) => {
              const x = (index / Math.max(1, loudness.length - 1)) * 100
              const y = 24 - ((Math.max(lufsMin, Math.min(lufsMax, point.db)) - lufsMin) / (lufsMax - lufsMin)) * 22
              return x.toFixed(2) + ',' + y.toFixed(2)
            }).join(' '),
          }),
          h('line', { key: 't', x1: 0, y1: 24 - ((-14 - lufsMin) / (lufsMax - lufsMin)) * 22, x2: 100, y2: 24 - ((-14 - lufsMin) / (lufsMax - lufsMin)) * 22, className: 'mwb-mini-target' }),
        ]),
      ])

      const range = visuals !== null && visuals.range !== null && visuals.range !== undefined ? visuals.range : null
      const rangeChart = range === null ? null : div('div', { key: 'range', className: 'mwb-mini', role: 'img', 'aria-label': '旋律音域 ' + String(range.lowName) + ' 到 ' + String(range.highName) }, [
        span('mwb-mini-title', { key: 't' }, '音域'),
        h('svg', { key: 's', viewBox: '0 0 100 24', preserveAspectRatio: 'none', className: 'mwb-mini-svg', 'aria-hidden': 'true' }, [
          h('rect', { key: 'r', x: Math.max(0, (range.low - 36) / 48) * 100, y: 8, width: Math.max(2, (range.notes / 48) * 100), height: 8, className: 'mwb-mini-bar' }),
        ]),
        span('mwb-mini-note', { key: 'n' }, String(range.lowName) + '–' + String(range.highName)),
      ])

      const alignment = visuals !== null && Array.isArray(visuals.alignment) ? visuals.alignment : []
      const alignmentRow = alignment.length === 0 ? null : div('div', { key: 'align', className: 'mwb-align' }, alignment.slice(0, 8).map((entry, index) => span(
        'mwb-align-item' + (entry.ok === false ? ' is-warn' : ''),
        { key: 'a' + index, title: '目标音节 ' + String(entry.target) + ' · 旋律 ' + String(entry.melody) + ' 音' },
        String(entry.section) + ' ' + String(entry.melody) + (entry.ok === false ? '⚠' : ''),
      )))

      const visualsCard = visuals === null ? null : div('mwb-card', { key: 'visuals' }, [
        div('mwb-cardtitle', { key: 't' }, '和弦与可视化'),
        chordStrip,
        div('mwb-visuals-row', { key: 'row' }, [spectrumChart, loudnessChart, rangeChart]),
        alignmentRow,
        div('mwb-note', { key: 'n' }, currentChord === null ? String(visuals.note || '') : '当前和弦：' + currentChord.name + '（' + currentChord.roman + '）· ' + currentChord.section),
      ])

      return div('mwb-root' + (simpleMode ? ' is-simple' : ''), {}, [
        h('style', { key: 'style', dangerouslySetInnerHTML: { __html: CSS_TEXT } }),
        guideCard,
        transport,
        steps,
        nav,
        div('main', { key: 'main', className: 'mwb-main' }, [
          header,
          current === null
            ? div('mwb-card', { key: 'why-disabled' }, [
              div('mwb-cardtitle', { key: 't' }, '按钮为什么是灰的'),
              div('mwb-note', { key: 'n' }, '这个插件里大部分按钮需要在「已打开一个工程」后才可用。上面的工程下拉框是空的，或者你还没打开工程。'),
              div('mwb-row', { key: 'r' }, [
                button('去创建第一个工程', () => setTab('plan'), { primary: true, small: true }),
                button('查看最近日志', loadDiagnostics, { small: true, ghost: true }),
              ]),
            ])
            : null,
          diagnostics === null ? null : div('mwb-card', { key: 'diag' }, [
            div('mwb-cardtitle', { key: 't' }, '最近日志（排查用）'),
            div('mwb-note', { key: 'n' }, '共 ' + String(diagnostics.total || 0) + ' 条 · 按类型：' + Object.entries(diagnostics.byKind || {}).map(([kind, count]) => kind + '×' + count).join(' · ')),
            (diagnostics.failures || []).length === 0
              ? div('mwb-note', { key: 'ok' }, '没有失败记录')
              : h('ul', { key: 'f', className: 'mwb-findings' }, (diagnostics.failures || []).slice(-8).map((entry, index) => h('li', { key: 'f' + index, className: 'mwb-finding' }, String(entry.at || '').slice(11, 19) + ' · ' + String(entry.kind) + (entry.op ? '/' + entry.op : '') + ' · ' + String(entry.detail || entry.label || '')))),
          ]),
        error !== '' ? div('mwb-card', { key: 'error' }, div('mwb-note is-error', { className: 'mwb-note is-error' }, error)) : null,
        notice !== '' ? div('mwb-card', { key: 'notice' }, div('mwb-note', {}, notice)) : null,
        catalogError !== '' ? div('mwb-card', { key: 'cerr' }, div('mwb-note is-warn', {}, catalogError)) : null,
          (!simpleMode && current === null) ? div('mwb-card', { key: 'onboarding' }, [
            div('mwb-empty-state', { key: 'es' }, [
              h('h2', { key: 't' }, '还没有工程'),
              h('p', { key: 'p' }, '从下面任选一个开始。全部在本机完成，不上传音频。'),
              div('mwb-actions', { key: 'a' }, [
                h('button', { key: 'n', type: 'button', className: 'mwb-action', onClick: () => setTab('plan') }, [h('b', { key: 'b' }, '开始一首新歌'), span('', { key: 's' }, '描述一句感觉，生成蓝图与和弦')]),
                h('button', { key: 'i', type: 'button', className: 'mwb-action', onClick: () => setTab('intake') }, [h('b', { key: 'b' }, '哼一段 / 导入音频'), span('', { key: 's' }, '把一段旋律变成音阶内的候选')]),
                h('button', { key: 't', type: 'button', className: 'mwb-action', onClick: () => setTab('plan') }, [h('b', { key: 'b' }, '用模板起手'), span('', { key: 's' }, '从 18 个风格里挑一个起点')]),
              ]),
            ]),
          ]) : (simpleMode ? simplePanel : (panels[tab] || planPanel)),
          visualsCard,
        ]),
        rail,
        timeline,
        div('div', { key: 'player', className: 'mwb-player', role: 'region', 'aria-label': '播放条' }, [
          h('audio', {
            key: 'audio',
            id: 'mwb-audio',
            className: 'mwb-audio',
            controls: true,
            preload: 'none',
            src: current === null ? undefined : '/music-hub/audio?slug=' + encodeURIComponent(String(current.slug)) + '&file=mix.wav',
            'aria-label': '试听（mix.wav）',
            onTimeUpdate: (event) => setPlayAt(event.target.currentTime),
            onLoadedMetadata: (event) => setDuration(Number(event.target.duration) || 0),
          }),
          waveformSvg,
          div('mwb-player-now', { key: 'now' }, [
            h('b', { key: 'b' }, current === null ? '未打开工程' : String(shellPlan.title || current.slug) + ' · 第 1 版'),
            span('', { key: 's' }, current === null ? '生成蓝图后这里显示试听与导出' : (composition === null ? '还没有渲染 · 去「作曲」生成' : 'mix.wav · ' + String(shellSpec.bpm || '—') + ' BPM · ' + String(shellSpec.key || '—'))),
          ]),
          button('A/B 试听', () => setTab('intake'), { small: true, disabled: busy !== '' }),
          button('导出交付包', doExport, { small: true, disabled: busy !== '' || current === null }),
        ]),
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
            return ctx.slots.register({ name: 'main', key: PANEL_ID }, Panel)
          })
        }, 'ai-music-workbench: main panel')
      } catch (error) { void error }
    }

    class MwbBoundary extends React.Component {
    constructor(props) {
      super(props)
      this.state = { error: null, detail: '' }
    }
    static getDerivedStateFromError(error) {
      return { error: error === null || error === undefined ? '未知错误' : String(error.message || error) }
    }
    componentDidCatch(error, info) {
      try {
        logEvent('render-error', {
          ok: false,
          label: error === null || error === undefined ? 'unknown' : String(error.message || error),
          detail: info && info.componentStack ? String(info.componentStack).slice(0, 400) : '',
        })
      } catch { /* 忽略 */ }
    }
    render() {
      if (this.state.error !== null) {
        return h('div', { className: 'mwb-root mwb-crash' }, [
          h('div', { key: 'card', className: 'mwb-card' }, [
            h('div', { key: 't', className: 'mwb-cardtitle' }, '面板渲染失败（已捕获，不是白屏）'),
            h('div', { key: 'm', className: 'mwb-note is-error' }, this.state.error),
            h('div', { key: 'h', className: 'mwb-note' }, '把这段文字发给我即可定位；日志已写入 .music-hub/logs。'),
            h('button', { key: 'b', type: 'button', className: 'mwb-btn', onClick: () => { try { window.location.reload() } catch { /* 忽略 */ } } }, '重新加载面板'),
          ]),
        ])
      }
      return this.props.children
    }
  }

  function SafePanel(props) {
    return h(MwbBoundary, {}, h(SafeInner, props))
  }

  function SafeInner(props) {
    return h(Panel, props)
  }

  return { inject: ['slots'], apply: apply, Panel: SafePanel, __internals: {
    normalizeProject: normalizeProject, computeStepDone: computeStepDone, computeTransportReadouts: computeTransportReadouts, runSongChain: runSongChain, projectDirOfCurrent: projectDirOfCurrent, buildArtifactsUrl: buildArtifactsUrl, buildAudioUrl: buildAudioUrl, transportBpmFallback: transportBpmFallback,
        scoreImage, Panel: Panel } }
  },
})
