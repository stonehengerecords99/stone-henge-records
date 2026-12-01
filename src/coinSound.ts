const SRC = "/audio/coin-toss.wav?v=3";

type InlineAudio = HTMLAudioElement & { playsInline: boolean };

let player: InlineAudio | null = null;

function getPlayer() {
  if (!player) {
    player = new Audio(SRC) as InlineAudio;
    player.preload = "auto";
    player.playsInline = true;
  }
  return player;
}

export function warmCoinToss() {
  const audio = getPlayer();
  audio.load();
}

export function playCoinToss() {
  const audio = getPlayer();
  audio.pause();
  audio.currentTime = 0;
  const run = audio.play();
  if (run) {
    void run.catch(() => {
      const retry = new Audio(SRC) as InlineAudio;
      retry.playsInline = true;
      void retry.play();
    });
  }
}
