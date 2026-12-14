function credits() {
  const escapeText = (value) =>
    value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  const tracks = Array.from(document.querySelectorAll('audio'))
  const selections = tracks.map(
    (track, i) =>
      `<button data-do="listen ${i}" aria-pressed="${music.preview === track}"><span>${String(i < 11 ? i + 16 : i - 10).padStart(2, '0')}</span>${track.dataset.title}</button>`
  )
  const shelf = (name, from, to) =>
    `<h3>${name}</h3><div class="record-list">${selections.slice(from, to).join('')}</div>`
  const legal = Object.entries(notices)
    .map(([name, text]) => `<details><summary>${name}</summary><pre>${escapeText(text)}</pre></details>`)
    .join('')
  return frame(
    'Credits & licences',
    `<section class="credits">
    <div class="record-cover">${icon('compass', 36)}<div><small>Caribbean Trader · 3.6</small><h3>Music of the Free Sea</h3></div></div>
    <p>Listen for the same call across the water in Nella’s departure and the three endings. Each time, the shore answers differently.</p>
    <p><strong data-now-playing>${sound && music.volume ? 'Playing' : 'Music off'} · ${music.track.dataset.title}</strong><small data-artist>${music.track.dataset.artist || 'Caribbean Trader original score'}</small></p>
    <small>Tap a track to listen. Tap it again or go back to resume your music.</small>
    ${shelf('The story and the sea', 11, 21)}
    ${shelf('At the Salted Gull', 21)}
    ${shelf('From port to port', 0, 11)}
    <h3>Art and sound</h3>
    <p>Original illustrations and sprites generated with OpenAI image tools. Films created with Google Flow and Veo 3.1 Lite. Music rendered with custom synthesis and S. Christian Collins’s GeneralUser GS. Effects created live with Web Audio.</p>
    <p>Leis a Lurrighan performed by Ceili Moss, CC BY 3.0. Level-adjusted and converted to MP3. Full credits and sources below.</p>
    <h3>Licences and sources</h3>${legal}</section>`,
    'record-room',
    'settings'
  )
}
