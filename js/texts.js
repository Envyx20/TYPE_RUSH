(function () {
  'use strict';
  var TR = (window.TR = window.TR || {});

  var easy = [
    'The sun is warm today.',
    'I like to read at night.',
    'She has a red bike.',
    'We went to the park.',
    'The cat sat on the mat.',
    'Dogs love to run and play.',
    'He drinks tea in the morning.',
    'The sky is blue and clear.',
    'My friend can sing well.',
    'Fish swim in the lake.',
    'Close the door when you go.',
    'The bus is late again.',
    'We eat lunch at noon.',
    'A bird sang on the roof.',
    'Rain fell all day long.',
    'Put the book on the desk.',
    'The baby is fast asleep.',
    'Turn left at the big tree.',
    'They play games after school.',
    'I need a cup of water.',
    'The shop opens at nine.',
    'Mom made soup for dinner.',
    'The road is long and quiet.',
    'He lost his blue hat.',
    'The moon is bright tonight.',
    'We can walk to the beach.',
    'Her bag is full of pens.',
    'The milk is in the fridge.',
    'Snow covers the small town.',
    'Please call me back soon.',
    'The kids ran up the hill.',
    'I found a coin on the floor.',
    'This cake tastes very good.',
    'The train goes north.',
    'Wash your hands before you eat.',
    'The wind is cold and strong.',
    'Our team won the last match.',
    'Look at the stars above.',
    'The garden has many flowers.',
    'He reads the news each day.',
    'Keep your eyes on the ball.',
    'The light turned green.',
    'A good plan saves time.',
    'She wrote a short note.',
    'The river runs past the farm.',
    'We packed our bags for the trip.'
  ];

  var medium = [
    'Every morning the small cafe on the corner fills with the smell of fresh bread and coffee. People line up before work, chatting about the weather and the news, while the owner greets each of them by name.',
    'Learning a new skill takes patience. At first every step feels slow and clumsy, but with steady practice the movements become natural. One day you notice that the hard part has quietly become easy.',
    'The city library is one of the calmest places in town. Rows of shelves stretch toward the high windows, and the only sounds are pages turning and the soft hum of the old heating system.',
    'Our neighbors planted a garden last spring. By the middle of summer it was full of tomatoes, beans, and bright yellow squash. They shared the extra vegetables with everyone on the street.',
    'A good night of sleep can change the way a whole day feels. When you are well rested, problems seem smaller, ideas come faster, and it is much easier to stay patient with the people around you.',
    'The hiking trail climbs slowly through a forest of tall pine trees. After an hour the path opens onto a rocky ridge, and on a clear day you can see the lake shining far below in the valley.',
    'Cooking at home does not have to be complicated. A few simple ingredients, a hot pan, and a little salt can turn into a meal that tastes better than most dishes you would order at a restaurant.',
    'The old train station was turned into a market a few years ago. Now it is full of small shops selling cheese, flowers, books, and handmade soap, and on weekends a band plays near the entrance.',
    'When the power went out during the storm, the whole family gathered in the living room. They lit candles, told stories, and played cards until the lights finally flickered back on after midnight.',
    'Writing things down is a simple way to remember them. A short list in the morning helps you focus on what matters, and crossing items off at the end of the day feels surprisingly satisfying.',
    'The museum opened a new exhibit about the ocean. Visitors can walk through a glass tunnel, watch films about deep sea creatures, and learn how currents carry heat around the entire planet.',
    'Riding a bicycle to work has a few clear benefits. It saves money, keeps you active, and lets you skip the traffic. On sunny days the ride is often the most pleasant part of the whole morning.',
    'The school play was a big success this year. The students built the set themselves, sewed their own costumes, and practiced for weeks. On opening night every seat in the hall was taken.',
    'Moving to a new town can feel lonely at first. Over time you find a favorite bakery, learn the quickest roads, and meet a few friendly faces. Slowly the strange place starts to feel like home.',
    'A thunderstorm rolled across the plains late in the afternoon. Dark clouds piled up on the horizon, the wind bent the tall grass flat, and then heavy rain drummed on the roof for nearly an hour.',
    'The best teachers make difficult ideas feel simple. They ask good questions, listen carefully to the answers, and help their students discover the solution instead of just handing it to them.',
    'On the first warm day of the year, the park filled with people. Children flew kites, couples walked their dogs, and a group of friends set up a long picnic table under the blooming cherry trees.',
    'Keeping a plant alive is mostly about paying attention. Notice when the soil feels dry, turn the pot toward the light, and remove the yellow leaves. Small habits like these make a big difference.',
    'The night market opens just after sunset. Strings of lights hang between the stalls, music drifts through the crowd, and the air is filled with the smell of grilled corn and sweet fried dough.',
    'Most good ideas begin as rough drafts. The first version is usually messy and incomplete, but it gives you something real to improve. Editing is where an average idea slowly becomes a great one.',
    'The lighthouse has stood on the cliff for more than a century. Its keeper once climbed the spiral stairs every evening to light the lamp, but today the beam turns on automatically at dusk.',
    'A short walk after dinner is an easy habit to build. It helps with digestion, clears the mind, and gives you a quiet moment to think about the day before the evening rush of chores begins.'
  ];

  var hard = [
    'In 1969, roughly 600 million people watched a grainy broadcast as Neil Armstrong descended the ladder of the lunar module. The guidance computer aboard had just 4 KB of erasable memory, yet engineers trusted it with a 384,400-kilometer journey; their confidence rested on meticulous testing, redundant systems, and an almost obsessive attention to detail.',
    'Photosynthesis, the process by which chlorophyll-bearing organisms convert light into chemical energy, is astonishingly efficient at capturing photons but surprisingly inefficient at storing them: most crops retain less than 2% of incident sunlight as biomass. Researchers are therefore experimenting with modified enzymes, such as faster variants of RuBisCO, to close that gap.',
    'The cartographer unrolled the vellum carefully, weighting each corner with a smooth river stone. "Here," she said, tapping a jagged peninsula, "the coastline was surveyed twice - once in 1742 and again in 1811 - and the measurements disagree by almost 3.5 kilometers." Nobody in the room could explain the discrepancy, though several theories were proposed.',
    'Cryptographic hash functions must satisfy three properties: pre-image resistance, second pre-image resistance, and collision resistance. If an adversary could find two distinct inputs producing an identical 256-bit digest, digital signatures, blockchain ledgers, and password databases would all become vulnerable; consequently, algorithms like SHA-1 were deprecated once practical collisions appeared.',
    'Quixotic though it seemed, the committee approved the proposal: a 47-kilometer tunnel bored beneath the mountain range, lined with prefabricated concrete segments and ventilated by twelve vertical shafts. Critics warned of budget overruns exceeding $2.3 billion; supporters countered that the journey between the two valleys would shrink from four hours to just 19 minutes.',
    'Bioluminescence occurs when the enzyme luciferase catalyzes the oxidation of a light-emitting molecule called luciferin. Anglerfish, fireflies, and certain fungi have evolved this ability independently, which suggests that producing cold light - nearly 100% efficient, compared with roughly 10% for an incandescent bulb - offers enormous evolutionary advantages in very different environments.',
    'Typography is an exercise in invisible decisions. Kerning, leading, measure, and rhythm all influence how comfortably a reader moves through a page, yet a well-set paragraph rarely draws attention to itself. Conventional wisdom recommends between 45 and 75 characters per line; exceed that range, and the eye begins to struggle when jumping back to the next line.',
    'The orchestra tuned to an A at 440 hertz, though several baroque ensembles prefer 415, nearly a semitone lower. Such variations are not arbitrary: historical instruments, gut strings, and the acoustics of eighteenth-century chapels all favored a mellower pitch. Purists argue that authenticity requires those choices; pragmatists reply that audiences rarely notice the difference.',
    'When the glacier calved, a slab of ice the size of a twelve-story building thundered into the fjord, generating a wave that rocked the research vessel 2 kilometers away. The scientists aboard, already soaked by sleet, scrambled to secure their sensors; afterward, the data revealed that the ice front had retreated by 31 meters in a single afternoon.',
    'Economists often distinguish between nominal and real values. If your salary rises by 5% while consumer prices climb by 7%, your purchasing power has actually declined by roughly 2%. This subtle but crucial adjustment explains why headline figures can be misleading, and why central banks obsess over inflation expectations as much as over inflation itself.',
    'Archaeologists excavating the site uncovered an amphora sealed with pitch, its contents remarkably preserved after approximately 2,100 years. Chemical analysis identified traces of olive oil, resin, and an unexpected ingredient: crushed juniper berries. "Perhaps it was medicinal," suggested one researcher; another speculated, half-jokingly, that it was simply an ancient salad dressing.',
    'Recursion is elegant but perilous. A function that calls itself must guarantee progress toward a base case; otherwise, the call stack grows until the program crashes with an overflow. Experienced developers therefore weigh clarity against efficiency, sometimes converting a recursive algorithm into an iterative loop, or relying on tail-call optimization where the language supports it.',
    'The marathon route twisted through 26.2 miles of cobblestone alleys, steep bridges, and sun-baked boulevards. By kilometer 35, even seasoned athletes were grimacing; hydration stations ran short of electrolyte drinks, and volunteers improvised with sliced oranges. The eventual winner, crossing the line in 2:09:47, collapsed onto the asphalt, laughing breathlessly.',
    'Mycelial networks, sometimes nicknamed the "wood wide web," connect the roots of neighboring trees through vast threads of fungal tissue. Through these conduits, carbon, nitrogen, and chemical warning signals may travel between individuals. Some ecologists remain skeptical of the more sensational claims, insisting that rigorous, replicable field experiments are still frustratingly scarce.',
    'Precision matters in aviation. A pilot approaching an airport at 140 knots must monitor airspeed, altitude, glide slope, and crosswind simultaneously, adjusting the throttle by tiny increments. Checklists, though occasionally dismissed as bureaucratic, have prevented countless accidents; they transform fallible memory into a reliable, repeatable sequence of verifiable steps.',
    'The cathedral took 182 years to complete, outlasting generations of masons, glaziers, and carpenters who never saw the finished spire. Its flying buttresses, an audacious engineering solution, redirected the immense lateral thrust of the vaulted ceiling outward, allowing walls to be pierced by enormous stained-glass windows that flood the nave with kaleidoscopic light.'
  ];

  function normalize(str) {
    return String(str || '')
      .replace(/[\u2018\u2019\u201A\u2032]/g, "'")
      .replace(/[\u201C\u201D\u201E\u2033]/g, '"')
      .replace(/[\u2013\u2014\u2212]/g, '-')
      .replace(/\u2026/g, '...')
      .replace(/\u00A0/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  var pools = { easy: easy, medium: medium, hard: hard };
  var lastPicked = { easy: [], medium: [], hard: [] };

  function pick(level) {
    var pool = pools[level];
    var recent = lastPicked[level];
    var memory = Math.min(Math.floor(pool.length / 2), level === 'easy' ? 20 : 6);
    var idx;
    var guard = 0;
    do {
      idx = Math.floor(Math.random() * pool.length);
      guard++;
    } while (recent.indexOf(idx) !== -1 && guard < 50);
    recent.push(idx);
    while (recent.length > memory) recent.shift();
    return pool[idx];
  }

  function generate(level, minLength) {
    if (!pools[level]) level = 'medium';
    minLength = minLength || (level === 'easy' ? 220 : 1);
    var parts = [];
    var len = 0;
    while (len < minLength || parts.length === 0) {
      var t = pick(level);
      parts.push(t);
      len += t.length + 1;
    }
    return normalize(parts.join(' '));
  }

  TR.texts = {
    generate: generate,
    normalize: normalize,
    counts: { easy: easy.length, medium: medium.length, hard: hard.length }
  };
})();
