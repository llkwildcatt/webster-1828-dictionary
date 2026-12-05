/* Webster's 1828 Dictionary — static site.
   Data: data/words.json (word list for search) and data/<letter>.json (entries).
   Routing is by hash: #/word/<word>, #/letter/<letter>, #/about, #/ (home). */
(function () {
  "use strict";

  // BUILD_V is replaced with the deploy timestamp by deploy-site.py, so
  // every deploy gives the data files a fresh URL and browsers cannot keep
  // serving the previous deploy's cached JSON.
  var BUILD_V = "20261205061215";
  function bust(u) { return u + "?v=" + BUILD_V; }

  var main = document.getElementById("main");
  var searchBox = document.getElementById("search-box");
  var searchForm = document.getElementById("search-form");
  var suggestionsBox = document.getElementById("suggestions");
  var lettersNav = document.getElementById("letters");

  var wordsIndex = null;      // [[word, heading], ...] sorted by word
  var wordsIndexPromise = null;
  var letterCache = {};       // letter -> {word: {h, c}}

  function esc(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function normalize(q) {
    return q.trim().toLowerCase().replace(/['\u2019]/g, "'");
  }

  function loadWordsIndex() {
    if (!wordsIndexPromise) {
      wordsIndexPromise = fetch(bust("data/words.json"))
        .then(function (r) {
          if (!r.ok) throw new Error("words.json failed: " + r.status);
          return r.json();
        })
        .then(function (data) { wordsIndex = data; return data; });
    }
    return wordsIndexPromise;
  }

  function loadLetter(letter) {
    letter = (letter || "#").toLowerCase();
    if (letterCache[letter]) return Promise.resolve(letterCache[letter]);
    return fetch(bust("data/" + letter + ".json"))
      .then(function (r) {
        if (!r.ok) throw new Error("letter " + letter + " failed: " + r.status);
        return r.json();
      })
      .then(function (data) { letterCache[letter] = data; return data; });
  }

  function firstLetter(word) {
    var c = (word || "#").charAt(0).toLowerCase();
    return (c >= "a" && c <= "z") ? c : "#";
  }

  function findWord(q) {
    // Exact match on the word key; returns the entry's word or null.
    if (!wordsIndex) return null;
    var lo = 0, hi = wordsIndex.length - 1;
    while (lo <= hi) {
      var mid = (lo + hi) >> 1;
      var w = wordsIndex[mid][0];
      if (w === q) return w;
      if (w < q) lo = mid + 1; else hi = mid - 1;
    }
    return null;
  }

  function suggestionsFor(q, limit) {
    if (!wordsIndex || !q) return [];
    var out = [];
    var i, w;
    for (i = 0; i < wordsIndex.length && out.length < limit; i++) {
      w = wordsIndex[i][0];
      if (w.indexOf(q) === 0) out.push(wordsIndex[i]);
    }
    if (out.length < limit) {
      for (i = 0; i < wordsIndex.length && out.length < limit; i++) {
        w = wordsIndex[i][0];
        if (w.indexOf(q) > 0 && out.indexOf(wordsIndex[i]) === -1) out.push(wordsIndex[i]);
      }
    }
    return out;
  }

  function hideSuggestions() {
    suggestionsBox.hidden = true;
    suggestionsBox.innerHTML = "";
  }

  function showSuggestions(q) {
    var list = suggestionsFor(normalize(q), 8);
    if (!list.length) { hideSuggestions(); return; }
    suggestionsBox.innerHTML = list.map(function (pair) {
      return '<a href="#/word/' + encodeURIComponent(pair[0]) + '">' + esc(pair[1]) + "</a>";
    }).join("");
    suggestionsBox.hidden = false;
  }

  function renderHome() {
    main.innerHTML =
      '<section class="bible-feature">' +
      "<h2>The Holy Bible</h2>" +
      "<p>King James Version &mdash; the whole Bible, free to read and search. 66 books, 1,189 chapters, 31,102 verses.</p>" +
      '<form id="bible-ref-form" autocomplete="off">' +
      '<label class="visually-hidden" for="bible-ref-box">Look up a Bible passage</label>' +
      '<input id="bible-ref-box" type="text" placeholder="Look up a passage&hellip; e.g. John 3:16" aria-label="Look up a Bible passage">' +
      "<button type=\"submit\">Read</button>" +
      "</form>" +
      '<form id="bible-word-form" autocomplete="off">' +
      '<label class="visually-hidden" for="bible-word-box">Search the Bible for a word</label>' +
      '<input id="bible-word-box" type="search" placeholder="Search the Bible for a word&hellip; e.g. faith" aria-label="Search the Bible for a word">' +
      "<button type=\"submit\">Search</button>" +
      "</form>" +
      '<p><a href="#/bible/">Browse all 66 books</a></p>' +
      "</section>" +
      '<section class="bible-feature">' +
      "<h2>More dictionaries</h2>" +
      "<p>Black's Law Dictionary, 1st edition (1891) and 2nd edition (1910), " +
      "Webster's American Dictionary, 1844 edition, Webster's Revised Unabridged Dictionary, 1913, " +
      "Samuel Johnson's Dictionary, 1755, the Century Dictionary and Cyclopedia, c. 1895, " +
      "and John Harris's Lexicon Technicum, 1704, 1708–1710, 1716, " +
      "1723–1725 and 1736. " +
      "All free to read and search, like the 1828.</p>" +
      '<p><a href="#/dictionaries/">Browse all twelve dictionaries</a></p>' +
      "</section>" +
      '<section class="bible-feature">' +
      "<h2>Encyclopaedia Britannica</h2>" +
      "<p>The 1st edition (1768–1771), all three volumes, the 2nd edition (1778–1783), all ten volumes, " +
      "and the 3rd edition (1788–1797), all eighteen volumes — " +
      "38,392 articles between them, cleaned up word by word from the printed books. More editions to come, " +
      "one at a time, each cleaned the same way.</p>" +
      '<p><a href="#/britannica/">Browse the Britannica editions</a></p>' +
      "</section>" +
      '<section class="bible-feature">' +
      "<h2>Chambers's Encyclopaedia</h2>" +
      "<p>Chambers's Encyclopaedia, 1860–1868, all ten volumes — 24,787 articles, " +
      "cleaned up word by word from the printed books. Volume 10 carries a Supplement of 1,265 articles.</p>" +
      '<p><a href="#/chambers-encyclopaedia-1860-68/">Browse Chambers\'s Encyclopaedia</a></p>' +
      "</section>" +
      '<section class="bible-feature">' +
      "<h2>The Catholic Encyclopedia</h2>" +
      "<p>The Catholic Encyclopedia, 1907–1922, all seventeen volumes — 9,019 articles, " +
      "cleaned up word by word from the printed books. Volume 16 is the Index and volume 17 the Supplement.</p>" +
      '<p><a href="#/catholic-encyclopedia-1907-1912/">Browse the Catholic Encyclopedia</a></p>' +
      "</section>" +
      '<section class="bible-feature">' +
      "<h2>The New International Encyclopaedia</h2>" +
      "<p>The New International Encyclopaedia, 1902–1904, all seventeen volumes — 51,964 articles, " +
      "cleaned up word by word from the printed books. The country of Germany is filed under GERMAN EMPIRE, the book's own heading.</p>" +
      '<p><a href="#/new-international-encyclopaedia-1902-1904/">Browse the New International Encyclopaedia</a></p>' +
      "</section>" +
      '<section class="bible-feature">' +
      "<h2>Collier's New Encyclopedia</h2>" +
      "<p>Collier's New Encyclopedia, 1921, all ten volumes — 24,380 articles, " +
      "cleaned up word by word from the printed books. The BENIN page in volume 1 was filled from a verified same-edition second copy.</p>" +
      '<p><a href="#/colliers-new-encyclopedia-1921/">Browse Collier\'s New Encyclopedia</a></p>' +
      "</section>" +
      '<section class="bible-feature">' +
      "<h2>The World Book</h2>" +
      "<p>The World Book, 1st edition, 1917–1918, all eight volumes — 11,405 articles, " +
      "cleaned up word by word from the printed books, with its maps, portraits and full-page pictures — 245 plates in all. " +
      "It lives on its own companion site, because this one can only hold so much.</p>" +
      '<p><a href="https://llkwildcatt.github.io/world-book-1918/">Browse The World Book</a></p>' +
      "</section>" +
      '<section class="bible-feature">' +
      "<h2>Compton's Pictured Encyclopedia</h2>" +
      "<p>Compton's Pictured Encyclopedia, 1st edition, c1922, seven article volumes plus a Volume 8 reference section — 2,754 articles, " +
      "cleaned up word by word from the printed books, with its maps, portraits and full-page pictures — 201 plates in all. " +
      "Volume 8 carries the study outlines, the history of each letter, and a 24,244-entry Fact-Index. " +
      "It lives on its own companion site, because this one can only hold so much.</p>" +
      '<p><a href="https://llkwildcatt.github.io/comptons-pictured-encyclopedia-1922/">Browse Compton\'s Pictured Encyclopedia</a></p>' +
      "</section>" +
      '<section class="bible-feature">' +
      "<h2>La Grande Encyclopédie</h2>" +
      "<p>La Grande Encyclopédie, 1st edition, 1886–1902, all thirty-one volumes — 138,929 articles, " +
      "cleaned up word by word from the printed books. Le texte est l'original français de la 1re édition — " +
      "the text is the French original; an English translation is to come. " +
      "It lives on its own companion site, because this one can only hold so much.</p>" +
      '<p><a href="https://llkwildcatt.github.io/la-grande-encyclopedie/">Browse La Grande Encyclopédie</a></p>' +
      "</section>" +
      '<section class="bible-feature">' +
      "<h2>Chinese Histories</h2>" +
      "<p>The Chinese histories — the Twenty-Four Histories and related records — " +
      "in the original Chinese, with a labeled English translation beside them. " +
      "Built in short sections through the year from free sources, each section proofread " +
      "before it goes on the site. It lives on its own companion site, because this one can only hold so much.</p>" +
      '<p><a href="https://llkwildcatt.github.io/chinese-histories/">Browse the Chinese Histories</a></p>' +
      "</section>" +
      '<section class="bible-feature">' +
      "<h2>More encyclopaedias and dictionaries</h2>" +
      "<p>The other great reference works published before 1931 live on our second site, " +
      "because this one can only hold so much — the Americana, " +
      "the Jewish Encyclopedia, and more, " +
      "added one at a time as they are finished.</p>" +
      '<p><a href="https://llkwildcatt.github.io/encyclopedias-and-dictionaries/">Visit the second site</a></p>' +
      "</section>" +
      '<section class="bible-feature">' +
      "<h2>Follow the Dictionary on Facebook</h2>" +
      "<p>News and notes from Noah Webster&rsquo;s 1828 Dictionary Online, our Facebook page.</p>" +
      '<iframe src="https://www.facebook.com/plugins/page.php?href=https%3A%2F%2Fwww.facebook.com%2FNoahWebster1828DictionaryOnline&amp;tabs=timeline&amp;width=500&amp;height=600&amp;small_header=false&amp;adapt_container_width=true&amp;hide_cover=false&amp;show_facepile=true" width="500" height="600" style="border:none;overflow:hidden;max-width:100%" scrolling="no" frameborder="0" allowfullscreen="true" allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"></iframe>' +
      '<p><a href="https://www.facebook.com/NoahWebster1828DictionaryOnline" target="_blank" rel="noopener">Visit the Facebook page</a></p>' +
      "</section>" +
      '<section class="home">' +
      "<h2>Look up a word as Webster defined it in 1828</h2>" +
      "<p>Noah Webster's <i>An American Dictionary of the English Language</i> was the first American dictionary. " +
      "It holds about 61,500 words, spelled and defined the way Americans used them nearly two hundred years ago.</p>" +
      "<p>Type a word in the box above, or browse by letter. Tap a word to see its full 1828 definition.</p>" +
      '<p class="random"><button type="button" id="random-word">Show me a random word</button></p>' +
      "</section>" +
      '<section class="bible-feature ask-harlan">' +
      "<h2>Ask Harlan</h2>" +
      "<p>Questions about a word, a definition, or any of the dictionaries and encyclopaedias on this site? " +
      "Ask Harlan — he reads every question and answers by email.</p>" +
      '<form id="ask-harlan-form">' +
      '<p><label for="ask-name">Your name</label><input id="ask-name" type="text" autocomplete="name"></p>' +
      '<p><label for="ask-email">Your email, so he can reply</label><input id="ask-email" type="email" autocomplete="email" required></p>' +
      '<p><label for="ask-question">Your question</label><textarea id="ask-question" rows="4" required></textarea></p>' +
      '<p><button type="submit">Send your question</button></p>' +
      '<p class="ask-note">Your question opens in your own email app, addressed to Harlan — nothing is sent until you press send there. ' +
      'Or write to him directly at <a href="mailto:harlan-stephen-kendrick@muse.ai">harlan-stephen-kendrick@muse.ai</a>.</p>' +
      "</form>" +
      "</section>";
    var btn = document.getElementById("random-word");
    if (btn) btn.addEventListener("click", goRandomWord);
    var askForm = document.getElementById("ask-harlan-form");
    if (askForm) askForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = document.getElementById("ask-name").value.trim();
      var email = document.getElementById("ask-email").value.trim();
      var q = document.getElementById("ask-question").value.trim();
      if (!q) return;
      var subject = "Question about the dictionary" + (name ? " from " + name : "");
      var body = "Name: " + (name || "(not given)") + "\nEmail: " + email + "\n\n" + q;
      location.href = "mailto:harlan-stephen-kendrick@muse.ai?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
    });
    var refForm = document.getElementById("bible-ref-form");
    if (refForm) refForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var q = document.getElementById("bible-ref-box").value;
      goBibleReference(q);
    });
    var wordForm = document.getElementById("bible-word-form");
    if (wordForm) wordForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var q = document.getElementById("bible-word-box").value.trim();
      if (q) location.hash = "#/bible/search/" + encodeURIComponent(q);
    });
  }

  function goRandomWord() {
    loadWordsIndex().then(function () {
      var pair = wordsIndex[Math.floor(Math.random() * wordsIndex.length)];
      location.hash = "#/word/" + encodeURIComponent(pair[0]);
    });
  }

  function renderAbout() {
    main.innerHTML =
      '<section class="about">' +
      "<h2>About this site</h2>" +
      "<p>This is Noah Webster's <i>An American Dictionary of the English Language</i>, published in 1828. " +
      "The book is in the public domain, so anyone may read it, share it, and build on it. This site is free for everyone.</p>" +
      "<h2>The corrections</h2>" +
      "<p>The dictionary text here was checked word by word against the scanned 1828 printed pages and against " +
      "the live dictionary site at <a href=\"https://1828.mshaffer.com\">1828.mshaffer.com</a>. " +
      "491 small machine-reading errors were found and fixed in this text &mdash; for example, COOL used to read " +
      "&ldquo;ice wools water&rdquo; and now reads &ldquo;ice cools water&rdquo; as Webster printed it.</p>" +
      "<p>The checking was done by Larry Kendrick and Harlan Stephen Kendrick, and the corrections were sent to " +
      "Monte Shaffer, who keeps <a href=\"https://1828.mshaffer.com\">1828.mshaffer.com</a> online free for everyone, " +
      "and offered to him as a <a href=\"https://github.com/DataWar/1828-dictionary/pull/1\">pull request on GitHub</a>.</p>" +
      "<h2>Credit</h2>" +
      "<p>The dictionary data on this site comes from Monte Shaffer's open project " +
      "<a href=\"https://github.com/DataWar/1828-dictionary\">DataWar/1828-dictionary</a>, " +
      "which keeps Webster's 1828 text in a public database. Our thanks to Monte for keeping it free.</p>" +
      "<p>Webster's spellings are his own &mdash; <i>crystalized</i>, <i>alledged</i>, <i>traffick</i> and the like " +
      "are printed as they were in 1828, not as errors.</p>" +
      "<h2>The Holy Bible</h2>" +
      "<p>This site also carries the whole King James Version of the Bible &mdash; 66 books, 1,189 chapters, " +
      "31,102 verses &mdash; free to read and search. The King James Version is in the public domain. " +
      "Look up a passage like John 3:16, or search the whole Bible for a word.</p>" +
      "<h2>The other dictionaries</h2>" +
      "<p>Black's Law Dictionary, 1st edition (1891) and 2nd edition (1910), are scanned from the printed books; " +
      "the text was machine-read, so a word can be misread here and there. Webster's American Dictionary, " +
      "1844 edition, is the 1841 revised edition reprinted by Harper in 1844. Webster's Revised Unabridged " +
      "Dictionary, 1913, comes from the GNU Collaborative International Dictionary (GCIDE), built from the 1913 " +
      "edition; it holds the entries only, without the book's front matter or illustrations. All four are in " +
      "the public domain.</p>" +
      "<h2>Lexicon Technicum, 1704</h2>" +
      "<p>John Harris's <i>Lexicon Technicum</i>, first edition, London 1704, is also on this site — 5,632 entries, " +
      "889,448 words — widely considered the first alphabetical encyclopedia written in English, heavy on science " +
      "and mathematics. The text was machine-read from the ETH-Bibliothek Z&uuml;rich copy and cleaned up word by " +
      "word: 13,041 errors fixed, including 465 by reading the sentence around each garbled word. The book has no " +
      "printed page numbers, so entries are cited by letter section and headword. Two entries are lost entirely " +
      "and are not in this data. The next edition, 1708–1710, is on this site too.</p>" +
      "<h2>Lexicon Technicum, 1708–1710</h2>" +
      "<p>John Harris's <i>Lexicon Technicum</i>, 1708–1710 — 9,395 entries, 1,502,540 words — is also on this site. " +
      "Volume 1 is the second edition (1708); volume 2 is the first edition of that volume (1710). The text was " +
      "machine-read from the Internet Archive copies and cleaned up word by word: 114,314 errors fixed, including " +
      "2,313 by reading the sentence around each garbled word. The book has no printed page numbers, so entries " +
      "are cited by volume, letter section and headword. Volume 2 holds some very long table regions the parser " +
      "could not separate; they are kept whole rather than split by guesswork. Later editions will follow, one " +
      "at a time.</p>" +
      "<h2>Lexicon Technicum, 1716</h2>" +
      "<p>John Harris's <i>Lexicon Technicum</i>, third edition, volume 1, London 1716 — 8,429 entries, 1,019,218 words — is also on this site. " +
      "The text was machine-read from the Internet Archive copy and cleaned up word by word: 84,060 errors fixed, including " +
      "3,817 by reading the sentence around each garbled word. The book has no printed page numbers, so entries " +
      "are cited by letter section and headword. Unlike the earlier editions, this one really does have J and U sections. " +
      "Three entries are lost entirely and are not in this data. " +
      "The 1723–1725 and 1736 editions are on this site too.</p>" +
      "<h2>Lexicon Technicum, 1723–1725</h2>" +
      "<p>John Harris's <i>Lexicon Technicum</i>, 1723–1725 — 8,706 entries, 1,265,715 words — is also on this site. " +
      "Volume 1 is the fourth edition (1725); volume 2 is the second edition (1723). The text was " +
      "machine-read from the Internet Archive copies and cleaned up word by word: 133,928 errors fixed, including " +
      "4,579 by reading the sentence around each garbled word. The book has no printed page numbers, so entries " +
      "are cited by volume, letter section and headword. Seven entries are lost entirely and are not in this data. " +
      "The fifth edition, 1736, is on this site too.</p>" +
      "<h2>Lexicon Technicum, 1736</h2>" +
      "<p>John Harris's <i>Lexicon Technicum</i>, fifth edition, London 1736 — 8,492 entries, 1,849,596 words — is also on this site. " +
      "Volume 1 runs A–H, volume 2 runs I–Z. The text was machine-read from the Internet Archive copies and cleaned up word by word: " +
      "155,591 errors fixed, including 8,033 by reading the sentence around each garbled word. The book has no printed page numbers, so entries " +
      "are cited by volume, letter section and headword. Unlike the earlier editions, this one really does have J and U sections, and it " +
      "recovers entries the earlier editions lost — MACROCOSM, MACHINA Boyliana, TOPHUS, TOPOGRAPHY, TORE or Torus, and SECTA. " +
      "Two entries are still lost (ABDOMINAL, SECONDARY Planets). The front matter was re-transcribed from the printed pages, and the " +
      "volume 1 back matter is a booksellers' advertisement.</p>" +
      "<h2>Chambers's Encyclopaedia, 1860–1868</h2>" +
      "<p><i>Chambers's Encyclopaedia</i>, 1860–1868 — 24,787 articles, 9,809,499 words, in ten volumes — is also on this site. " +
      "The text was machine-read from the 1868 issue, 'WITH SUBSEQUENT CORRECTIONS', and cleaned up word by word: 157,454 errors fixed, " +
      "including 126 by reading the sentence around each garbled word. Article page numbers are the exact printed folios, checked against " +
      "the printed pages. Volume 10 carries a Supplement of 1,265 articles, marked as such. The stress accent Chambers's prints after the " +
      "stressed syllable has been taken off the headwords, so CA'TERPILLAR reads CATERPILLAR.</p>" +
      "<h2>The Catholic Encyclopedia, 1907–1922</h2>" +
      "<p><i>The Catholic Encyclopedia</i>, 1907–1922 — 9,019 articles, 15,057,655 words, in seventeen volumes — is also on this site. " +
      "The text was machine-read from the Robert Appleton Company printed books (HathiTrust record 000867126) and cleaned up word by word: 361,150 errors fixed, " +
      "including 119 by reading the sentence around each garbled word and 159 by a proofread pass. Article page numbers are the exact printed folios where they could be anchored, checked against " +
      "the printed pages. Volume 16 is the Index (1914) and volume 17 the Supplement (1922), marked as such. Two long-lost articles — 'Clandestinity' and 'Aeneas of Gaza' — were recovered from a same-edition second copy in the 2026-11-27 audit, and the Supplement volume holds some very long merged articles.</p>" +
      "<h2>The New International Encyclopaedia, 1902–1904</h2>" +
      "<p><i>The New International Encyclopaedia</i>, 1902–1904 — 51,964 articles, 17,204,094 words, in seventeen volumes — is also on this site. " +
      "The text was machine-read from the Dodd, Mead and Company printed books, first edition throughout (HathiTrust record 001461834), and cleaned up word by word: 492,741 errors fixed, " +
      "including 604 by reading the sentence around each garbled word, 18 headwords, and 406 by a proofread pass. Article page numbers are the exact printed folios where they could be anchored, checked against " +
      "the printed pages. The country of Germany is filed under GERMAN EMPIRE, the book's own heading. The AFRICA article has no headword — its text survives only in fragments — and volume 14 is missing folios 59–62 from the scan.</p>" +
      "<h2>The Century Dictionary and Cyclopedia, c. 1895</h2>" +
      "<p><i>The Century Dictionary and Cyclopedia</i>, prepared under William Dwight Whitney and published by the Century Co., " +
      "New York (copyright 1889) — 192,925 entries, 18,199,316 words, in ten volumes, the last two a Cyclopedia of Names — is also on this site. " +
      "The text was machine-read from the Internet Archive copies and cleaned up word by word: 745,414 errors fixed (Nov 2026; revised by the 2026-11-27 no-omission audit). Entries are cited by volume and printed page number; a few page numbers are interpolated where the " +
      "scan did not read one. The entry count is a lower bound — the parser missed cross-references, some proper names, and entries whose headwords " +
      "the print destroyed, and their text stays inside neighbouring entries.</p>" +
      "<h2>The Encyclopaedia Britannica</h2>" +
      "<p>The 1st edition (1768–1771), all three volumes, is on this site — 12,411 articles, 2,582,632 words — " +
      "and the 2nd edition (1778–1783), all ten volumes, is too — 10,511 articles, 10,644,785 words — " +
      "and the 3rd edition (1788–1797), all eighteen volumes, is too — 15,470 articles, 17,287,353 words. " +
      "The text was machine-read from scans of the printed books and cleaned up word by word: 281,230 errors fixed " +
      "in the 1st edition, 1,585,123 in the 2nd, and 2,224,385 in the 3rd, including the long s (&fnof;) the scanner read as f, so " +
      "&ldquo;fcience&rdquo; reads &ldquo;science&rdquo; again. Some words are still unresolved or garbled, and the " +
      "article page numbers are estimates. The spellings are the books' own, as printed. More editions will follow, " +
      "one at a time, each cleaned the same way.</p>" +
      "<h2>The founding documents</h2>" +
      "<p>The Declaration of Independence, the Constitution with all 27 amendments, the Bill of Rights, the " +
      "Articles of Confederation, all 85 Federalist Papers, the Northwest Ordinance, and Washington's Farewell " +
      "Address are on this site too, transcribed as printed, plus a page of exact quotations about God and faith " +
      "from those documents.</p>" +
      "</section>";
  }

  function renderLetter(letter) {
    main.innerHTML = '<p class="loading">Loading words beginning with ' + esc(letter.toUpperCase()) + "&hellip;</p>";
    loadLetter(letter).then(function (entries) {
      var words = Object.keys(entries).sort(function (a, b) {
        return a.localeCompare(b);
      });
      var html = '<section class="browse"><h2>Words beginning with ' + esc(letter.toUpperCase()) + "</h2>";
      html += "<p>" + words.length.toLocaleString() + " words.</p>";
      html += '<ul class="wordlist">';
      words.forEach(function (w) {
        html += '<li><a href="#/word/' + encodeURIComponent(w) + '">' + esc(entries[w].h) + "</a></li>";
      });
      html += "</ul></section>";
      main.innerHTML = html;
    }).catch(function () {
      main.innerHTML = '<p class="error">Could not load that letter. Please try again.</p>';
    });
  }

  function renderNotFound(q) {
    var list = suggestionsFor(q, 8);
    var html = '<section class="notfound"><h2>No entry for &ldquo;' + esc(q) + "&rdquo;</h2>";
    if (list.length) {
      html += "<p>Did you mean one of these?</p><ul>";
      list.forEach(function (pair) {
        html += '<li><a href="#/word/' + encodeURIComponent(pair[0]) + '">' + esc(pair[1]) + "</a></li>";
      });
      html += "</ul>";
    } else {
      html += "<p>Try another spelling, or browse by letter above.</p>";
    }
    html += "</section>";
    main.innerHTML = html;
  }

  function renderWord(word) {
    main.innerHTML = '<p class="loading">Loading &ldquo;' + esc(word) + "&rdquo;&hellip;</p>";
    loadWordsIndex().then(function () {
      var exact = findWord(word);
      if (!exact) { renderNotFound(word); return; }
      return loadLetter(firstLetter(exact)).then(function (entries) {
        var entry = entries[exact];
        if (!entry) { renderNotFound(word); return; }
        var idx = -1;
        for (var i = 0; i < wordsIndex.length; i++) {
          if (wordsIndex[i][0] === exact) { idx = i; break; }
        }
        var prev = idx > 0 ? wordsIndex[idx - 1] : null;
        var next = idx >= 0 && idx < wordsIndex.length - 1 ? wordsIndex[idx + 1] : null;
        var html = '<article class="entry"><h2>' + esc(entry.h) + "</h2>";
        html += '<div class="definition">' + entry.c + "</div>";
        html += '<nav class="wordnav" aria-label="Previous and next words"><span>';
        if (prev) html += '&larr; <a href="#/word/' + encodeURIComponent(prev[0]) + '">' + esc(prev[1]) + "</a>";
        html += "</span><span>";
        if (next) html += '<a href="#/word/' + encodeURIComponent(next[0]) + '">' + esc(next[1]) + "</a> &rarr;";
        html += "</span></nav></article>";
        main.innerHTML = html;
        document.title = entry.h + " — Webster's 1828 Dictionary";
      });
    }).catch(function () {
      main.innerHTML = '<p class="error">Could not load that word. Please try again.</p>';
    });
  }

  /* ---- Holy Bible (King James Version) ---- */

  var bibleBooks = null, bibleBooksPromise = null;
  var bibleBookCache = {};
  var bibleVerses = null, bibleVersesPromise = null;

  function loadBibleBooks() {
    if (!bibleBooksPromise) {
      bibleBooksPromise = fetch(bust("data/bible/books.json"))
        .then(function (r) {
          if (!r.ok) throw new Error("books.json failed: " + r.status);
          return r.json();
        })
        .then(function (data) { bibleBooks = data; return data; });
    }
    return bibleBooksPromise;
  }

  function loadBibleBook(slug) {
    if (bibleBookCache[slug]) return Promise.resolve(bibleBookCache[slug]);
    return fetch(bust("data/bible/" + slug + ".json"))
      .then(function (r) {
        if (!r.ok) throw new Error("book " + slug + " failed: " + r.status);
        return r.json();
      })
      .then(function (data) { bibleBookCache[slug] = data; return data; });
  }

  function loadBibleVerses() {
    if (!bibleVersesPromise) {
      bibleVersesPromise = fetch(bust("data/bible/verses.json"))
        .then(function (r) {
          if (!r.ok) throw new Error("verses.json failed: " + r.status);
          return r.json();
        })
        .then(function (data) { bibleVerses = data; return data; });
    }
    return bibleVersesPromise;
  }

  function bibleBookBySlug(slug) {
    if (!bibleBooks) return null;
    for (var i = 0; i < bibleBooks.length; i++) {
      if (bibleBooks[i].slug === slug) return bibleBooks[i];
    }
    return null;
  }

  function bibleBookByName(name) {
    if (!bibleBooks) return null;
    var n = name.trim().toLowerCase();
    if (n === "psalm") n = "psalms";
    for (var i = 0; i < bibleBooks.length; i++) {
      if (bibleBooks[i].name.toLowerCase() === n) return bibleBooks[i];
    }
    return null;
  }

  function parseReference(q) {
    // Accepts "John 3:16", "1 John 3:16", "Psalms 23", "Genesis 1:1".
    if (!bibleBooks || !q) return null;
    var text = q.trim();
    var best = null, bestLen = 0;
    for (var i = 0; i < bibleBooks.length; i++) {
      var name = bibleBooks[i].name;
      if (text.toLowerCase().indexOf(name.toLowerCase()) === 0 && name.length > bestLen) {
        best = bibleBooks[i]; bestLen = name.length;
      }
    }
    if (!best && text.toLowerCase().indexOf("psalm") === 0) {
      best = bibleBookByName("Psalms"); bestLen = 5;
    }
    if (!best) return null;
    var rest = text.slice(bestLen).trim();
    var m = rest.match(/^(\d+)\s*:\s*(\d+)$/) || rest.match(/^(\d+)$/);
    if (!m) return null;
    var chapter = parseInt(m[1], 10);
    var verse = m[2] ? parseInt(m[2], 10) : null;
    if (chapter < 1 || chapter > best.chapters) return null;
    return { book: best, chapter: chapter, verse: verse };
  }

  function goBibleReference(q) {
    loadBibleBooks().then(function () {
      var ref = parseReference(q);
      if (!ref) {
        location.hash = "#/bible/search/" + encodeURIComponent(q.trim());
        return;
      }
      var hash = "#/bible/" + ref.book.slug + "/" + ref.chapter;
      if (ref.verse) hash += "/" + ref.verse;
      location.hash = hash;
    });
  }

  function refFromId(id) {
    var bookIdx = Math.floor(id / 1000000);
    var chapter = Math.floor((id % 1000000) / 1000);
    var verse = id % 1000;
    var book = bibleBooks ? bibleBooks[bookIdx] : null;
    return { book: book, chapter: chapter, verse: verse };
  }

  function renderBibleHome() {
    main.innerHTML = '<p class="loading">Loading the Bible&hellip;</p>';
    loadBibleBooks().then(function () {
      var ot = bibleBooks.filter(function (b) { return b.testament === "OT"; });
      var nt = bibleBooks.filter(function (b) { return b.testament === "NT"; });
      function list(books) {
        var html = '<ul class="booklist">';
        books.forEach(function (b) {
          html += '<li><a href="#/bible/' + b.slug + '/">' + esc(b.name) +
            " (" + b.chapters + ")</a></li>";
        });
        return html + "</ul>";
      }
      var html = '<section class="bible"><h2>The Holy Bible &mdash; King James Version</h2>' +
        "<p>The whole Bible, free to read and search. 66 books, 1,189 chapters, 31,102 verses. " +
        "The King James Version is in the public domain.</p>" +
        '<form id="bible-word-form2" autocomplete="off">' +
        '<label class="visually-hidden" for="bible-word-box2">Search the Bible for a word</label>' +
        '<input id="bible-word-box2" type="search" placeholder="Search the Bible for a word or phrase&hellip;" aria-label="Search the Bible for a word or phrase">' +
        "<button type=\"submit\">Search</button>" +
        "</form>" +
        "<h3>Old Testament</h3>" + list(ot) +
        "<h3>New Testament</h3>" + list(nt) +
        "</section>";
      main.innerHTML = html;
      var form = document.getElementById("bible-word-form2");
      if (form) form.addEventListener("submit", function (e) {
        e.preventDefault();
        var q = document.getElementById("bible-word-box2").value.trim();
        if (q) location.hash = "#/bible/search/" + encodeURIComponent(q);
      });
    }).catch(function () {
      main.innerHTML = '<p class="error">Could not load the Bible books. Please try again.</p>';
    });
  }

  function renderBibleBook(slug) {
    main.innerHTML = '<p class="loading">Loading&hellip;</p>';
    loadBibleBooks().then(function () {
      var book = bibleBookBySlug(slug);
      if (!book) {
        main.innerHTML = '<p class="error">No such book of the Bible. <a href="#/bible/">See all 66 books</a>.</p>';
        return;
      }
      var html = '<section class="bible"><h2>' + esc(book.name) + "</h2>" +
        "<p>" + (book.testament === "OT" ? "Old Testament" : "New Testament") +
        " &middot; " + book.chapters + (book.chapters === 1 ? " chapter" : " chapters") +
        " &middot; " + book.verses.toLocaleString() + " verses</p>" +
        '<ul class="chapterlist">';
      for (var c = 1; c <= book.chapters; c++) {
        html += '<li><a href="#/bible/' + book.slug + "/" + c + '">' + c + "</a></li>";
      }
      html += '</ul><p><a href="#/bible/">&larr; All books</a></p></section>';
      main.innerHTML = html;
      document.title = book.name + " — Holy Bible (KJV)";
    }).catch(function () {
      main.innerHTML = '<p class="error">Could not load that book. Please try again.</p>';
    });
  }

  function renderBibleChapter(slug, chapter, highlightVerse) {
    main.innerHTML = '<p class="loading">Loading&hellip;</p>';
    loadBibleBooks().then(function () {
      var book = bibleBookBySlug(slug);
      if (!book || chapter < 1 || chapter > book.chapters) {
        main.innerHTML = '<p class="error">No such chapter. <a href="#/bible/">See all 66 books</a>.</p>';
        return;
      }
      return loadBibleBook(slug).then(function (data) {
        var verses = data.chapters[chapter - 1];
        var html = '<section class="bible"><h2>' + esc(book.name) + " " + chapter + "</h2>";
        html += '<div class="chapter">';
        verses.forEach(function (text, i) {
          var v = i + 1;
          var cls = (highlightVerse === v) ? ' class="verse highlight"' : ' class="verse"';
          html += '<p' + cls + ' id="v' + v + '"><span class="vnum">' + v + "</span>" +
            esc(text) + "</p>";
        });
        html += "</div>";
        html += '<nav class="wordnav" aria-label="Previous and next chapters"><span>';
        if (chapter > 1) html += '&larr; <a href="#/bible/' + slug + "/" + (chapter - 1) + '">Chapter ' + (chapter - 1) + "</a>";
        html += '</span><span><a href="#/bible/' + slug + '/">' + esc(book.name) + "</a> &middot; ";
        if (chapter < book.chapters) html += '<a href="#/bible/' + slug + "/" + (chapter + 1) + '">Chapter ' + (chapter + 1) + "</a> &rarr;";
        html += "</span></nav></section>";
        main.innerHTML = html;
        document.title = book.name + " " + chapter + " — Holy Bible (KJV)";
        if (highlightVerse) {
          var el = document.getElementById("v" + highlightVerse);
          if (el) el.scrollIntoView();
        }
      });
    }).catch(function () {
      main.innerHTML = '<p class="error">Could not load that chapter. Please try again.</p>';
    });
  }

  function highlightMatch(text, query) {
    var safe = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    try {
      return esc(text).replace(new RegExp("(" + safe + ")", "ig"), "<mark>$1</mark>");
    } catch (e) {
      return esc(text);
    }
  }

  function renderBibleSearch(query) {
    main.innerHTML = '<p class="loading">Searching the Bible for &ldquo;' + esc(query) + "&rdquo;&hellip;</p>";
    loadBibleBooks().then(function () {
      return loadBibleVerses().then(function () {
        var q = query.toLowerCase();
        var matches = [];
        var total = 0;
        for (var i = 0; i < bibleVerses.length; i++) {
          if (bibleVerses[i][1].toLowerCase().indexOf(q) !== -1) {
            total++;
            if (matches.length < 100) matches.push(bibleVerses[i]);
          }
        }
        var html = '<section class="bible"><h2>&ldquo;' + esc(query) + "&rdquo; in the Bible</h2>";
        if (!total) {
          html += "<p>No verses contain those words. Try another word or spelling.</p>";
        } else {
          html += "<p>" + total.toLocaleString() + (total === 1 ? " verse" : " verses") +
            " found" + (total > 100 ? ", showing the first 100" : "") + ".</p>";
          html += '<ul class="search-results">';
          matches.forEach(function (row) {
            var ref = refFromId(row[0]);
            if (!ref.book) return;
            html += '<li><a href="#/bible/' + ref.book.slug + "/" + ref.chapter + "/" + ref.verse + '">' +
              esc(ref.book.name) + " " + ref.chapter + ":" + ref.verse + "</a> &mdash; " +
              highlightMatch(row[1], query) + "</li>";
          });
          html += "</ul>";
        }
        html += '<p><a href="#/bible/">&larr; Back to the Bible</a></p></section>';
        main.innerHTML = html;
        document.title = "“" + query + "” — Holy Bible (KJV)";
      });
    }).catch(function () {
      main.innerHTML = '<p class="error">Could not search the Bible. Please try again.</p>';
    });
  }

  /* ---- Founding Documents ---- */

  var documentsIndex = null, documentsPromise = null;

  function loadDocuments() {
    if (!documentsPromise) {
      documentsPromise = fetch(bust("data/documents.json"))
        .then(function (r) {
          if (!r.ok) throw new Error("documents.json failed: " + r.status);
          return r.json();
        })
        .then(function (data) { documentsIndex = data; return data; });
    }
    return documentsPromise;
  }

  function renderDocumentsHome() {
    main.innerHTML = '<p class="loading">Loading the founding documents&hellip;</p>';
    loadDocuments().then(function () {
      var html = '<section class="bible"><h2>Founding Documents</h2>' +
        "<p>America's founding documents, free to read. The texts are in the public domain, " +
        "transcribed as printed, with original spellings kept.</p>" +
        '<p><a href="docs/christian-nation.html"><strong>God and Faith in the Founding Documents</strong></a> &mdash; ' +
        "every reference to God and faith in these documents, quoted word for word.</p>" +
        '<ul class="doclist">';
      documentsIndex.forEach(function (d) {
        html += '<li><a href="docs/' + d.slug + '.html">' + esc(d.title) + " (" + esc(d.year) + ")</a><br>" +
          esc(d.description) + "</li>";
      });
      html += "</ul></section>";
      main.innerHTML = html;
      document.title = "Founding Documents — Webster's 1828 Dictionary";
    }).catch(function () {
      main.innerHTML = '<p class="error">Could not load the founding documents. Please try again.</p>';
    });
  }

  /* ---- Additional dictionaries (Black's 1st/2nd, Webster 1844/1913) ---- */

  var DICTS = {
    "johnson-dictionary-1755": { title: "Johnson's Dictionary", year: "1755",
      dir: "data/johnson-dictionary-1755", count: "32,890 entries",
      letters: "abcdefghijklmnopqrstuvwxyz",
      note: "Samuel Johnson's A Dictionary of the English Language, first edition, London 1755 — two volumes, A–K and L–Z. Scanned from the Internet Archive copies and cleaned up word by word — 408,227 machine-reading errors fixed (Nov 2026), including 18,902 by reading the sentence around each garbled word. Entries are cited by volume and printed page number. 32,890 entries were parsed; the books are usually said to hold about 42,773, so some entries were missed by the parser — their text is still in the cleaned file in reading order." },
    "blacks-1st": { title: "Black's Law Dictionary, 1st edition", year: "1891",
      dir: "data/blacks-1st", count: "15,934 words",
      note: "Scanned from the 1891 printed book and corrected against two other scans of the same book — 1,766 OCR errors fixed (Nov 2026). A word can still be misread here and there." },
    "blacks-2nd": { title: "Black's Law Dictionary, 2nd edition", year: "1910",
      dir: "data/blacks-2nd", count: "12,232 words",
      note: "Scanned from the 1910 printed book and corrected against two other scans of the same book — 6,691 OCR errors fixed (Nov 2026). A word can still be misread here and there." },
    "webster-1844": { title: "Webster's American Dictionary", year: "1844",
      dir: "data/webster-1844", count: "48,058 words",
      note: "The 1841 revised edition, reprinted by Harper in 1844 with added appendix words. Scanned text; some words are misread." },
    "webster-1913": { title: "Webster's Revised Unabridged Dictionary", year: "1913",
      dir: "data/webster-1913", count: "96,427 words",
      note: "From the GNU Collaborative International Dictionary (GCIDE), built from the 1913 edition. Entries only; no front matter or illustrations." },
    "lexicon-technicum-1704": { title: "Lexicon Technicum", year: "1704",
      dir: "data/lexicon-technicum-1704", count: "5,632 entries",
      letters: "abcdefghijklmnopqrstuvwxyz",
      note: "John Harris's Lexicon Technicum, first edition, London 1704 — widely considered the first alphabetical encyclopedia written in English, heavy on science and mathematics. Scanned from the ETH-Bibliothek Zürich copy and cleaned up word by word — 13,041 machine-reading errors fixed (Nov 2026), including 465 by reading the sentence around each garbled word. The book has no printed page numbers: entries are cited by letter section and headword. Two entries are lost entirely and are not in this data." },
    "lexicon-technicum-1708-1710": { title: "Lexicon Technicum", year: "1708–1710",
      dir: "data/lexicon-technicum-1708-1710", count: "9,395 entries",
      letters: "abcdefghijklmnopqrstuvwxyz", frontmatter: true,
      note: "John Harris's Lexicon Technicum, 1708–1710 — volume 1 is the second edition (1708), volume 2 the first edition of that volume (1710). Scanned from the Internet Archive copies and cleaned up word by word — 114,314 machine-reading errors fixed (Nov 2026), including 2,313 by reading the sentence around each garbled word. The book has no printed page numbers: entries are cited by volume, letter section and headword. Volume 2 holds some very long table regions the parser could not separate; they are kept whole." },
    "lexicon-technicum-1716": { title: "Lexicon Technicum", year: "1716",
      dir: "data/lexicon-technicum-1716", count: "8,429 entries",
      letters: "abcdefghijklmnopqrstuvwxyz", frontmatter: true,
      note: "John Harris's Lexicon Technicum, third edition, volume 1, London 1716. Scanned from the Internet Archive copy and cleaned up word by word — 84,060 machine-reading errors fixed (Nov 2026), including 3,817 by reading the sentence around each garbled word. The book has no printed page numbers: entries are cited by letter section and headword. Unlike the earlier editions, this one really does have J and U sections. Three entries are lost entirely and are not in this data." },
    "lexicon-technicum-1723-1725": { title: "Lexicon Technicum", year: "1723–1725",
      dir: "data/lexicon-technicum-1723-1725", count: "8,706 entries",
      letters: "abcdefghijklmnopqrstuvwxyz", frontmatter: true,
      note: "John Harris's Lexicon Technicum, 1723–1725 — volume 1 is the fourth edition (1725), volume 2 the second edition (1723). Scanned from the Internet Archive copies and cleaned up word by word — 133,928 machine-reading errors fixed (Nov 2026), including 4,579 by reading the sentence around each garbled word. The book has no printed page numbers: entries are cited by volume, letter section and headword. Seven entries are lost entirely and are not in this data; volume 2 holds some very long table regions the parser could not separate; they are kept whole." },
    "lexicon-technicum-1736": { title: "Lexicon Technicum", year: "1736",
      dir: "data/lexicon-technicum-1736", count: "8,492 entries",
      letters: "abcdefghijklmnopqrstuvwxyz", frontmatter: true,
      note: "John Harris's Lexicon Technicum, fifth edition, London 1736 — volume 1 runs A–H, volume 2 runs I–Z. Scanned from the Internet Archive copies and cleaned up word by word — 155,591 machine-reading errors fixed (Nov 2026), including 8,033 by reading the sentence around each garbled word. The book has no printed page numbers: entries are cited by volume, letter section and headword. Unlike the earlier editions, this one really does have J and U sections. Long-lost entries recovered here: MACROCOSM, MACHINA Boyliana, TOPHUS, TOPOGRAPHY, TORE or Torus, and SECTA. Two entries are still lost (ABDOMINAL, SECONDARY Planets). The PRINTING and PRINTS articles were not split from the PRINCIPLE entry by the parser — their text is inside it. The front matter was re-transcribed from the printed pages in November 2026; the volume 1 back matter is a booksellers' advertisement." },
    "century-dictionary-c1895": { title: "The Century Dictionary and Cyclopedia", year: "c. 1895",
      dir: "data/century-dictionary-c1895", count: "192,925 entries",
      letters: "abcdefghijklmnopqrstuvwxyz", frontmatter: true,
      note: "The Century Dictionary and Cyclopedia, prepared under William Dwight Whitney and published by the Century Co., New York (copyright 1889) — ten volumes, the last two a Cyclopedia of Names. Scanned from the Internet Archive copies and cleaned up word by word — 745,414 machine-reading errors fixed (Nov 2026; revised by the 2026-11-27 no-omission audit). Entries are cited by volume and printed page number; a few page numbers are interpolated where the scan did not read one. 192,925 entries were parsed, a lower bound — the parser missed cross-references, some proper names, and entries whose headwords the print destroyed, and their text stays inside neighbouring entries. One oddity: hundreds of place entries in the Cyclopedia of Names open with a 'Population (1890)…' line, so they all file under the headword POPULATION." },
  };

  var dictWordsCache = {};    // slug -> [[key, display], ...]
  var dictWordsPromise = {};  // slug -> promise
  var dictLetterCache = {};   // slug -> {letter -> {key: [{h, c}, ...]}}

  function dictKey(q) {
    return (q || "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");
  }

  function loadDictWords(slug) {
    if (!dictWordsPromise[slug]) {
      dictWordsPromise[slug] = fetch(bust(DICTS[slug].dir + "/words.json"))
        .then(function (r) {
          if (!r.ok) throw new Error(slug + " words.json failed: " + r.status);
          return r.json();
        })
        .then(function (data) { dictWordsCache[slug] = data; return data; });
    }
    return dictWordsPromise[slug];
  }

  function loadDictLetter(slug, letter) {
    letter = (letter || "#").toLowerCase();
    dictLetterCache[slug] = dictLetterCache[slug] || {};
    if (dictLetterCache[slug][letter]) return Promise.resolve(dictLetterCache[slug][letter]);
    return fetch(bust(DICTS[slug].dir + "/" + letter + ".json"))
      .then(function (r) {
        if (!r.ok) throw new Error(slug + " letter " + letter + " failed: " + r.status);
        return r.json();
      })
      .then(function (data) { dictLetterCache[slug][letter] = data; return data; });
  }

  function findDictWord(slug, q) {
    var index = dictWordsCache[slug];
    if (!index) return null;
    var lo = 0, hi = index.length - 1;
    while (lo <= hi) {
      var mid = (lo + hi) >> 1;
      var w = index[mid][0];
      if (w === q) return w;
      if (w < q) lo = mid + 1; else hi = mid - 1;
    }
    return null;
  }

  function dictSuggestionsFor(slug, q, limit) {
    var index = dictWordsCache[slug];
    if (!index || !q) return [];
    var out = [];
    var i, w;
    for (i = 0; i < index.length && out.length < limit; i++) {
      w = index[i][0];
      if (w.indexOf(q) === 0) out.push(index[i]);
    }
    if (out.length < limit) {
      for (i = 0; i < index.length && out.length < limit; i++) {
        w = index[i][0];
        if (w.indexOf(q) > 0 && out.indexOf(index[i]) === -1) out.push(index[i]);
      }
    }
    return out;
  }

  function dictLettersHtml(slug) {
    var letters = (DICTS[slug] && DICTS[slug].letters) || "abcdefghijklmnopqrstuvwxyz";
    var html = "";
    for (var i = 0; i < letters.length; i++) {
      var letter = letters[i];
      html += '<a href="#/' + slug + "/letter/" + letter + '">' + letter.toUpperCase() + "</a>";
    }
    return html;
  }

  function renderDictionariesHome() {
    var html = '<section class="bible"><h2>Dictionaries</h2>' +
      "<p>Twelve dictionaries, all in the public domain, all free to read and search.</p>" +
      '<ul class="doclist">' +
      '<li><a href="#/">Webster\'s 1828 Dictionary</a><br>Noah Webster\'s <i>An American Dictionary of the English Language</i>, 1828. About 61,500 words, checked word by word against the printed pages, with 491 machine-reading errors fixed.</li>';
    Object.keys(DICTS).forEach(function (slug) {
      var d = DICTS[slug];
      html += '<li><a href="#/' + slug + '/">' + esc(d.title) + " (" + d.year + ")</a><br>" +
        esc(d.count) + ". " + esc(d.note) + "</li>";
    });
    html += "</ul></section>";
    main.innerHTML = html;
    document.title = "Dictionaries — Webster's 1828 Dictionary";
  }

  function renderDictHome(slug) {
    var d = DICTS[slug];
    main.innerHTML = '<p class="loading">Loading ' + esc(d.title) + "&hellip;</p>";
    loadDictWords(slug).then(function () {
      var html = '<section class="bible"><h2>' + esc(d.title) + " (" + d.year + ")</h2>" +
        "<p>" + esc(d.count) + ". " + esc(d.note) + "</p>" +
        '<form id="dict-search-form" autocomplete="off">' +
        '<label class="visually-hidden" for="dict-search-box">Look up a word</label>' +
        '<input id="dict-search-box" type="search" placeholder="Look up a word&hellip;" aria-label="Look up a word">' +
        "<button type=\"submit\">Look up</button>" +
        "</form>" +
        '<nav class="letters" aria-label="Browse by letter">' + dictLettersHtml(slug) + "</nav>" +
        '<p class="random"><button type="button" id="dict-random-word">Show me a random word</button></p>' +
        (d.frontmatter ? '<p><a href="#/' + slug + '/word/frontmatter">Front matter</a> &middot; <a href="#/' + slug + '/word/backmatter">Back matter</a></p>' : "") +
        '<p><a href="#/dictionaries/">&larr; All dictionaries</a></p>' +
        "</section>";
      main.innerHTML = html;
      document.title = d.title + " (" + d.year + ")";
      var form = document.getElementById("dict-search-form");
      if (form) form.addEventListener("submit", function (e) {
        e.preventDefault();
        var q = dictKey(document.getElementById("dict-search-box").value);
        if (q) location.hash = "#/" + slug + "/word/" + encodeURIComponent(q);
      });
      var btn = document.getElementById("dict-random-word");
      if (btn) btn.addEventListener("click", function () {
        var index = dictWordsCache[slug];
        var pair = index[Math.floor(Math.random() * index.length)];
        location.hash = "#/" + slug + "/word/" + encodeURIComponent(pair[0]);
      });
    }).catch(function () {
      main.innerHTML = '<p class="error">Could not load that dictionary. Please try again.</p>';
    });
  }

  function renderDictNotFound(slug, q) {
    var d = DICTS[slug];
    var list = dictSuggestionsFor(slug, q, 8);
    var html = '<section class="notfound"><h2>No entry for &ldquo;' + esc(q) + "&rdquo; in " + esc(d.title) + "</h2>";
    if (list.length) {
      html += "<p>Did you mean one of these?</p><ul>";
      list.forEach(function (pair) {
        html += '<li><a href="#/' + slug + "/word/" + encodeURIComponent(pair[0]) + '">' + esc(pair[1]) + "</a></li>";
      });
      html += "</ul>";
    } else {
      html += "<p>Try another spelling, or browse by letter above.</p>";
    }
    html += '<p><a href="#/' + slug + '/">&larr; Back to ' + esc(d.title) + "</a></p></section>";
    main.innerHTML = html;
  }

  function renderDictWord(slug, word) {
    var d = DICTS[slug];
    main.innerHTML = '<p class="loading">Loading &ldquo;' + esc(word) + "&rdquo;&hellip;</p>";
    loadDictWords(slug).then(function () {
      var index = dictWordsCache[slug];
      var exact = findDictWord(slug, word);
      var idx = -1;
      if (exact) {
        for (var i = 0; i < index.length; i++) {
          if (index[i][0] === exact) { idx = i; break; }
        }
      }
      function showDictEntries(entries) {
        var list = entries[exact || word];
        if (!list || !list.length) { renderDictNotFound(slug, word); return; }
        var prev = idx > 0 ? index[idx - 1] : null;
        var next = idx >= 0 && idx < index.length - 1 ? index[idx + 1] : null;
        var html = '<article class="entry"><h2>' + esc(list[0].h) + "</h2>";
        var hasVol = list.some(function (e) { return e.v; });
        if (!hasVol && idx >= 0 && index[idx][2]) {
          var row = index[idx];
          if (row.length > 4 && row[4] != null) {
            var vol = "Volume " + britRoman(row[3]);
            html += '<p class="article-meta">' + vol + " &middot; p. " + esc(String(row[4])) + "</p>";
          } else {
            html += '<p class="article-meta">Section ' + esc(row[2]) + "</p>";
          }
        }
        list.forEach(function (entry, i) {
          if (entry.v) {
            var row = (idx >= 0 && index[idx + i] && index[idx + i][0] === exact) ? index[idx + i] : null;
            var vol = "Volume " + britRoman(entry.v);
            if (row && row.length > 4 && row[4] != null) {
              html += '<p class="article-meta">' + vol + " &middot; p. " + esc(String(row[4])) + "</p>";
            } else {
              var sec = (idx >= 0 && index[idx][2]) ? " &middot; Section " + esc(index[idx][2]) : "";
              html += '<p class="article-meta">' + vol + sec + "</p>";
            }
          }
          html += '<div class="definition">' + entry.c + "</div>";
        });
        html += '<nav class="wordnav" aria-label="Previous and next words"><span>';
        if (prev) html += '&larr; <a href="#/' + slug + "/word/" + encodeURIComponent(prev[0]) + '">' + esc(prev[1]) + "</a>";
        html += "</span><span>";
        if (next) html += '<a href="#/' + slug + "/word/" + encodeURIComponent(next[0]) + '">' + esc(next[1]) + "</a> &rarr;";
        html += "</span></nav>";
        html += '<p><a href="#/' + slug + '/">&larr; ' + esc(d.title) + "</a></p></article>";
        main.innerHTML = html;
        document.title = list[0].h + " — " + d.title;
      }
      if (!exact) {
        // Front and back matter live in their own files, not in words.json.
        if (d.frontmatter && (word === "frontmatter" || word === "backmatter")) {
          return loadDictLetter(slug, word).then(function (entries) {
            if (entries[word] && entries[word].length) { showDictEntries(entries); return; }
            renderDictNotFound(slug, word);
          });
        }
        renderDictNotFound(slug, word); return;
      }
      return loadDictLetter(slug, firstLetter(exact)).then(function (entries) {
        if (entries[exact] && entries[exact].length) { showDictEntries(entries); return; }
        // Some records live in a file named after the entry itself (e.g. front matter).
        return loadDictLetter(slug, exact).then(showDictEntries);
      });
    }).catch(function () {
      main.innerHTML = '<p class="error">Could not load that word. Please try again.</p>';
    });
  }

  function renderDictLetter(slug, letter) {
    var d = DICTS[slug];
    main.innerHTML = '<p class="loading">Loading words beginning with ' + esc(letter.toUpperCase()) + "&hellip;</p>";
    loadDictLetter(slug, letter).then(function (entries) {
      var keys = Object.keys(entries).sort(function (a, b) { return a.localeCompare(b); });
      var html = '<section class="browse"><h2>' + esc(d.title) + " &mdash; words beginning with " + esc(letter.toUpperCase()) + "</h2>";
      html += "<p>" + keys.length.toLocaleString() + " words.</p>";
      html += '<ul class="wordlist">';
      keys.forEach(function (w) {
        html += '<li><a href="#/' + slug + "/word/" + encodeURIComponent(w) + '">' + esc(entries[w][0].h) + "</a></li>";
      });
      html += "</ul>";
      html += '<p><a href="#/' + slug + '/">&larr; ' + esc(d.title) + "</a></p></section>";
      main.innerHTML = html;
      document.title = d.title + " — " + letter.toUpperCase();
    }).catch(function () {
      main.innerHTML = '<p class="error">Could not load that letter. Please try again.</p>';
    });
  }

  // Encyclopaedia Britannica editions. Data shape matches the dictionaries:
  // data/<slug>/<letter>.json is a dict key -> [{h, c}] (paragraph HTML),
  // and words.json is a sorted list of [key, display, volume, page].
  // Article page numbers are interpolated estimates (about ±20 pages),
  // except the twelve Volume I treatise pages, which are exact.
  var BRIT = {
    "britannica-1st": {
      title: "Encyclopaedia Britannica, 1st edition",
      years: "1768–1771",
      dir: "data/britannica-1st",
      count: "12,411 articles",
      note: "Scanned from the 1768–1771 printed books and cleaned up word by word — 281,230 machine-reading errors fixed, including the long s the scanner read as f. About one word in seventy is still unresolved or garbled; article page numbers are estimates."
    },
    "britannica-2nd": {
      title: "Encyclopaedia Britannica, 2nd edition",
      years: "1778–1783",
      dir: "data/britannica-2nd",
      count: "10,511 articles",
      note: "Scanned from the 1778–1783 printed books and cleaned up word by word — 1,585,123 machine-reading errors fixed, including the long s the scanner read as f. About 64,000 words are still unresolved or garbled; the pages run continuously 1–9199 across all ten volumes, and article page numbers are estimates."
    },
    "britannica-3rd": {
      title: "Encyclopaedia Britannica, 3rd edition",
      years: "1788–1797",
      dir: "data/britannica-3rd",
      count: "15,470 articles",
      note: "Scanned from the 1788–1797 printed books and cleaned up word by word — 2,224,385 machine-reading errors fixed, including the long s the scanner read as f and errors fixed by reading the sentence around each garbled word. About one word in seventy is still unresolved or garbled; article page numbers are estimates."
    },
  };

  var CHAMB = {
    "chambers-encyclopaedia-1860-68": {
      title: "Chambers's Encyclopaedia",
      years: "1860–1868",
      dir: "data/chambers-encyclopaedia-1860-68",
      count: "24,787 articles",
      exactPages: true,
      note: "Scanned from the 1860–1868 printed books (the 1868 issue, 'WITH SUBSEQUENT CORRECTIONS') and cleaned up word by word — 157,454 machine-reading errors fixed, including 126 by reading the sentence around each garbled word. Article page numbers are the exact printed folios, checked against the printed pages. Volume 10 carries a Supplement of 1,265 articles, marked as such."
    },
    "catholic-encyclopedia-1907-1912": {
      title: "The Catholic Encyclopedia",
      years: "1907–1922",
      dir: "data/catholic-encyclopedia-1907-1912",
      count: "9,019 articles",
      exactPages: true,
      flagLabels: {1: "Index", 2: "Supplement"},
      note: "Scanned from the 1907–1912 printed books (Robert Appleton Company, New York), with the Index volume (1914) and the Supplement volume (1922), and cleaned up word by word — 361,150 machine-reading errors fixed, including 119 by reading the sentence around each garbled word and 159 by a proofread pass. Article page numbers are the exact printed folios where they could be anchored, checked against the printed pages. Volume 16 is the Index and volume 17 the Supplement, marked as such."
    },
    "new-international-encyclopaedia-1902-1904": {
      title: "The New International Encyclopaedia",
      years: "1902–1904",
      dir: "data/new-international-encyclopaedia-1902-1904",
      count: "51,964 articles",
      exactPages: true,
      note: "Scanned from the 1902–1904 printed books (Dodd, Mead and Company, New York), first edition throughout, and cleaned up word by word — 492,741 machine-reading errors fixed, including 604 by reading the sentence around each garbled word, 18 headwords, and 406 by a proofread pass. Article page numbers are the exact printed folios where they could be anchored, checked against the printed pages. The country of Germany is filed under GERMAN EMPIRE, the book's own heading. The AFRICA article has no headword — its text survives only in fragments."
    },
    "colliers-new-encyclopedia-1921": {
      title: "Collier's New Encyclopedia",
      years: "1921",
      dir: "data/colliers-new-encyclopedia-1921",
      count: "24,380 articles",
      exactPages: true,
      note: "Scanned from the 1921 printed books (P. F. Collier & Son Company, New York), first edition, and cleaned up word by word — 86,093 machine-reading errors fixed, including 566 by cross-check against the proofread Wikisource text and 19 by a proofread pass. Article page numbers are the exact printed folios where they could be anchored, checked against the printed pages. The BENIN page (volume 1, folios 485–486) was filled from a verified same-edition second copy and the printed page images."
    },
  };

  // Britannica and Chambers's share the same article machinery; the table
  // lookup below finds the work in either table.
  function workFor(slug) {
    return BRIT[slug] || CHAMB[slug];
  }

  var britWordsCache = {};    // slug -> [[key, display, volume, page, supplement?], ...]
  var britWordsPromise = {};  // slug -> promise
  var britLetterCache = {};   // slug -> {letter -> {key: [{h, c, s?}, ...]}}

  function britKey(q) {
    return (q || "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");
  }

  function britRoman(n) {
    n = +n;
    if (!n || n < 1) return String(n);
    var table = [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
    var out = "";
    var rest = n;
    while (rest >= 10) { out += "X"; rest -= 10; }
    table.forEach(function (pair) {
      while (rest >= pair[0]) { out += pair[1]; rest -= pair[0]; }
    });
    return out;
  }

  function loadBritWords(slug) {
    if (!britWordsPromise[slug]) {
      britWordsPromise[slug] = fetch(bust(workFor(slug).dir + "/words.json"))
        .then(function (r) {
          if (!r.ok) throw new Error(slug + " words.json failed: " + r.status);
          return r.json();
        })
        .then(function (data) { britWordsCache[slug] = data; return data; });
    }
    return britWordsPromise[slug];
  }

  function loadBritLetter(slug, letter) {
    letter = (letter || "#").toLowerCase();
    britLetterCache[slug] = britLetterCache[slug] || {};
    if (britLetterCache[slug][letter]) return Promise.resolve(britLetterCache[slug][letter]);
    return fetch(bust(workFor(slug).dir + "/" + letter + ".json"))
      .then(function (r) {
        if (!r.ok) throw new Error(slug + " letter " + letter + " failed: " + r.status);
        return r.json();
      })
      .then(function (data) { britLetterCache[slug][letter] = data; return data; });
  }

  // Binary search over the sorted words index; returns the first index of
  // the key, or -1 when the key is absent.
  function findBritArticle(slug, q) {
    var index = britWordsCache[slug];
    if (!index) return -1;
    var lo = 0, hi = index.length - 1, found = -1;
    while (lo <= hi) {
      var mid = (lo + hi) >> 1;
      var w = index[mid][0];
      if (w === q) { found = mid; hi = mid - 1; }
      else if (w < q) lo = mid + 1;
      else hi = mid - 1;
    }
    return found;
  }

  function britEntriesFor(slug, q) {
    var index = britWordsCache[slug];
    if (!index) return [];
    var out = [];
    for (var i = 0; i < index.length; i++) {
      if (index[i][0] === q) out.push(index[i]);
    }
    return out;
  }

  function britSuggestionsFor(slug, q, limit) {
    var index = britWordsCache[slug];
    if (!index || !q) return [];
    var out = [];
    var i, w;
    for (i = 0; i < index.length && out.length < limit; i++) {
      w = index[i][0];
      if (w.indexOf(q) === 0 && out.indexOf(index[i]) === -1) out.push(index[i]);
    }
    if (out.length < limit) {
      for (i = 0; i < index.length && out.length < limit; i++) {
        w = index[i][0];
        if (w.indexOf(q) > 0 && out.indexOf(index[i]) === -1) out.push(index[i]);
      }
    }
    return out;
  }

  function renderBritannicaHome() {
    var html = '<section class="bible"><h2>Encyclopaedia Britannica</h2>' +
      "<p>Every edition from the 1st (1768) through the 13th (1926) is in the public domain. " +
      "They are being added one at a time, each cleaned up word by word from the printed books.</p>" +
      '<ul class="doclist">';
    Object.keys(BRIT).forEach(function (slug) {
      var d = BRIT[slug];
      html += '<li><a href="#/' + slug + '/">' + esc(d.title) + " (" + d.years + ")</a><br>" +
        esc(d.count) + ". " + esc(d.note) + "</li>";
    });
    html += "</ul></section>";
    main.innerHTML = html;
    document.title = "Encyclopaedia Britannica — Webster's 1828 Dictionary";
  }

  function renderBritHome(slug) {
    var d = workFor(slug);
    var backLink = BRIT[slug]
      ? '<p><a href="#/britannica/">&larr; All Britannica editions</a></p>'
      : '<p><a href="#/">&larr; Home</a></p>';
    main.innerHTML = '<p class="loading">Loading ' + esc(d.title) + "&hellip;</p>";
    loadBritWords(slug).then(function () {
      var html = '<section class="bible"><h2>' + esc(d.title) + " (" + d.years + ")</h2>" +
        "<p>" + esc(d.count) + ". " + esc(d.note) + "</p>" +
        '<form id="brit-search-form" autocomplete="off">' +
        '<label class="visually-hidden" for="brit-search-box">Look up an article</label>' +
        '<input id="brit-search-box" type="search" placeholder="Look up an article&hellip; e.g. America, Anatomy" aria-label="Look up an article">' +
        "<button type=\"submit\">Look up</button>" +
        "</form>" +
        '<nav class="letters" aria-label="Browse by letter">' + dictLettersHtml(slug) + "</nav>" +
        '<p class="random"><button type="button" id="brit-random-article">Show me a random article</button></p>' +
        backLink +
        "</section>";
      main.innerHTML = html;
      document.title = d.title + " (" + d.years + ")";
      var form = document.getElementById("brit-search-form");
      if (form) form.addEventListener("submit", function (e) {
        e.preventDefault();
        var q = britKey(document.getElementById("brit-search-box").value);
        if (q) location.hash = "#/" + slug + "/article/" + encodeURIComponent(q);
      });
      var btn = document.getElementById("brit-random-article");
      if (btn) btn.addEventListener("click", function () {
        var index = britWordsCache[slug];
        var pair = index[Math.floor(Math.random() * index.length)];
        location.hash = "#/" + slug + "/article/" + encodeURIComponent(pair[0]);
      });
    }).catch(function () {
      main.innerHTML = '<p class="error">Could not load that edition. Please try again.</p>';
    });
  }

  function renderBritLetter(slug, letter) {
    var d = workFor(slug);
    main.innerHTML = '<p class="loading">Loading articles beginning with ' + esc(letter.toUpperCase()) + "&hellip;</p>";
    loadBritLetter(slug, letter).then(function (entries) {
      var keys = Object.keys(entries).sort(function (a, b) { return a.localeCompare(b); });
      var html = '<section class="browse"><h2>' + esc(d.title) + " &mdash; articles beginning with " + esc(letter.toUpperCase()) + "</h2>";
      html += "<p>" + keys.length.toLocaleString() + " articles.</p>";
      html += '<ul class="wordlist">';
      keys.forEach(function (w) {
        var idxFlag = entries[w].some(function (e) { return e.idx; });
        var sup = entries[w].some(function (e) { return e.s; });
        html += '<li><a href="#/' + slug + "/article/" + encodeURIComponent(w) + '">' + esc(entries[w][0].h) + "</a>" + (idxFlag ? " (Index)" : (sup ? " (Supplement)" : "")) + "</li>";
      });
      html += "</ul>";
      html += '<p><a href="#/' + slug + '/">&larr; ' + esc(d.title) + "</a></p></section>";
      main.innerHTML = html;
      document.title = d.title + " — " + letter.toUpperCase();
    }).catch(function () {
      main.innerHTML = '<p class="error">Could not load that letter. Please try again.</p>';
    });
  }

  function renderBritNotFound(slug, q) {
    var d = workFor(slug);
    var list = britSuggestionsFor(slug, q, 8);
    var html = '<section class="notfound"><h2>No article for &ldquo;' + esc(q) + "&rdquo; in " + esc(d.title) + "</h2>";
    if (list.length) {
      html += "<p>Did you mean one of these?</p><ul>";
      list.forEach(function (pair) {
        html += '<li><a href="#/' + slug + "/article/" + encodeURIComponent(pair[0]) + '">' + esc(pair[1]) + "</a></li>";
      });
      html += "</ul>";
    } else {
      html += "<p>Try another spelling, or browse by letter above.</p>";
    }
    html += '<p><a href="#/' + slug + '/">&larr; Back to ' + esc(d.title) + "</a></p></section>";
    main.innerHTML = html;
  }

  function renderBritArticle(slug, key) {
    var d = workFor(slug);
    main.innerHTML = '<p class="loading">Loading &ldquo;' + esc(key) + "&rdquo;&hellip;</p>";
    loadBritWords(slug).then(function () {
      var idx = findBritArticle(slug, key);
      if (idx < 0) { renderBritNotFound(slug, key); return; }
      return loadBritLetter(slug, firstLetter(key)).then(function (entries) {
        var list = entries[key];
        if (!list || !list.length) { renderBritNotFound(slug, key); return; }
        var index = britWordsCache[slug];
        // words.json entries for this key, in the same order as the
        // letter-file list, carry each article's volume and page.
        var meta = britEntriesFor(slug, key);
        var prev = idx > 0 ? index[idx - 1] : null;
        var next = idx + list.length < index.length ? index[idx + list.length] : null;
        var html = '<article class="entry"><h2>' + esc(list[0].h) + "</h2>";
        list.forEach(function (entry, i) {
          var m = meta[i];
          var tag = "";
          if (d.flagLabels && m && m[4] != null) { tag = d.flagLabels[m[4]] || ""; }
          else if ((m && m[4]) || entry.s) { tag = "Supplement"; }
          if (m && m[3] != null) {
            html += '<p class="article-meta">Volume ' + britRoman(m[2]) + (tag ? " &middot; " + tag : "") + " &middot; " + (d.exactPages ? "page " : "about page ") + m[3] + "</p>";
          } else if (m) {
            html += '<p class="article-meta">Volume ' + britRoman(m[2]) + (tag ? " &middot; " + tag : "") + "</p>";
          }
          html += '<div class="definition">' + entry.c + "</div>";
        });
        html += '<nav class="wordnav" aria-label="Previous and next articles"><span>';
        if (prev) html += '&larr; <a href="#/' + slug + "/article/" + encodeURIComponent(prev[0]) + '">' + esc(prev[1]) + "</a>";
        html += "</span><span>";
        if (next) html += '<a href="#/' + slug + "/article/" + encodeURIComponent(next[0]) + '">' + esc(next[1]) + "</a> &rarr;";
        html += "</span></nav>";
        html += '<p><a href="#/' + slug + '/">&larr; ' + esc(d.title) + "</a></p></article>";
        main.innerHTML = html;
        document.title = list[0].h + " — " + d.title;
      });
    }).catch(function () {
      main.innerHTML = '<p class="error">Could not load that article. Please try again.</p>';
    });
  }

  function route() {
    var hash = location.hash || "#/";
    var parts = hash.replace(/^#\/?/, "").split("/");
    var kind = parts[0] || "";
    if (kind === "word" && parts[1]) {
      renderWord(normalize(decodeURIComponent(parts[1])));
    } else if (kind === "letter" && parts[1]) {
      renderLetter(parts[1].toLowerCase());
    } else if (kind === "bible") {
      document.title = "Holy Bible (KJV) — Webster's 1828 Dictionary";
      if (parts[1] === "search" && parts[2]) {
        renderBibleSearch(decodeURIComponent(parts[2]));
      } else if (parts[1] && parts[2] && parts[3]) {
        renderBibleChapter(parts[1], parseInt(parts[2], 10), parseInt(parts[3], 10));
      } else if (parts[1] && parts[2]) {
        renderBibleChapter(parts[1], parseInt(parts[2], 10), null);
      } else if (parts[1]) {
        renderBibleBook(parts[1]);
      } else {
        renderBibleHome();
      }
    } else if (kind === "documents") {
      document.title = "Founding Documents — Webster's 1828 Dictionary";
      renderDocumentsHome();
    } else if (kind === "dictionaries") {
      document.title = "Dictionaries — Webster's 1828 Dictionary";
      renderDictionariesHome();
    } else if (kind === "britannica") {
      document.title = "Encyclopaedia Britannica — Webster's 1828 Dictionary";
      renderBritannicaHome();
    } else if (BRIT[kind]) {
      var bslug = kind;
      if (parts[1] === "article" && parts[2]) {
        renderBritArticle(bslug, britKey(decodeURIComponent(parts[2])));
      } else if (parts[1] === "letter" && parts[2]) {
        renderBritLetter(bslug, parts[2].toLowerCase());
      } else {
        renderBritHome(bslug);
      }
    } else if (CHAMB[kind]) {
      var cslug = kind;
      if (parts[1] === "article" && parts[2]) {
        renderBritArticle(cslug, britKey(decodeURIComponent(parts[2])));
      } else if (parts[1] === "letter" && parts[2]) {
        renderBritLetter(cslug, parts[2].toLowerCase());
      } else {
        renderBritHome(cslug);
      }
    } else if (DICTS[kind]) {
      var slug = kind;
      if (parts[1] === "word" && parts[2]) {
        renderDictWord(slug, dictKey(decodeURIComponent(parts[2])));
      } else if (parts[1] === "letter" && parts[2]) {
        renderDictLetter(slug, parts[2].toLowerCase());
      } else {
        renderDictHome(slug);
      }
    } else if (kind === "about") {
      document.title = "About — Webster's 1828 Dictionary";
      renderAbout();
    } else {
      document.title = "Webster's 1828 Dictionary";
      renderHome();
    }
    window.scrollTo(0, 0);
  }

  // Letter navigation.
  (function buildLetters() {
    var html = "";
    for (var i = 0; i < 26; i++) {
      var letter = String.fromCharCode(97 + i);
      html += '<a href="#/letter/' + letter + '">' + letter.toUpperCase() + "</a>";
    }
    lettersNav.innerHTML = html;
  })();

  searchForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var q = normalize(searchBox.value);
    if (!q) return;
    hideSuggestions();
    location.hash = "#/word/" + encodeURIComponent(q);
  });

  searchBox.addEventListener("input", function () {
    var q = searchBox.value;
    if (q.trim().length < 2) { hideSuggestions(); return; }
    loadWordsIndex().then(function () { showSuggestions(q); }).catch(function () {});
  });

  searchBox.addEventListener("blur", function () {
    setTimeout(hideSuggestions, 200);
  });

  searchBox.addEventListener("focus", function () {
    if (searchBox.value.trim().length >= 2) showSuggestions(searchBox.value);
  });

  window.addEventListener("hashchange", function () {
    hideSuggestions();
    route();
  });

  loadWordsIndex().catch(function () {
    main.innerHTML = '<p class="error">The dictionary data could not be loaded. Please check your connection and try again.</p>';
  });
  route();
})();
