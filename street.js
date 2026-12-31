// La page d'accueil de nos jeux : les panneaux viennent de games.json, les passants de img/walkers.json.
const SAY = {
	fr: { motto: 'Tous nos jeux de stickmen, à jouer ici.', note: 'Gratuit, sans compte. Tes sauvegardes restent dans ce navigateur.', credits: 'Crédits', close: 'Fermer',
		font: 'Police Baloo 2, licence OFL', play: 'Jouer', again: 'Reprendre', other: 'English', demo: 'démo', lost: 'La liste des jeux n\'est pas arrivée. Recharge la page.',
		solo: 'solo', coop: 'coop', duel: 'duel', online: 'en ligne', got_it: 'Compris',
		home: 'Pour jouer en plein écran : Partager, puis « Sur l\'écran d\'accueil ».',
		credits_text: 'Jeux, moteur de stickmen et décors faits maison, avec Godot et Blender. Une partie du code, des images et des sons a été faite avec l\'aide d\'une IA ; chaque jeu donne ses crédits.' },
	en: { motto: 'All our stickman games, playable right here.', note: 'Free, no account. Your saves stay in this browser.', credits: 'Credits', close: 'Close',
		font: 'Baloo 2 typeface, OFL licence', play: 'Play', again: 'Resume', other: 'Français', demo: 'demo', lost: 'The list of games did not arrive. Reload the page.',
		solo: 'solo', coop: 'co-op', duel: 'versus', online: 'online', got_it: 'Got it',
		home: 'To play full screen: Share, then “Add to Home Screen”.',
		credits_text: 'Games, stickman engine and scenery made in-house, with Godot and Blender. Some of the code, images and sounds were made with the help of AI; each game lists its credits.' },
};
const KEY = 'stickmen'; // ce que la page retient : la langue et le dernier jeu lancé
const kept = (() => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } })();
const keep = (more) => { Object.assign(kept, more); try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch { /* navigation privée */ } };
let tongue = kept.tongue in SAY ? kept.tongue : (navigator.language || 'fr').toLowerCase().startsWith('fr') ? 'fr' : 'en';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const finger = matchMedia('(hover: none)');
const list = document.getElementById('boards');
let games = [];

const node = (tag, cls, text) => { const made = document.createElement(tag); if (cls) made.className = cls; if (text) made.textContent = text; return made; };

function board(game) {
	const say = SAY[tongue];
	const item = node('li', 'board');
	const link = node('a');
	link.href = game.url;
	link.addEventListener('click', () => keep({ last: game.id }));
	const cover = node('div', 'cover');
	const image = node('img');
	Object.assign(image, { src: `img/${game.id}.webp`, alt: '', width: 960, height: 540, decoding: 'async' });
	cover.append(image);
	if (game.film) {
		const film = node('video');
		Object.assign(film, { muted: true, loop: true, playsInline: true, preload: 'none', src: `img/${game.id}.webm` });
		cover.append(film);
		// À la souris, l'extrait joue sous le pointeur ; au doigt, c'est `watch` qui choisit.
		link.film = (on) => {
			if (!on || calm.matches) { film.pause(); link.classList.remove('live'); return; }
			link.wants = true;
			film.play().then(() => link.classList.toggle('live', link.wants)).catch(() => {});
		};
		const live = (on) => { link.wants = on; link.film(on); };
		for (const [name, on] of [['pointerenter', true], ['focus', true], ['pointerleave', false], ['blur', false]]) link.addEventListener(name, () => { if (!finger.matches) live(on); });
	}
	const words = node('div', 'words');
	const modes = game.modes.map((mode) => say[mode]).join(', ');
	const foot = node('div', 'foot');
	foot.append(node('p', 'modes', modes[0].toUpperCase() + modes.slice(1)), node('span', 'play', kept.last === game.id ? say.again : say.play));
	words.append(node('h2', '', game.title), node('p', 'kind', game.kind[tongue] + (game.state === 'demo' ? ` (${say.demo})` : '')), node('p', 'pitch', game.pitch[tongue]), foot);
	link.append(cover, words);
	item.append(link);
	return item;
}

/** Au doigt, rien ne survole : l'extrait du panneau le mieux en vue joue tout seul, un à la fois, sauf connexion comptée. */
let eye = null;
function watch() {
	eye?.disconnect();
	if (!finger.matches || navigator.connection?.saveData) return;
	const links = [...list.querySelectorAll('.board a')].filter((link) => link.film);
	const seen = new Map();
	eye = new IntersectionObserver((all) => {
		for (const one of all) seen.set(one.target, one.intersectionRatio);
		const best = links.reduce((top, link) => ((seen.get(link) ?? 0) > (seen.get(top) ?? 0) + 0.02 ? link : top), links[0]);
		for (const link of links) {
			const on = link === best && seen.get(link) > 0.6;
			if (on !== (link.wants ?? false)) { link.wants = on; link.film(on); }
		}
	}, { threshold: [0, 0.3, 0.6, 0.8, 1] });
	for (const link of links) eye.observe(link);
}

function speak() {
	document.documentElement.lang = tongue;
	for (const one of document.querySelectorAll('[data-say]')) one.textContent = SAY[tongue][one.dataset.say];
	const other = document.querySelector('.tongue');
	other.textContent = SAY[tongue].other;
	other.lang = tongue === 'fr' ? 'en' : 'fr';
	list.replaceChildren(...games.map(board));
	watch();
}
document.querySelector('.tongue').addEventListener('click', () => { tongue = tongue === 'fr' ? 'en' : 'fr'; keep({ tongue }); speak(); });
document.getElementById('credits-open').addEventListener('click', () => document.getElementById('credits').showModal());
// iPhone et iPad : la page posée sur l'écran d'accueil s'ouvre sans barre, et les jeux avec elle.
const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const home = document.querySelector('.home');
home.hidden = !apple || navigator.standalone === true || kept.home === true;
document.getElementById('home-close').addEventListener('click', () => { home.hidden = true; keep({ home: true }); });
addEventListener('pageshow', (event) => { if (event.persisted) speak(); }); // retour d'un jeu : « Reprendre » est à jour

speak();
fetch('games.json').then((answer) => answer.json()).then((all) => { games = all.games; speak(); stroll(); })
	.catch(() => list.replaceChildren(node('li', 'lost', SAY[tongue].lost)));

// --- Les passants ---

async function stroll() {
	const canvas = document.getElementById('walkers');
	const street = document.getElementById('street');
	const [{ walkers }, sheet] = await Promise.all([fetch('img/walkers.json').then((answer) => answer.json()),
		new Promise((done, lost) => { const image = new Image(); image.onload = () => done(image); image.onerror = lost; image.src = 'img/walkers.webp'; })]).catch(() => [{ walkers: [] }]);
	if (!walkers.length) return;
	const pen = canvas.getContext('2d');
	const TALL = 0.14; // la taille d'un passant, en part de la hauteur de l'écran
	let wide, high, size;
	const fit = () => {
		const sharp = Math.min(devicePixelRatio || 1, 2);
		wide = street.firstElementChild.clientWidth; high = Math.round(innerHeight * 0.36);
		canvas.style.width = `${wide}px`; canvas.style.height = `${high}px`;
		canvas.width = Math.round(wide * sharp); canvas.height = Math.round(high * sharp);
		pen.setTransform(sharp, 0, 0, sharp, 0, 0);
		size = innerHeight * TALL / 170;
	};
	fit();
	addEventListener('resize', () => { fit(); if (calm.matches) draw(0); });
	// Chacun son allure et sa profondeur sur le trottoir ; un sur deux va dans l'autre sens.
	const people = walkers.map((one, n) => ({ one, back: n % 2 === 1, x: (n + 0.35 + 0.3 * Math.random()) / walkers.length * wide, deep: (n * 0.37) % 1, age: Math.random() * 9 }))
		.sort((a, b) => a.deep - b.deep);
	const draw = (step) => {
		pen.clearRect(0, 0, wide, high);
		for (const man of people) {
			const { one } = man;
			const scale = size * (0.94 + 0.1 * man.deep);
			man.age += step;
			man.x += (man.back ? -1 : 1) * one.speed * scale * step;
			const edge = 160 * scale;
			if (man.x > wide + edge) man.x = -edge; else if (man.x < -edge) man.x = wide + edge;
			const [x, y, w, h, dx, dy] = one.frames[Math.floor(man.age * one.fps) % one.frames.length];
			const foot = high - innerHeight * (0.147 - 0.022 * man.deep);
			pen.save();
			pen.translate(man.x, foot);
			pen.fillStyle = 'rgb(10 15 28 / .25)';
			pen.beginPath(); pen.ellipse(0, 0, 40 * scale, 8 * scale, 0, 0, 7); pen.fill();
			pen.scale(man.back ? -scale : scale, scale);
			pen.drawImage(sheet, x, y, w, h, dx, dy, w, h);
			pen.restore();
		}
	};
	let last = 0;
	const turn = (now) => { if (calm.matches) { draw(0); return; } draw(Math.min((now - last) / 1000, 0.05)); last = now; requestAnimationFrame(turn); };
	calm.addEventListener('change', () => { if (!calm.matches) requestAnimationFrame(turn); });
	requestAnimationFrame(turn);
}
