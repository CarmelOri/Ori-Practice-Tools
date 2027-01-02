# תרגול נגינה ותיאוריה – לתלמידים של אורי

Independent static Hebrew practice site, served via HTTPS on GitHub Pages. No accounts, tracking, external audio samples, recordings or runtime third-party requests; microphone pitch detection is local. Previous releases are preserved in Git history.

## Version 1.4
- Fretboard: compact two-group settings, narrower sticky open string column, independent preferences below the map, five subdued neck colours, chord/scale pitch summary, prominent root rings, optional degrees and note/degree labels. Optional one-octave arpeggio routes use actual MIDI pitches and physical string/fret positions, ascending root-to-root, in a bounded hand position; each route can be auditioned.
- Library: 101 voicings, 123 total distinct fingerings, curated alternate fingerings in the same card, teaching-oriented approximate popularity order, practical fingering difficulty estimates, collapsible colour legend and capo shape-first hierarchy. Fingerings and routes are computationally checked; physical comfort still requires a teacher's judgment.
- Metronome: four independent accent levels, synchronized visual pulses and direct BPM input; 1.3 strong accents migrate to the new strong level.
- Ear training: ordered interval playback, retained practice settings.
- Circle: family presets (triads, sevenths / sixths, extensions) and custom selections, clear correct/incorrect feedback, correct-chord audition and one retry without rewriting first-attempt scoring. Fixed circle placement.
- Five original procedural instrument models: register-dependent string modes, pickup/body response, attack and decay, bounded early-RMS normalization. Demonstrations interrupt old audio using a short fade and cancel scheduled notes. Individual fret/key clicks may overlap; no external audio or copyrighted compositions.
- Per-tool local preferences; the microphone is never started automatically. Responsive layout, reduced-motion fallback, no new server.
- Noto Sans Hebrew under included SIL Open Font License.

## Version 1.5
- Guitar, 4- and 5-string bass, categorized 17-scale catalog, full local arpeggio edge maps, isolated hand areas and individual complete ascending in-position paths. A root click shows its reachable branches; full maps represent local transitions, not necessarily a single playable hand position.
- Compact expandable/zoomable chord cards, string-by-string notes, degrees, capo aliases, slash chords and down/up/block playback with synchronized string indication. Recommended fingerings reflect teaching conventions, teacher preference and ergonomic judgment rather than verified popularity statistics. Musical facts cross-checked against JustinGuitar Essential Slash Chords and common open chord conventions; no source diagrams copied.
- Circle: genuine alternative chord interpretations selectable for rooted playback, fixed layout, interval construction modes; pitch-class exercise grades pitch distance, not enharmonic spelling.
- Metronome 1–400 BPM, five procedural click sounds, independent subdivisions, editable ring view, cyclic tempo trainer.
- Tuner: A4 calibration, 24-tone chromatic grid and offset target modes, plus 5-string bass range. Same local detector, minimum frequency extended to 27 Hz for low B.
- Custom original vector logo derived from Ori's sketch, more prominent navigation, no additional runtime external requests. Improved original synthetic isolated instruments and short feedback cues.

## Version 1.6 (independent preview)
- Separate GitHub Pages path and version-specific preference storage (initial import from the previous version). Root deployment stays at 1.5.
- Muted off-white light theme, switchable from the fixed header, accessible focus styles, custom tool icons, centered copyright, compact controls.
- Fretboard: compact upper choices; note/degree/step strip under the neck; advanced controls beneath; optgroup labels fixed; curved arpeggio edges.
- Chords: independent open and movable barre library. 12 curated templates (E/A families × six qualities), transposed by actual fret position. Every note and degree is derived from the sounding pitches; clicks on open strings use a larger transparent target. Fingerings should be physically checked by the teacher.
- Circle: equal-weight alternate harmonic readings and feedback beside next-question controls.
- Metronome: one clock for full and mini players; uninterrupted scheduling across internal route changes. Sound selection via buttons; ring focus follows the sector. Capturing microphone deliberately stops the metronome to prevent feedback/detection interference.
- Web Audio: request media playback audio session where supported, play-and-record only during microphone use, release input tracks and restore playback on exit; handle reported output device changes, resume interrupted context, manual reset button in metronome. Bluetooth routing remains managed by the OS. Actual iPad/BT routing needs verification on hardware.
- Synthesis: original isolated pitch models, modified pluck/hammer excitation, split harmonic envelopes, bridge/body filtering and short reflection. No samples or external services. The Noto Hebrew font license is also included at the repository root.

## Version 1.7 — תרגולטור
Independent release: compact fullscreen/focus mode, quieter light theme, approved logo, 30% nominal voice and click gain with a shared limiter. Fretboard: progressive widths, cyclic arpeggio paths, Hebrew/English note labels, three recognition drills, customizable triads and extensions. Chord library: movable D shapes, partial-barre diagrams, note/degree labels and inversion labels. Metronome: keyboard shortcut, clockwise ring and clarified automation. Ear: intervals, chords, scales, mixed practice and presets. Tuner: local monophonic pitch history, not polyphonic transcription. Circle: scale building, root marking, opt-in alternate interpretations. Existing releases remain unchanged.

## Version 1.8 (separate release)
Unified open/movable chord search, alternate fingerings; fretboard note-language and floating pitch-class view; individualized metronome subdivisions; ear-training inversion mode and reviewed-answer playback/piano; experimental polyphonic pitch-class heatmap; compact preference controls and rounded favicon.

Local regression test: run `node test-v1.8.cjs` in this directory. Checks cover the 122 existing chord shapes, 216 movable forms, alternate fingerings, capo sound and notation, scale spelling, inversion bass, rhythms from 1 to 400 BPM, chroma spectra and mono pitch estimates. Real microphone, speaker routing and device layout require device/browser tests.

## Version 1.9 (separate release)
- Four themes; smaller original logo assets; iOS fullscreen safe-area padding.
- Fretboard quiz marker, continuous arpeggio connections, draggable floating circle, responsive controls.
- Native SVG chord markers, touch swipe strumming, all-octave pitch-class playback, Hebrew and symbol search.
- 177 curated and computationally validated shapes (55 additional), 300 movable shapes.
- Advanced metronome layout and beat-boundary subdivision updates, ear-training slow playback and persistent optional piano, polyphonic tuner tracking, octave-independent per-string tuning, mixed note-circle practice.
- Run `node test-v1.9.cjs` for 13,269 music/data assertions. Open `qa-responsive.html` for simulated viewports and interaction checks. Physical device audio, iPadOS WebKit, touch and microphone performance still require device testing.

## Version 2.0 — independent release

- Rhythm practice has three routes: moving rhythm reading, rhythmic dictation (tap or drag notation tokens into measures), and echo imitation. Five difficulty levels, configurable meter, tempo, note values, count-in, metronome, slow playback, and original generated rhythms. Reading uses a continuous timeline with a fixed playhead, audio-clock timestamps, optional latency offset, and weighted feedback. Dictation accepts rhythmically equivalent attack sequences because short percussion cannot distinguish sustained values with the same onsets. The 7/8 meter is offered from level 2; compound 6/8 uses dotted-quarter BPM. Quintuplets and septuplets are whole group tokens. No simultaneous polyrhythm mode.
- Targulator branding, adaptive theme-tinted logo, compact introduction, optional About text, current page name in header, revised studio theme and iOS compact fallback.
- Fretboard marked-note answer styling, scale/chord position quiz, prominent next button, note labels and lower bass playback. Floating note circle remains available through navigation.
- Chord cards: equal baseline, independent lower label selections and alternative enharmonic / conventional chord symbols in a fading single title.
- Metronome: one ring-centered tempo control, unified counting direction, side controls remain on the right.
- Ear training: piano visible and piano playback by default, note labels, mixed inversions, clear start/next and feedback near controls. Bass audition is lowered for nonchord types.
- The earlier release directories and root are not modified.
- QA: run `node test-v1.9.cjs` and `node test-rhythm.cjs`; browser-based responsive checks at `qa-responsive.html`. Physical iPad, Bluetooth and timing calibration require device testing. Font licenses included; Noto Sans Hebrew license also preserved at repository root.
