import { useState, useEffect } from "react";
import Header from "./components/Header";
import Switch from "./components/Switch";
import Disc from "./components/Disc";
import "./App.css"

const RARITY = [
  {id: "canon", label: "CANON", hint: "the names that define the genre."},
  {id: "mixed", label: "MIXED", hint: "well-known and cult acts alike."},
  {id: "deep", label: "DEEP", hint: "dug from the bottom of the crate."},
];

const SEED_GENRES = [
  "shoegaze", "dub techno", "vaporwave", "crust punk", "robotika", "boogaloo", "post-punk", "k-pop", "salsa", "indie folk",
]

const MOCK_RESULT_A = {
  category: "MATCHED",
  artist: "The Kilimanjaro Darkjazz Esemble",
  note: "Founders of dark jazz as a genre tag: they combine double bass, saxophone, and dense electronics to build oppressive, cinematic atmospheres closer to noise than to traditional jazz.",
  tags: ["dark jazz", "doom jazz", "ambient jazz"],
  tracks: [
    {title: "Darkjazz", album: "Dark jazz", year: 2007},
    {title: "They Came", album: "Dark jazz", year: 2007},
    {title: "Lucid", album: "Never Be Dragons", year: 2009},
  ],
  gateway: "Darkjazz",
};

const MOCK_RESULT_B = {
  category: "IDENTIFIED",
  meta: "97 listeners tagged this",
  song: "Wonderful World",
  songArtist: "Sam Cooke",
  tag: "Classic Soul",
  parent: "Soul",
  note: "The string arrangement, the warm voice, and the smooth swing place the song in classic 60s soul before any other subgenre.",
};

async function fetchArtistsForGenre(genreQuery) {
  const key = import.meta.env.VITE_LASTFM_API_KEY;
  const url = `https://ws.audioscrobbler.com/2.0/?method=tag.gettopartists&tag=${encodeURIComponent(genreQuery)}&api_key=${key}&format=json&limit=200`;
  const res = await fetch(url);
  const data = await res.json();
  return data;
}

async function fetchArtistInfo(artistName) {
  const key = import.meta.env.VITE_LASTFM_API_KEY;
  const url = `https://ws.audioscrobbler.com/2.0/?method=artist.getinfo&artist=${encodeURIComponent(artistName)}&api_key=${key}&format=json`;
  const res = await fetch(url);
  return res.json();
}

async function fetchArtistTopTracks(artistName) {
  const key = import.meta.env.VITE_LASTFM_API_KEY;
  const url = `https://ws.audioscrobbler.com/2.0/?method=artist.gettoptracks&artist=${encodeURIComponent(artistName)}&api_key=${key}&format=json&limit=3`;
  const res = await fetch(url);
  return res.json();
}

async function fetchArtistTopTags(artistName) {
  const key = import.meta.env.VITE_LASTFM_API_KEY;
  const url = `https://ws.audioscrobbler.com/2.0/?method=artist.gettoptags&artist=${encodeURIComponent(artistName)}&api_key=${key}&format=json`;
  const res = await fetch(url);
  return res.json();
}

async function fetchTrackTags(trackName, artistName) {
  const key = import.meta.env.VITE_LASTFM_API_KEY;
  const url = `https://ws.audioscrobbler.com/2.0/?method=track.gettoptags&track=${encodeURIComponent(trackName)}&artist=${encodeURIComponent(artistName)}&api_key=${key}&format=json`;
  const res = await fetch(url);
  return res.json();
}

async function searchTrackArtist(trackName) {
  const key = import.meta.env.VITE_LASTFM_API_KEY;
  const url = `https://ws.audioscrobbler.com/2.0/?method=track.search&track=${encodeURIComponent(trackName)}&api_key=${key}&format=json&limit=1`;
  const res = await fetch(url);
  const data = await res.json();
  const matches = data?.results?.trackmatches?.track;
  const first = Array.isArray(matches) ? matches[0] : matches;
  return first?.artist || '';
}

function stripHtml(text) {
  return text.replace(/<[^>]*>/g, '').split('.')[0] + '.';
}

function formatListeners(count) {
  const num = parseInt(count, 10);
  if (!num) return '';
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M listeners`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K listeners`;
  return `${num} listeners`;
}

function pickByRarity(artists, rarityLevel) {
  const total = artists.length;
  let pool = artists;

  if (rarityLevel === 'canon') {
    pool = artists.slice(0, Math.max(5, Math.ceil(total * 0.15)));
  } else if (rarityLevel === 'deep') {
    pool = artists.slice(Math.floor(total * 0.6));
  }

  const index = Math.floor(Math.random() * pool.length);
  return pool[index];
}

{/*---App starts here---*/}

function App() {
  const [mode, setMode] = useState("A");
  const [genre, setGenre] = useState("");
  const [rarity, setRarity] = useState("mixed");
  const [song, setSong] = useState("");
  const [artist, setArtist] = useState("");
  const [resultA, setResultA] = useState(null);
  const [resultB, setResultB] = useState(null);
  const [crateArtists, setCrateArtists] = useState(() => {
    try {
      const saved = localStorage.getItem('crate-artists');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [crateSongs, setCrateSongs] = useState(() => {
    try {
      const saved = localStorage.getItem('crate-songs');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [crateTab, setCrateTab] = useState('artists');
  const [toast, setToast] = useState('');
  const [rolling, setRolling] = useState(false);
  const [rollError, setRollError] = useState('');
  const [tagging, setTagging] = useState(false);
  const [tagError, setTagError] = useState('');

  useEffect(() => {
    localStorage.setItem('crate-artists', JSON.stringify(crateArtists));
  }, [crateArtists]);

  useEffect(() => {
    localStorage.setItem('crate-songs', JSON.stringify(crateSongs));
  }, [crateSongs]);

  function pickRandomGenre(){
    const index = Math.floor(Math.random() * SEED_GENRES.length);
    setGenre(SEED_GENRES[index]);
  }

  function pickChip(genreName){
    setGenre(genreName);
  }

  async function handleRoll(genreOverride) {
    const targetGenre = genreOverride || genre;
    if (!targetGenre.trim() || rolling) return;
    setRolling(true);
    setRollError('');

    const data = await fetchArtistsForGenre(targetGenre);
    const artists = data?.topartists?.artist || [];

    if (artists.length === 0) {
      setRollError(`No info found for "${targetGenre}" yet — try a different genre or subgenre.`);
      setRolling(false);
      return;
    }

    const randomIndex = Math.floor(Math.random() * artists.length);
    const picked = pickByRarity(artists, rarity);

    const [infoData, tracksData, tagsData] = await Promise.all([
      fetchArtistInfo(picked.name),
      fetchArtistTopTracks(picked.name),
      fetchArtistTopTags(picked.name),
    ]);

    const bio = infoData?.artist?.bio?.summary;
    const tracks = tracksData?.toptracks?.track || [];
    const tags = tagsData?.toptags?.tag || [];

    const newResult = {
      category: 'MATCHED',
      artist: picked.name,
      meta: formatListeners(infoData?.artist?.stats?.listeners),
      note: bio ? stripHtml(bio) : 'No description available yet for this artist.',
      tags: tags.slice(0, 3).map((t) => t.name),
      tracks: tracks.map((t) => ({ title: t.name })),
      gateway: tracks[0]?.name || '',
    };

    setResultA(newResult);
    setRolling(false);
  }

  async function handleTagIt() {
    if (song.trim().length < 3 || tagging) return;
    setTagging(true);
    setTagError('');

    let resolvedArtist = artist.trim();
    if (!resolvedArtist) {
      resolvedArtist = await searchTrackArtist(song);
    }

    if (!resolvedArtist) {
      setTagError(`No info found for "${song}" yet — try adding the artist name.`);
      setTagging(false);
      return;
    }

    const data = await fetchTrackTags(song, resolvedArtist);
    let tags = data?.toptags?.tag || [];
    let meta = '';

    if (tags.length > 0) {
      meta = `${tags[0].count} listeners tagged this`;
    } else {
      const artistData = await fetchArtistTopTags(resolvedArtist);
      tags = artistData?.toptags?.tag || [];
      meta = 'Based on the artist\'s overall genre';
    }

    if (tags.length === 0) {
      setTagError(`No info found for "${song}" yet — try a different song.`);
      setTagging(false);
      return;
    }

    const topTag = tags[0];

    const newResult = {
      category: 'IDENTIFIED',
      meta: meta,
      song: song,
      songArtist: resolvedArtist,
      tag: topTag.name,
      parent: topTag.name,
      note: `Tagged by the Last.fm community as ${topTag.name.toLowerCase()}.`,
    };

    setResultB(newResult);
    setTagging(false);
  }

  function handleFindArtists() {
    if (!resultB) return;
    setMode('A');
    setGenre(resultB.tag);
    handleRoll(resultB.tag);
  }

  function saveArtist() {
    if (!resultA) return;
    const alreadySaved = crateArtists.some((c) => c.artist === resultA.artist);
    if (alreadySaved) return;
    setCrateArtists((prev) => [
      { id: Date.now(), artist: resultA.artist, genre: resultA.tags[0] },
      ...prev,
    ]);
  }

  function saveTag() {
    if (!resultB) return;
    setCrateSongs((prev) => [
      { id: Date.now(), song: resultB.song, artist: resultB.songArtist, tag: resultB.tag },
      ...prev,
    ]);
  }

  function copyText(text) {
    try {
      navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }

  function flash(message) {
    setToast(message);
    setTimeout(() => setToast(''), 2000);
  }

  function exportCrate() {
    const lines =
      crateTab === 'artists'
        ? crateArtists.map((c) => `${c.artist} - ${c.genre}`)
        : crateSongs.map((c) => `${c.song} - ${c.artist} => ${c.tag}`);

    if (lines.length === 0) {
      flash('Nothing to copy yet');
      return;
    }
    const success = copyText(lines.join('\n'));
    flash(success ? 'Copied as plain text' : 'Browser blocked the clipboard');
  }

  function clearCrate() {
    if (crateTab === 'artists') {
      setCrateArtists([]);
    } else {
      setCrateSongs([]);
    }
    flash('List cleared');
  }

  return (
    <div className="app-shell" style={{"--accent" : mode === "A" ? "var(--marigold)" : "var(--mint)"}}>
      <Header rolls={0} saved={0} />
      <Switch mode={mode} onChange={setMode}/>
      <Disc spinning={mode === 'A' ? rolling : tagging} />
      {mode === "A" && (
        <>
          {/* input field */}
          <div className="field">
            <label htmlFor="genre" className="field-label">Genre or subgenre</label>
            <input
              id="genre"
              className="field-input"
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              placeholder="dark jazz, minimal wave, indie rock..."
              spellCheck="false"
            />
          </div>
          {/* rarity buttons */}
          <div className="rarity">
            {RARITY.map((r) => (
              <button
                key={r.id}
                type="button"
                className={`rarity-option ${rarity === r.id ? "is-active" : ""}`}
                onClick={() => setRarity(r.id)}
              >
                {r.label}
              </button>
            ))}
          </div>
          <p className="rarity-hint">
            {RARITY.find((r) => r.id === rarity).hint}
          </p>
          {/* actions buttons */}
          <div className="actions">
            <button type="button" className="btn-primary" onClick={() => handleRoll()}>Roll</button>
            <button type="button" className="btn-ghost" onClick={pickRandomGenre}>Random genre</button>
          </div>

          {rollError && <div className="alert">{rollError}</div>}

          {/* chips buttons */}
          <div className="chips">
            {SEED_GENRES.map((s) => (
              <button
                key={s}
                type="button"
                className="genre-option"
                onClick={() => pickChip(s)}
              >
                {s}
              </button>
            ))}
          </div>
          {resultA && (
            
            <article className="plate">
              <div className="plate-top">
                <span className="plate-category">{resultA.category}</span>
                <span className="plate-meta">{resultA.meta}</span>
              </div>
              <h2 className="plate-name">{resultA.artist}</h2>
              <p className="plate-note">{resultA.note}</p>
              <div className="plate-tags">
                {resultA.tags.map((t) => (
                  <span key={t} className="plate-tag">{t}</span>
                ))}
              </div>
              <div className="plate-rule"/>
              <p className="plate-section-label">Top tracks</p>
              <ol className="plate-tracks">
                {resultA.tracks.map((track, i) => (
                  <li key={track.title + i}>
                    <span className="track-title">{track.title}</span>
                  </li>
                ))}
              </ol>
              <p className="plate-gateway">
                <strong>Start with:</strong> {resultA.gateway}
              </p>
              <div className="plate-actions">
                <button type="button" className="btn-ink" onClick={saveArtist}>Save to the crate</button>
              </div>
            </article>

          )}
        </>
      )}
      {mode === "B" && (
        <>
          {/* input field song + artist*/}
          <div className="field">
            <label htmlFor="song" className="field-label">Song</label>
            <input
              id="song"
              className="field-input"
              value={song}
              onChange={(e) => setSong(e.target.value)}
              placeholder="Song title"
              spellCheck="false"
            />
            <label
              htmlFor="artist"
              className="field-label">
                Artist <em>(optional, improves accuracy)</em>
            </label>
            <input
              id="artist"
              className="field-input"
              value={artist}
              onChange={(e) => setArtist(e.target.value)}
              placeholder="Who plays it"
              spellCheck="false"
            />
          </div>
          {/* botón tag it*/}
          <button type="button" className="btn-primary" onClick={handleTagIt}>Tag it</button>
          <p className="live-note">
            {tagging ? 'Listening...' : song.trim().length < 3 ? 'Type and the tag appears on its own.' : 'Ready to tag.'}
          </p>
          {tagError && <div className="alert">{tagError}</div>}
          {resultB && (
            <article className="plate">
              <div className="plate-top">
                <span className="plate-category">{resultB.category}</span>
                <span className="plate-meta">{resultB.meta}</span>
              </div>
              <p className="plate-subline">
                {resultB.song} — <em>{resultB.songArtist}</em>
              </p>
              <h2 className="plate-name plate-name-tag">{resultB.tag}</h2>
              <p className="plate-parent">within {resultB.parent}</p>
              <p className="plate-note">{resultB.note}</p>
              <div className="plate-actions">
                <button type="button" className="btn-ink" onClick={saveTag}>Save to the crate</button>
                <button type="button" className="btn-ink-soft" onClick={handleFindArtists}>Find artists in this genre</button>
              </div>
            </article>
          )}
        </>
      )}

      <section className="crate">
        <div className="crate-head">
          <div className="crate-tabs">
            <button
              type="button"
              className={`crate-tab ${crateTab === 'artists' ? 'is-active' : ''}`}
              onClick={() => setCrateTab("artists")}
            >
              Artists <span>{crateArtists.length}</span>
            </button>
            <button
              type="button"
              className={`crate-tab ${crateTab === 'songs' ? 'is-active' : ''}`}
              onClick={() => setCrateTab('songs')}
            >
              Songs <span>{crateSongs.length}</span>
            </button>
          </div>
          <div className="crate-tools">
            <button type="button" className="btn-mini" onClick={exportCrate}>Copy list</button>
            <button type="button" className="btn-mini-danger" onClick={clearCrate}>Clear</button>
          </div>
        </div>

        {crateTab === 'artists' ? (
          crateArtists.length > 0 ? (
            <ul className="crate-list">
              {crateArtists.map((c) => (
                <li key={c.id}>
                  <span>{c.artist}</span>
                  <span className="crate-side">{c.genre}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="crate-empty">Roll a genre and save what's worth keeping. This is where the crate stacks up.</p>
          )
        ) : crateSongs.length > 0 ? (
          <ul className="crate-list">
            {crateSongs.map((c) => (
              <li key={c.id}>
                <span>{c.song} — <em>{c.artist}</em></span>
                <span className="crate-side">{c.tag}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="crate-empty">Tag songs in Mode B and they pile up here, ready to sort into playlists.</p>
        )}
      </section>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

export default App;