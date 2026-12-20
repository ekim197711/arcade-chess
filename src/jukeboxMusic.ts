import { JUKEBOX_TRACKS, OUTCOME_TRACKS, musicSource, type MusicTrack, type OutcomeTrack } from "./jukeboxTracks.ts";

export type MusicCue = { id: string; track: OutcomeTrack };
type Song = { id: string; title: string };

/** Reuse one player. Preserve menu positions and play each match cue at most once. */
export function createJukebox(createAudio: () => HTMLAudioElement = () => new Audio(), isHidden: () => boolean = () => document.hidden, random: () => number = Math.random) {
  let audio: HTMLAudioElement | null = null;
  let scene: MusicTrack = "home";
  let volume = .45;
  let wanted = false;
  let attempt = 0;
  let pending = false;
  let selected: Song | undefined;
  let menuScene: MusicTrack | undefined;
  let playingCue: string | undefined;
  const heardCues = new Set<string>();
  const menus = new Map<MusicTrack, { cursor: number; time: number }>();
  const listeners = new Set<() => void>();

  function resetPlayRequest() {
    attempt++;
    pending = false;
  }

  function rememberPosition() {
    if (audio && menuScene) {
      const position = menus.get(menuScene);
      if (position) position.time = audio.ended ? 0 : audio.currentTime;
    }
  }

  function select(song: Song, time = 0) {
    resetPlayRequest();
    selected = song;
    if (audio) {
      audio.pause();
      audio.src = musicSource(song.id);
      audio.load();
      if (time > 0) audio.currentTime = time;
    }
    listeners.forEach(listener => listener());
  }

  function selectMenu(advance = false) {
    const tracks = JUKEBOX_TRACKS.filter(track => track.scene === scene);
    const previous = menus.get(scene);
    const cursor = previous === undefined ? Math.floor(random() * tracks.length) : (previous.cursor + Number(advance)) % tracks.length;
    const time = advance ? 0 : previous?.time ?? 0;
    menuScene = scene;
    playingCue = undefined;
    menus.set(scene, { cursor, time });
    select(tracks[cursor], time);
  }

  function play() {
    if (!audio || !wanted || isHidden() || pending || (!audio.paused && !audio.ended)) return;
    const request = ++attempt;
    pending = true;
    void audio.play().catch(() => {
      // Browsers can defer autoplay until the next user gesture.
    }).finally(() => {
      if (request === attempt) pending = false;
    });
  }

  function start(nextScene: MusicTrack = scene, cue?: MusicCue) {
    if (isHidden()) return;
    wanted = true;
    scene = nextScene;
    if (!audio) {
      audio = createAudio();
      audio.loop = false;
      audio.preload = "none";
      audio.volume = .3 * volume;
      audio.addEventListener("ended", () => {
        if (!wanted || isHidden()) return;
        selectMenu(!playingCue);
        play();
      });
      audio.addEventListener("error", () => {
        if (playingCue && wanted && !isHidden()) {
          selectMenu();
          play();
        }
      });
    }
    if (cue && !heardCues.has(cue.id)) {
      rememberPosition();
      heardCues.add(cue.id);
      playingCue = cue.id;
      menuScene = undefined;
      select(OUTCOME_TRACKS[cue.track]);
    } else if (!playingCue || playingCue !== cue?.id) {
      if (menuScene !== scene || audio.ended) {
        rememberPosition();
        selectMenu(audio.ended && menuScene === scene);
      }
    } else if (audio.ended) {
      selectMenu();
    }
    play();
  }

  function stop() {
    wanted = false;
    resetPlayRequest();
    audio?.pause();
  }

  return {
    start, stop,
    next(nextScene: MusicTrack = scene) {
      if (!selected || nextScene !== menuScene) { start(nextScene); return; }
      scene = nextScene;
      selectMenu(true);
      wanted = true;
      play();
    },
    setVolume(value: number) {
      volume = Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
      if (audio) audio.volume = .3 * volume;
    },
    isPlaying: () => wanted && !!audio && (!audio.paused || pending),
    getTitle: () => selected?.title ?? "",
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
  };
}

export const arcadeJukebox = createJukebox();
