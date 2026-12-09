import { readFileSync, writeFileSync } from 'node:fs'

const path = 'tests/panel.smoke.mjs'
let text = readFileSync(path, 'utf8')

if (!text.includes('deliver tab shows the score preview')) {
  const oldChecks = `  ['no undefined in markup', !html.includes('undefined') && !html.includes('NaN')],
]`
  const newChecks = `  ['no undefined in markup', !html.includes('undefined') && !html.includes('NaN')],
]

// The 交付 tab must be able to show a rendered score: an <img> fed by an inline SVG data URI.
const svgDataUri = 'data:image/svg+xml;base64,' + Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="40"><rect width="120" height="40" fill="#fff"/></svg>').toString('base64')
const scoreHtml = renderToStaticMarkup(React.createElement(Panel, {
  __testDeliver: true,
  __testScore: { ok: true, bytes: 1234, pages: 2, dataUri: svgDataUri },
}))
checks.push(['deliver tab shows the score preview', scoreHtml.includes('mwb-svg') && scoreHtml.includes('data:image/svg+xml')])
checks.push(['score preview has an alt text', /<img[^>]*alt="[^"]+"/.test(scoreHtml)])
checks.push(['score card shows bytes and pages', scoreHtml.includes('1234') && scoreHtml.includes('2 页')])
checks.push(['no layout crash with a score', scoreHtml.includes('mwb-root')])`

  if (!text.includes(oldChecks)) {
    console.log('checks anchor missing')
    process.exit(1)
  }
  text = text.replace(oldChecks, newChecks)
  writeFileSync(path, text, 'utf8')
  console.log('smoke test extended')
} else {
  console.log('already extended')
}
