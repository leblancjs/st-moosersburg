/* The deck. cost in rubles; pays = rubles each payday; fame = prestige each payday. */
const KIND = {
  help: { name: 'Help', many: 'Help', band: 'plain', say: 'Pays rubles', icon: '<path d="M4 13h16M6 13c0-5 3-8 6-8s6 3 6 8M12 5V3M3 17h18"/>' },
  estate: { name: 'Estate', many: 'Estates', band: 'stripe', say: 'Gives prestige', icon: '<path d="M4 20V10l8-6 8 6v10zM10 20v-6h4v6"/>' },
  court: { name: 'Noble', many: 'Nobles', band: 'black', say: 'Gives a bit of both', icon: '<path d="M4 18 3 7l5 4 4-7 4 7 5-4-1 11z"/>' },
  promo: { name: 'Promotion', many: 'Promotions', band: 'dots', say: 'Replaces a card you own', icon: '<path d="M12 20V5M5 12l7-7 7 7"/>' },
};
const CARDS = [
  /* Help */
  { id: 'intern', kind: 'help', name: 'Unpaid Intern', cost: 4, pays: 2, cap: ['PAID IN', 'EXPOSURE'], art: { head:'egg',ant:'stub',eyes:'wired',mouth:'teeth',extra:['badge','sweat'],act:'jitter',paper:'lines' } },
  { id: 'shovel', kind: 'help', name: 'Snow Shoveller', cost: 5, pays: 3, cap: ['STILL', 'SNOWING'], art: { head:'long',hat:'ushanka',ant:'palm',antK:.8,eyes:'dead',mouth:'flat',extra:['shovel','snow'],coat:'hatch' } },
  { id: 'powder', kind: 'help', name: 'Wig Powderer', cost: 6, pays: 3, cap: ['IT’S FLOUR', 'ALWAYS WAS'], art: { head:'potato',hat:'wig',ant:'twig',eyes:'wonky',mouth:'smug',extra:['flour'],coat:'none' } },
  { id: 'samovar', kind: 'help', name: 'Samovar Lady', cost: 7, pays: 4, cap: ['YOU WILL', 'HAVE TEA'], art: { head:'brick',hat:'cap',ant:'mitten',eyes:'angry',mouth:'smug',extra:['samovar','wart'],coat:'none',paper:'ring' } },
  { id: 'taster', kind: 'help', name: 'Mushroom Taster', cost: 5, pays: 3, fame: 0, cap: ['THIS ONE’S FINE', 'WHO SAID THAT'], art: { head:'potato',hat:'mushroom',ant:'twig',eyes:'swirl',mouth:'drool',extra:['flies'],act:'sway',paper:'lines' } },
  { id: 'watch', kind: 'help', name: 'Night Watchmoose', cost: 3, pays: 2, cap: ['ZERO INCIDENTS', 'NOTICED'], art: { head:'side',hat:'bicorne',ant:'palm',antK:.75,eyes:'sleep',mouth:'drool',extra:['zzz'],coat:'none',act:'sway' } },
  /* Estates */
  { id: 'outhouse', kind: 'estate', name: 'Gilded Outhouse', cost: 5, fame: 1, cap: ['THE ORIGINAL', 'THRONE ROOM'], art: { build:'outhouse' } },
  { id: 'barn', kind: 'estate', name: 'Suspicious Barn', cost: 8, fame: 2, cap: ['DO NOT ASK', 'ABOUT THE BARN'], art: { build:'barn',paper:'lines' } },
  { id: 'bath', kind: 'estate', name: 'Lukewarm Bathhouse', cost: 10, fame: 2, pays: 1, cap: ['TEMPERATURE:', 'YES'], art: { build:'bath',paper:'ring' } },
  { id: 'hermit', kind: 'estate', name: 'Hermitage (Occupied)', cost: 12, fame: 3, cap: ['COMES WITH', 'A GUY'], art: { build:'hermitage' } },
  { id: 'opera', kind: 'estate', name: 'Bog Opera House', cost: 15, fame: 4, cap: ['SINKS WHEN', 'THEY SING'], art: { build:'opera' } },
  { id: 'cathedral', kind: 'estate', name: 'Unfinished Cathedral', cost: 19, fame: 5, cap: ['90% DONE', 'SINCE 1703'], art: { build:'cathedral',paper:'grid' } },
  /* Nobles */
  { id: 'heir', kind: 'court', name: 'The Heir, Aged Four', cost: 5, pays: 1, cap: ['I AM FOUR', 'THIS IS MY ARMY'], art: { head:'egg',ant:'stub',hat:'crown',eyes:'baby',mouth:'dummy',coat:'fur',note:[['baby',34,92,20,-8,[46,98,70,116]]] } },
  { id: 'mid', kind: 'court', name: 'Archduke of Mid', cost: 7, pays: 2, cap: ['HE WAS', 'THERE'], art: { head:'brick',ant:'fork',eyes:'dots',mouth:'flat',coat:'none',neck:'medal',medal:'6th',nose:4,paper:'lines' } },
  { id: 'sideye', kind: 'court', name: 'Countess Sideye', cost: 9, pays: 1, fame: 1, cap: ['SAW IT', 'TOLD EVERYONE'], art: { head:'potato',hat:'tower',ant:'palm',antK:.85,eyes:'judge',mouth:'lips',neck:'pearls',coat:'black',extra:['wart'],act:'shifty' } },
  { id: 'regret', kind: 'court', name: 'Prince Regretsky', cost: 10, pays: 2, fame: 1, cap: ['TEXTED HIS', 'EX-DUCHY AGAIN'], art: { head:'long',ant:'sad',hat:'crown',eyes:'cry',mouth:'wobble',extra:['text'],coat:'buttons' } },
  { id: 'decaf', kind: 'court', name: 'Count Decaf', cost: 11, pays: 4, cap: ['IT WAS DECAF', 'THE WHOLE TIME'], art: { head:'potato',ant:'mitten',eyes:'wired',mouth:'human',extra:['tea'],coat:'none',act:'jitter',paper:'ring' } },
  { id: 'nope', kind: 'court', name: 'Duke of Nope', cost: 12, pays: 1, fame: 2, cap: ['COUNTER-OFFER', 'NO'], art: { head:'brick',ant:'palm',antK:1.1,eyes:'angry',mouth:'flat',neck:'ruff',coat:'black',act:'nope' } },
  { id: 'buffer', kind: 'court', name: 'Viscount Buffering', cost: 13, pays: 3, fame: 1, cap: ['MY OPINION IS', 'LOADING'], art: { head:'potato',ant:'wifi',eyes:'load',mouth:'drool',coat:'buttons',note:[['1 bar',208,30,17,8]] } },
  { id: 'seen', kind: 'court', name: 'Dowager Seen-at-2:14', cost: 14, pays: 2, fame: 2, cap: ['READ 2:14', 'NO COMMENT'], art: { head:'long',hat:'nightcap',ant:'twig',eyes:'dead',mouth:'tiny',extra:['lorgnette','phone','hair'],coat:'hatch',paper:'lines' } },
  { id: 'baron', kind: 'court', name: 'Baron von Mooseache', cost: 16, pays: 3, fame: 2, cap: ['IT HAS ITS', 'OWN BEDROOM'], art: { head:'potato',hat:'bicorne',ant:'palm',eyes:'judge',mouth:'flat',extra:['stache','mono'],coat:'buttons' } },
  { id: 'reply', kind: 'court', name: 'Lady Reply-All', cost: 17, pays: 1, fame: 3, cap: ['PER MY', 'LAST LETTER'], art: { head:'side',hat:'feather',ant:'fork',antK:.7,eyes:'wired',mouth:'scream',coat:'hatch',act:'yelling',note:[['AAAAA',62,60,38,-14]] } },
  { id: 'chonk', kind: 'court', name: 'Grand Duchess Chonk', cost: 19, pays: 2, fame: 4, cap: ['SMALL FACE', 'BIG PLANS'], art: { head:'wide',hat:'tiara',ant:'sad',antK:.8,eyes:'dots',mouth:'lips',neck:'pearls',coat:'fur',note:[['face',44,60,20,-8,[58,66,104,146]]] } },
  { id: 'tsarina', kind: 'court', name: 'Tsarina the Adequate', cost: 22, pays: 3, fame: 5, cap: ['MEETS', 'EXPECTATIONS'], art: { head:'long',hat:'crown',ant:'palm',eyes:'judge',mouth:'smug',coat:'fur',extra:['star'] } },
  /* Promotions */
  { id: 'butler', kind: 'promo', on: 'help', name: 'Butler With Opinions', cost: 11, pays: 6, cap: ['DINNER IS SERVED', 'UNFORTUNATELY'], art: { head:'long',ant:'twig',eyes:'judge',mouth:'flat',extra:['mono','bowtie'],coat:'black' } },
  { id: 'union', kind: 'promo', on: 'help', name: 'Union Representative', cost: 14, pays: 7, fame: 1, cap: ['I READ THE', 'WHOLE HANDBOOK'], art: { head:'brick',hat:'cap',ant:'mitten',eyes:'angry',mouth:'human',extra:['sign','hair'],coat:'hatch' } },
  { id: 'gift', kind: 'promo', on: 'estate', name: 'Exit Through Gift Shop', cost: 14, pays: 3, fame: 3, cap: ['EXIT THROUGH', 'YOUR WALLET'], art: { build:'shop' } },
  { id: 'wing', kind: 'promo', on: 'estate', name: 'Unnecessary East Wing', cost: 21, fame: 7, cap: ['NOBODY ASKED', 'FOR THIS'], art: { build:'wing',paper:'grid' } },
  { id: 'title', kind: 'promo', on: 'court', name: 'Title Bought Online', cost: 15, pays: 3, fame: 3, cap: ['100% REAL', 'LORD'], art: { head:'potato',hat:'frog',ant:'sad',antR:'fork',eyes:'wonky',mouth:'human',extra:['scroll','flies'],coat:'fur' } },
  { id: 'wedding', kind: 'promo', on: 'court', name: 'Strategic Wedding', cost: 23, pays: 4, fame: 6, cap: ['WE MET', 'AT THE TREATY'], art: { head:'egg',hat:'veil',ant:'twig',eyes:'cry',mouth:'human',neck:'pearls',coat:'none' } },
];
const card = id => CARDS.find(c => c.id === id);
