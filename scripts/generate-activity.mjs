import { mkdir, writeFile } from 'node:fs/promises'

const response = await fetch('https://github.com/users/R4Y4N3/contributions', {
  signal: AbortSignal.timeout(15_000),
})
if (!response.ok) throw new Error(`GitHub contributions returned ${response.status}`)
const html = await response.text()
const days = [...html.matchAll(/<td\b[^>]*\bdata-date="(\d{4}-\d{2}-\d{2})"[^>]*\bdata-level="([0-4])"[^>]*>/g)]
  .map(([, date, level]) => ({ date, level: Number(level), day: Date.parse(date) / 86_400_000 }))
  .sort((a, b) => a.day - b.day)
if (days.length < 182) throw new Error('Expected at least 26 weeks of public contribution data')

const last = days.at(-1)
const start = last.day - new Date(last.date).getUTCDay() - 25 * 7
const reds = ['#30222a', '#633044', '#96354d', '#c64d65', '#f3899c']
const cells = days.filter(({ day }) => day >= start).map(({ day, level }) => {
  const i = day - start
  return `    <rect x="${33 + Math.floor(i / 7) * 18}" y="${45 + (i % 7) * 15}" width="13" height="11" rx="2" fill="${reds[level]}"/>`
}).join('\n')

const pulse = `  <path d="M34 39v108" stroke="#ffd0da" stroke-width="2" opacity="0">
    <animateTransform attributeName="transform" type="translate" from="0 0" to="458 0" dur="3s" repeatCount="3"/>
    <animate attributeName="opacity" values="0;.8;.8;0" keyTimes="0;.12;.84;1" dur="3s" repeatCount="3"/>
  </path>`

const card = (animated) => `<svg xmlns="http://www.w3.org/2000/svg" width="530" height="177" viewBox="0 0 530 177">
  <title>R4Y4N3’s public GitHub activity</title>
  <desc>Levels from the public contribution calendar for the 26 weeks ending ${last.date}.</desc>
  <rect x=".5" y=".5" width="529" height="176" rx="12" fill="#180f15" stroke="#70404e"/>
  <g font-family="ui-monospace, monospace" fill="#f7dce2" font-size="13">
    <text x="33" y="27">PUBLIC CONTRIBUTIONS</text>
    <text x="496" y="27" text-anchor="end">${last.date}</text>
    <text x="33" y="164">26 WEEKS</text>
    <text x="496" y="164" text-anchor="end">R4Y4N3</text>
  </g>
  <g>
${cells}
  </g>
${animated ? pulse + '\n' : ''}</svg>
`

await mkdir(new URL('../assets/', import.meta.url), { recursive: true })
for (const [name, animated] of [['activity.svg', true], ['activity-static.svg', false]]) {
  await writeFile(new URL(`../assets/${name}`, import.meta.url), card(animated))
}
