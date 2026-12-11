// Hope's Peak University's data (the page is HopesPeak.jsx): a Danganronpa college AU (the plan: ideas/danganronpa-college.md). Every Danganronpa
// character is at the university: the Danganronpa 2 class are juniors, the Danganronpa 1 class sophomores and the V3
// class freshmen. Ale (the Ultimate Biomedical Engineer) is a freshman of my own. Portraits and report cards come from
// the Danganronpa Wiki (danganronpa.fandom.com), read live and never saved here.

export const HOPES_PEAK = {
  id: 'hopespeak',
  title: 'Hope\'s Peak University',
  kicker: 'A DANGANRONPA COLLEGE AU',
  tagline: 'No killing game. Just classes nobody goes to, parties nobody planned, and Ale between her oldest friend and the Overlord of Ice.',
}

// The story's two kinds of chapter. The ids are the same as Ale's Awakening's (they share the chapters table),
// only the names differ: there's no game to follow here.
export const CHAPTER_KINDS = {
  canon: { label: 'Chapter', mark: '◆', color: '#ff2e88', hint: 'the main story' },
  extra: { label: 'Side story', mark: '✚', color: '#7dd3fc', hint: 'a scene off to one side' },
}

export const CHAPTER_HINTS = {
  canon: { title: 'Chapter title (say, Chapter 1: Orientation Week)', body: 'What happens, the way Ale lived it…' },
  extra: { title: 'Side story title (say, The Party Nobody Planned)', body: 'A night, a hallway, a text she shouldn\'t have sent…' },
}

export const YEARS = [
  { id: 'junior', label: 'Juniors', one: 'Junior', from: 'The Danganronpa 2 class' },
  { id: 'sophomore', label: 'Sophomores', one: 'Sophomore', from: 'The Danganronpa 1 class' },
  { id: 'freshman', label: 'Freshmen', one: 'Freshman', from: 'The V3 class' },
]

// [name, Ultimate talent, major (a * is my pick for a background character), wiki page if it isn't the name]
const JUNIORS = [
  ['Hajime Hinata', 'Reserve Course Student', 'Undeclared'],
  ['Nagito Komaeda', 'Ultimate Lucky Student', 'Philosophy'],
  ['Chiaki Nanami', 'Ultimate Gamer', 'Game Design'],
  ['Kazuichi Soda', 'Ultimate Mechanic', 'Mechanical Engineering'],
  ['Gundham Tanaka', 'Ultimate Breeder', 'Zoology'],
  ['Sonia Nevermind', 'Ultimate Princess', 'International Relations'],
  ['Fuyuhiko Kuzuryu', 'Ultimate Yakuza', 'Business Administration *'],
  ['Peko Pekoyama', 'Ultimate Swordswoman', 'Kinesiology *'],
  ['Akane Owari', 'Ultimate Gymnast', 'Exercise Science'],
  ['Nekomaru Nidai', 'Ultimate Team Manager', 'Sports Management'],
  ['Mikan Tsumiki', 'Ultimate Nurse', 'Nursing'],
  ['Ibuki Mioda', 'Ultimate Musician', 'Music Performance'],
  ['Hiyoko Saionji', 'Ultimate Traditional Dancer', 'Dance'],
  ['Mahiru Koizumi', 'Ultimate Photographer', 'Photojournalism'],
  ['Teruteru Hanamura', 'Ultimate Cook', 'Culinary Arts'],
  ['The Imposter', 'Ultimate Imposter', 'Theatre *', 'Ultimate Imposter'],
]
const SOPHOMORES = [
  ['Makoto Naegi', 'Ultimate Lucky Student', 'Communications'],
  ['Kyoko Kirigiri', 'Ultimate Detective', 'Criminology'],
  ['Byakuya Togami', 'Ultimate Affluent Progeny', 'Finance'],
  ['Toko Fukawa', 'Ultimate Writing Prodigy', 'Creative Writing'],
  ['Aoi Asahina', 'Ultimate Swimming Pro', 'Exercise Science'],
  ['Yasuhiro Hagakure', 'Ultimate Clairvoyant', 'Not enrolled. Sits in on classes anyway, and deals'],
  ['Sayaka Maizono', 'Ultimate Pop Sensation', 'Vocal Performance'],
  ['Leon Kuwata', 'Ultimate Baseball Star', 'Music, on a baseball scholarship'],
  ['Chihiro Fujisaki', 'Ultimate Programmer', 'Computer Science'],
  ['Mondo Owada', 'Ultimate Biker Gang Leader', 'Automotive Technology *'],
  ['Kiyotaka Ishimaru', 'Ultimate Moral Compass', 'Pre-Law'],
  ['Hifumi Yamada', 'Ultimate Fanfic Creator', 'Illustration'],
  ['Celestia Ludenberg', 'Ultimate Gambler', 'Statistics *'],
  ['Sakura Ogami', 'Ultimate Martial Artist', 'Physical Education'],
  ['Mukuro Ikusaba', 'Ultimate Soldier', 'Military Science (ROTC) *'],
  ['Junko Enoshima', 'Ultimate Fashionista', 'Fashion Merchandising *'],
]
const FRESHMEN = [
  ['Ale', 'Ultimate Biomedical Engineer', 'Biomedical Engineering', null],
  ['Miu Iruma', 'Ultimate Inventor', 'Electrical Engineering *'],
  ['Kaede Akamatsu', 'Ultimate Pianist', 'Piano Performance'],
  ['Shuichi Saihara', 'Ultimate Detective', 'Criminology'],
  ['Kokichi Oma', 'Ultimate Supreme Leader', 'A different one every time someone asks *'],
  ['Kaito Momota', 'Ultimate Astronaut', 'Aerospace Engineering'],
  ['Maki Harukawa', 'Ultimate Child Caregiver', 'Early Childhood Education *'],
  ['Rantaro Amami', 'Ultimate Adventurer', 'Geography *'],
  ['Ryoma Hoshi', 'Ultimate Tennis Pro', 'Exercise Science, on a tennis scholarship he barely uses *'],
  ['Kirumi Tojo', 'Ultimate Maid', 'Hospitality Management'],
  ['Tenko Chabashira', 'Ultimate Aikido Master', 'Kinesiology'],
  ['Himiko Yumeno', 'Ultimate Magician', 'Theatre'],
  ['Angie Yonaga', 'Ultimate Artist', 'Sculpture'],
  ['Korekiyo Shinguji', 'Ultimate Anthropologist', 'Anthropology'],
  ['Tsumugi Shirogane', 'Ultimate Cosplayer', 'Costume Design'],
  ['Gonta Gokuhara', 'Ultimate Entomologist', 'Entomology'],
  ['K1-B0', 'Ultimate Robot', 'Robotics * (studying himself; Miu built him)'],
]

const idOf = (name) => (name === 'The Imposter' ? 'imposter' : name.split(' ')[0].toLowerCase().replace(/[^a-z0-9]/g, ''))
const make = (year) => ([name, ultimate, major, wiki]) => ({
  id: idOf(name), name, ultimate, major, year, wiki: wiki === null ? null : wiki ?? name, mine: wiki === null,
})
export const CAST = [...JUNIORS.map(make('junior')), ...SOPHOMORES.map(make('sophomore')), ...FRESHMEN.map(make('freshman'))]
export const BY_ID = Object.fromEntries(CAST.map((c) => [c.id, c]))

// The kinds of bond. A crush points one way (from a to b); the rest go both ways. Two people can share several.
export const BOND_KINDS = {
  love: { label: 'In love', mark: '♥', color: '#ff4fa0' },
  hookup: { label: 'Hooking up', mark: '✶', color: '#ff8a4c' },
  history: { label: 'History', mark: '↺', color: '#f5c451', hint: 'dated, flings, friends with benefits' },
  crush: { label: 'Crush', mark: '→', color: '#c084fc', oneWay: true },
  best: { label: 'Best friends', mark: '★', color: '#7dd3fc' },
  friends: { label: 'Friends', mark: '•', color: '#86efac' },
  rivals: { label: 'Rivals', mark: '⚔', color: '#f87171' },
  family: { label: 'Family', mark: '⌂', color: '#e5e7eb' },
}

// Where the bonds start, before I've changed any: what's decided so far (2026-12-10)
export const STARTING_BONDS = [
  { id: 'start-1', a: 'ale', b: 'kazuichi', kind: 'best', note: 'Best friends since before college. Sharing a bed is as easy as breathing.' },
  { id: 'start-2', a: 'ale', b: 'kazuichi', kind: 'history', note: 'Dated, flings, friends with benefits. It never lasted: he kept chasing Sonia.' },
  { id: 'start-3', a: 'ale', b: 'gundham', kind: 'hookup', note: 'They meet at college. It starts as a hook-up, and doesn\'t stay one.' },
  { id: 'start-4', a: 'ale', b: 'miu', kind: 'best', note: 'Freshmen together; they share a lab.' },
  { id: 'start-5', a: 'kazuichi', b: 'sonia', kind: 'crush', note: 'Still chasing her.' },
  { id: 'start-6', a: 'kazuichi', b: 'gundham', kind: 'rivals', note: 'Over Sonia, in canon. Over Ale, here.' },
]

export const wikiUrl = (page) => `https://danganronpa.fandom.com/wiki/${encodeURIComponent(page.replace(/ /g, '_'))}`
const API = 'https://danganronpa.fandom.com/api.php'
const ask = (params) => fetch(`${API}?${new URLSearchParams({ format: 'json', origin: '*', ...params })}`).then((r) => {
  if (!r.ok) throw new Error('The wiki couldn\'t be reached.')
  return r.json()
})

// Everyone's portrait (the wiki's main picture of them), fetched once for the whole cast in one request
let portraits = null
export function loadPortraits() {
  portraits ??= ask({ action: 'query', prop: 'pageimages', pilimit: '50', pithumbsize: '300', titles: CAST.filter((c) => c.wiki).map((c) => c.wiki).join('|') })
    .then((j) => {
      const byTitle = Object.fromEntries(Object.values(j.query?.pages ?? {}).map((p) => [p.title, p.thumbnail?.source]))
      return Object.fromEntries(CAST.filter((c) => c.wiki && byTitle[c.wiki]).map((c) => [c.id, byTitle[c.wiki]]))
    })
    .catch(() => { portraits = null; return {} })
  return portraits
}

// A character's report card, as the games print it: height, weight, birthday, blood type, likes and dislikes
export const FACTS = [['height', 'Height'], ['weight', 'Weight'], ['birthday', 'Birthday'], ['blood', 'Blood type'], ['likes', 'Likes'], ['dislikes', 'Dislikes']]
const TEMPLATES = { height: 'height', weight: 'weight', birthday: 'birthday', blood: 'blood type', likes: 'likes', dislikes: 'dislikes' }
const SPLIT = '@@SPLIT@@'
// Wiki markup to plain words: drop references and small print, keep link text, and take the first line of a list
const plain = (s) => s
  .replace(/<ref[^>]*\/>/g, '').replace(/<ref[^>]*>[\s\S]*?<\/ref>/g, '').replace(/<small>[\s\S]*?<\/small>/g, '')
  .replace(/\[\[wikipedia:[^\]]*\]\]/g, '').replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1').replace(/'''?/g, '').replace(/<[^>]+>/g, '')
  .split('\n').map((l) => l.replace(/^\*\s*/, '').trim()).filter(Boolean).join(' · ').trim()
const cards = new Map()
export function loadReportCard(page) {
  if (!cards.has(page)) {
    const text = Object.values(TEMPLATES).map((t) => `{{${t}|${page}}}`).join(SPLIT)
    cards.set(page, ask({ action: 'expandtemplates', prop: 'wikitext', text })
      .then((j) => {
        const parts = (j.expandtemplates?.wikitext ?? '').split(SPLIT).map(plain)
        return Object.fromEntries(Object.keys(TEMPLATES).map((k, i) => [k, parts[i] || '']))
      })
      .catch((e) => { cards.delete(page); throw e }))
  }
  return cards.get(page)
}
