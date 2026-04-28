/** 8 Investing Legends — full bios. */
export const LEGENDS = [
  {
    id: "buffett",
    name: "Warren Buffett",
    title: "The Oracle of Omaha",
    born: "1930",
    bio: "Warren Buffett is the chairman and CEO of Berkshire Hathaway, the most successful long-term investor of the modern era. Starting with a paper-route savings of a few thousand dollars, he built a $700B+ conglomerate by buying wonderful businesses at fair prices and holding them for decades. His mentor was Benjamin Graham, but his sharpest evolution came from Charlie Munger, who pushed him beyond cigar-butt value investing toward quality-at-a-fair-price. Buffett's real edge is temperament — the ability to do nothing for years and then act decisively when prices crash. He famously lives in the same Omaha house he bought in 1958 and writes annual letters that are now studied as canon. For a 25-year-old Canadian with $1,784 to invest, Buffett's most useful idea is not stock picking — it's that you have 50 years of compounding ahead, and your job is to not screw that up.",
    rules: [
      "Rule #1: Never lose money. Rule #2: Never forget Rule #1.",
      "Buy wonderful businesses at fair prices, not fair businesses at wonderful prices.",
      "Time is the friend of the wonderful business and the enemy of the mediocre.",
      "Be fearful when others are greedy, greedy when others are fearful.",
      "Risk comes from not knowing what you are doing — invest only in your circle of competence.",
    ],
    quotes: [
      "Our favorite holding period is forever.",
      "If you aren't willing to own a stock for 10 years, don't even think about owning it for 10 minutes.",
      "It is far better to buy a wonderful company at a fair price than a fair company at a wonderful price.",
    ],
    book: "The Intelligent Investor (Graham, with Buffett's commentary) — and every Berkshire annual letter (free at berkshirehathaway.com).",
    apply: "You hold MSFT, BAM, CSU, XEQT — these are textbook Buffett quality compounders. Treat them as forever. Resize your speculative names (CIFR, SGML, MQ) so a total wipeout there doesn't dent the long-term compound math on your core."
  },
  {
    id: "munger",
    name: "Charlie Munger",
    title: "The Abominable No-Man",
    born: "1924–2023",
    bio: "Charlie Munger was Buffett's vice-chairman, intellectual sparring partner, and the most quotable rationalist in finance. A self-taught polymath who built Wesco Financial separately, he taught Buffett that paying up for quality beats hunting for cigar butts. Munger was famous for his 'inverted thinking' — figure out what makes a portfolio fail, then avoid that. His Poor Charlie's Almanack is a masterclass in mental models. He believed in extreme concentration (3-5 great ideas), holding forever, and reading 500 pages a day. He died at 99 still on Berkshire's board. For you specifically: Munger would say the highest-leverage thing you can do at 25 is build your earning power and stay out of the way of compound interest.",
    rules: [
      "Invert, always invert. List how to fail, then don't do those things.",
      "It's not supposed to be easy. Anyone who finds it easy is stupid.",
      "Take a simple idea and take it seriously.",
      "Concentrate in your best ideas — diversification is for the ignorant.",
      "Avoid 'envy, resentment, revenge, and self-pity' — they destroy compounding.",
    ],
    quotes: [
      "The big money is not in the buying or the selling, but in the waiting.",
      "I never allow myself to have an opinion on anything that I don't know the other side's argument better than they do.",
      "Show me the incentive and I'll show you the outcome.",
    ],
    book: "Poor Charlie's Almanack — Peter Kaufman, ed. (the bible of mental models).",
    apply: "Apply inversion to your portfolio: what would make it fail? Over-concentrating in speculative micro-caps; selling MSFT in a panic; chasing TikTok stocks. Avoid those, and the rest is easy."
  },
  {
    id: "lynch",
    name: "Peter Lynch",
    title: "The Tenbagger Hunter",
    born: "1944",
    bio: "Peter Lynch ran Fidelity's Magellan Fund from 1977-1990, compounding at 29.2% annually — turning $10,000 into $280,000 in 13 years. He bought 'tenbaggers' (10x stocks) by walking around malls, watching what his kids consumed, and reading 10-Ks. Lynch popularized 'invest in what you know' but warned: knowing the product is step one; you still have to verify the financials. He retired at 46 to spend time with his family. His books — One Up On Wall Street and Beating the Street — are the most accessible primers ever written for amateur investors. For a Canadian student investor, his core message is: your day-to-day life gives you an edge over Wall Street if you pay attention.",
    rules: [
      "Invest in what you know — but verify the numbers.",
      "If you can't explain the business in 2 sentences to a 10-year-old, don't buy it.",
      "Stocks are not lottery tickets — there's a company behind every one.",
      "Average down on conviction, never on hope.",
      "Look for tenbaggers in boring industries with hidden growth.",
    ],
    quotes: [
      "Know what you own, and know why you own it.",
      "The real key to making money in stocks is not to get scared out of them.",
      "Far more money has been lost preparing for corrections than in the corrections themselves.",
    ],
    book: "One Up On Wall Street — Peter Lynch.",
    apply: "You're 25 in Montreal — you see CIFR (crypto mining), HOOD (your generation's broker), MDA (Cdn space). Your edge is consumer + Cdn small-cap insight. Verify each thesis with 5 years of revenue + margin data before sizing up."
  },
  {
    id: "graham",
    name: "Benjamin Graham",
    title: "The Father of Value Investing",
    born: "1894–1976",
    bio: "Benjamin Graham invented value investing as an academic discipline. After surviving the 1929 crash, he formalized two ideas that still anchor the field: 1) Mr. Market, the manic-depressive business partner who quotes you a price every day — you can ignore him or transact with him, but never let him dictate your view of value, and 2) Margin of Safety, the buffer between price and intrinsic value that protects you from being wrong. Graham taught Buffett at Columbia, and his Security Analysis (1934) and The Intelligent Investor (1949) remain foundational. He preferred a quantitative, almost actuarial approach: buy diversified baskets of below-net-current-asset stocks. For a beginner, his framework is the cleanest mental scaffold for thinking about price vs. value.",
    rules: [
      "Always demand a margin of safety — buy at a discount to intrinsic value.",
      "Mr. Market is your servant, not your master.",
      "Distinguish between investing (analysis-based) and speculation (price-based).",
      "Diversify across at least 10-30 names if you're following his quantitative approach.",
      "Never let recent performance of the market change your strategy.",
    ],
    quotes: [
      "In the short run, the market is a voting machine; in the long run, it is a weighing machine.",
      "The investor's chief problem — and even his worst enemy — is likely to be himself.",
      "The essence of investment management is the management of risks, not the management of returns.",
    ],
    book: "The Intelligent Investor — Benjamin Graham (read Chapters 8 and 20 first).",
    apply: "Use Mr. Market explicitly: when CIFR drops 30% on no news, ask 'did business value change?' If no, ignore. If yes, sell. Force a margin-of-safety check on every Stock Analyser verdict."
  },
  {
    id: "bogle",
    name: "John C. Bogle",
    title: "The Founder of Vanguard",
    born: "1929–2019",
    bio: "Jack Bogle launched the first index mutual fund in 1976 — laughed off Wall Street, mocked as 'un-American.' Today, Vanguard manages $9T+ and index investing dominates global flows. Bogle's central insight was deceptively simple: most active managers don't beat the market after fees, so just buy the market. He preached costs, simplicity, and patience. He argued that for the average investor, a low-cost broad index fund held forever beats stock-picking, market-timing, and almost every alternative. His Common Sense on Mutual Funds turned millions of ordinary savers into millionaires. For a 25-year-old, Bogle is the strongest argument that XEQT-style ETFs deserve to be your portfolio's foundation, with stock-picking as the satellite.",
    rules: [
      "Costs matter. A 1% fee compounds to 26% lost over 30 years.",
      "Don't look for the needle — buy the haystack.",
      "Stay the course. Don't trade. Don't time.",
      "Match your asset allocation to your time horizon, then ignore the noise.",
      "Time in the market beats timing the market.",
    ],
    quotes: [
      "The two greatest enemies of the equity fund investor are expenses and emotions.",
      "Don't do something. Just stand there.",
      "Time is your friend; impulse is your enemy.",
    ],
    book: "The Little Book of Common Sense Investing — John Bogle.",
    apply: "XEQT is your Bogle position — keep adding to it monthly via auto-deposit, ignore price. Your goal: TFSA core = 60-80% in XEQT/index, with the rest in your high-conviction stock-picks."
  },
  {
    id: "dalio",
    name: "Ray Dalio",
    title: "The All-Weather Architect",
    born: "1949",
    bio: "Ray Dalio founded Bridgewater Associates from his New York apartment and built it into the largest hedge fund in the world. His core innovation was the All Weather portfolio — a risk-parity allocation designed to perform across all economic regimes (growth/inflation/deflation/contraction). Dalio is also known for radical transparency at Bridgewater and his Principles, a 600-page playbook on decision-making and life. He pioneered the use of explicit decision rules — write down your rules, test them against data, and follow them mechanically rather than emotionally. For a young investor, Dalio's gift is teaching you to systematize your decisions instead of reinventing them every time the market scares you.",
    rules: [
      "Pain + Reflection = Progress. Write down every mistake.",
      "Diversify across uncorrelated return streams — different economic regimes win at different times.",
      "Have explicit, written principles for every recurring decision.",
      "Be radically open-minded — actively seek out people who disagree with you.",
      "Don't trust your gut — trust your tested process.",
    ],
    quotes: [
      "He who lives by the crystal ball will eat shattered glass.",
      "The biggest mistake investors make is to believe that what happened in the recent past is likely to persist.",
      "Cash is trash, but only relative to the right alternatives.",
    ],
    book: "Principles — Ray Dalio (Part 2 is the investing meat).",
    apply: "Use Dalio's reflection loop: every trade in your Trade Journal must have a 'lesson' field. Quarterly, re-read 3 months of journal — patterns appear that you'd never spot in real time."
  },
  {
    id: "marks",
    name: "Howard Marks",
    title: "The Cycle Whisperer",
    born: "1946",
    bio: "Howard Marks co-founded Oaktree Capital and is famous for his memos — investing letters that have been required reading since the 1990s (Buffett reads every one). His core themes: market psychology drives cycles, you can't predict cycles but you can locate where you are in one, and 'second-level thinking' is the only way to outperform. First-level thinking says 'this is a good company so I'll buy.' Second-level thinking says 'this is a good company AND everyone agrees, so the price already reflects it.' For a beginner, Marks teaches you to ask 'what does my buy decision imply about everyone else's view, and is that asymmetry justified?'",
    rules: [
      "There's a difference between being right and being right at the right time.",
      "Risk means more things can happen than will happen — plan for ranges.",
      "Use second-level thinking — ask what's already priced in.",
      "Investment success is asymmetric: protect against losses first.",
      "Market cycles are inevitable — adjust aggressiveness to where in the cycle you are.",
    ],
    quotes: [
      "The most important thing is being more right than wrong.",
      "Experience is what you got when you didn't get what you wanted.",
      "You can't predict, you can prepare.",
    ],
    book: "The Most Important Thing — Howard Marks. (Then: Mastering the Market Cycle.)",
    apply: "Before any buy, write down: 'What does the consensus think about this stock? Where am I different, and why is the consensus wrong?' If you can't answer #2, you're paying full price for an obvious view."
  },
  {
    id: "fisher",
    name: "Philip Fisher",
    title: "The Growth Investor",
    born: "1907–2004",
    bio: "Philip Fisher pioneered growth investing. While Graham focused on cheapness, Fisher focused on quality of management, R&D culture, customer loyalty, and long-runway growth. His 'scuttlebutt' method — asking customers, competitors, and ex-employees about a company — is the original primary research. Buffett famously said his style is 85% Graham + 15% Fisher. Fisher's son Ken popularized the family approach further. His 15 Points to Look for in a Common Stock is the gold-standard growth-investor checklist. For a 25-year-old, Fisher reminds you that the best 30-year compounders are not statistically cheap — they're qualitatively excellent.",
    rules: [
      "Pay up for quality — great businesses rarely trade cheap.",
      "Use scuttlebutt: talk to customers and competitors before reading any analyst report.",
      "The best time to sell a great business is almost never.",
      "Management quality matters more than any single quarter's numbers.",
      "Watch R&D intensity, employee loyalty, and customer retention as leading indicators.",
    ],
    quotes: [
      "If the job has been correctly done when a common stock is purchased, the time to sell it is — almost never.",
      "The wise investor can profit if he can think independently of the crowd.",
      "Conservative investors sleep well.",
    ],
    book: "Common Stocks and Uncommon Profits — Philip Fisher.",
    apply: "For MSFT, CSU, BAM — ask the Fisher 15. Are they expanding R&D? Is leadership owner-operator? Is the runway 10+ years long? If yes to all, they're buy-and-hold positions, not trades."
  }
];

export const getLegend = (id) => LEGENDS.find((l) => l.id === id);
