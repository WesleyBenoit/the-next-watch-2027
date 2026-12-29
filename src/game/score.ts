// One score belongs to one play session. Music is requested only after a gesture.
export class Score {
	private ctx?: AudioContext;
	private media?: HTMLAudioElement;
	private releaseMedia() {
		const player = this.media;
		this.media = undefined;
		if (player) {
			player.onerror = null;
			player.pause();
			player.removeAttribute("src");
			player.load();
		}
	}
	private live?: { voice: AudioBufferSourceNode; gain: GainNode };
	private revision = 0;
	private selected = "";
	private muted = false;
	private paused = false;
	private failed = false;
	constructor(private report: (mode: string) => void) {}
	private update() {
		this.report(
			this.muted
				? "off"
				: this.failed
					? "unavailable"
					: this.paused
						? "paused"
						: "on",
		);
	}
	private fade() {
		const last = this.live;
		if (last && this.ctx) {
			const t = this.ctx.currentTime;
			last.gain.gain.cancelScheduledValues(t);
			last.gain.gain.setValueAtTime(last.gain.gain.value, t);
			last.gain.gain.linearRampToValueAtTime(0, t + 0.6);
			last.voice.stop(t + 0.61);
			this.live = undefined;
		}
	}
	private async apply() {
		const id = ++this.revision;
		this.update();
		try {
			if (this.paused || this.muted) {
				this.media?.pause();
				await this.ctx?.suspend();
				return;
			}
			const src = `./score/${this.selected}.mp3`;
			if (typeof AudioContext === "undefined") {
				if (!this.media) {
					const player = new Audio(src);
					player.loop = true;
					player.volume = 0.54;
					player.onerror = () => {
						if (this.media === player) {
							this.failed = true;
							this.update();
						}
					};
					this.media = player;
				}
				await this.media.play();
				if (id === this.revision) {
					this.failed = false;
					this.update();
				}
				return;
			}
			this.ctx ??= new AudioContext();
			const ctx = this.ctx;
			if (ctx.state !== "running") await ctx.resume();
			if (id !== this.revision || this.live) return;
			const response = await fetch(src);
			if (!response.ok) throw Error("Score unavailable");
			const data = await ctx.decodeAudioData(await response.arrayBuffer());
			if (id !== this.revision) return;
			const voice = ctx.createBufferSource(),
				gain = ctx.createGain();
			voice.buffer = data;
			voice.loop = true;
			voice.connect(gain);
			gain.connect(ctx.destination);
			gain.gain.setValueAtTime(0, ctx.currentTime);
			gain.gain.linearRampToValueAtTime(0.54, ctx.currentTime + 0.45);
			voice.start();
			this.live = { voice, gain };
			this.failed = false;
			this.update();
		} catch {
			if (id === this.revision) {
				this.failed = true;
				this.update();
			}
		}
	}
	play(track: string) {
		this.releaseMedia();
		this.fade();
		this.selected = track;
		this.failed = false;
		this.paused = false;
		void this.apply();
	}
	toggle() {
		if (this.failed) {
			this.releaseMedia();
			this.failed = false;
			this.muted = false;
		} else this.muted = !this.muted;
		void this.apply();
	}
	pause(value: boolean) {
		this.paused = value;
		void this.apply();
	}
	close() {
		this.revision++;
		this.releaseMedia();
		this.live = undefined;
		this.paused = false;
		this.failed = false;
		this.selected = "";
		const ctx = this.ctx;
		this.ctx = undefined;
		if (ctx) void ctx.close().catch(() => {});
	}
}
