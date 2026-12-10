export type CourseTopic = {
  slug: string;
  title: string;
  seoTitle: string;
  description: string;
  introduction: string;
  sections: {
    heading: string;
    body: string;
    points: string[];
  }[];
  audience: string;
  faqs: {
    question: string;
    answer: string;
  }[];
};

export const courseTopics: CourseTopic[] = [
  {
    slug: 'trading-institute',
    title: 'Trading Institute & Online Trading Courses',
    seoTitle: 'Trading Institute & Online Trading Courses | IGROW',
    description:
      'Explore trading education at IGROW Learning Society in Kolkata. Learn how to compare trading academies, course formats, and market research topics.',
    introduction:
      'Choosing a trading institute is about more than finding a course with an attractive name. Learners should understand the subjects covered, the way examples are taught, the support available, and the risks involved before enrolling.',
    sections: [
      {
        heading: 'What to look for in a trading academy',
        body:
          'People searching for the best trading institute or best trading academy should compare the learning experience rather than rely on a superlative. Look for a clear syllabus, practical examples, realistic discussion of losses, and transparent course terms.',
        points: [
          'Ask which markets and concepts a program actually covers.',
          'Check whether the format is online, in person, or a combination.',
          'Understand fees, duration, instructor access, and any completion criteria.',
        ],
      },
      {
        heading: 'Online trading courses and guided study',
        body:
          'An online trading course can make it easier to study at a flexible pace, but flexibility does not replace practice or risk management. Use a written learning plan, review examples carefully, and avoid treating lessons or signals as a promise of returns.',
        points: [
          'Start with market terminology and how orders work.',
          'Keep notes on the reasoning behind an example, not just its outcome.',
          'Practice with a simulator before considering real-money decisions.',
        ],
      },
      {
        heading: 'Trading education and market research',
        body:
          'Trading education and market research are related but different activities. Education explains concepts and methods; research evaluates a question using evidence and a repeatable process. A sound course should help learners distinguish analysis from certainty.',
        points: [
          'Compare more than one explanation of a market move.',
          'Record assumptions and review them when new information appears.',
          'Treat every strategy as uncertain and manage potential losses.',
        ],
      },
    ],
    audience:
      'New learners comparing trading classes, online programs, and market education options in Kolkata or elsewhere in India.',
    faqs: [
      {
        question: 'Does a trading course guarantee profit?',
        answer:
          'No. Trading involves risk, and education cannot guarantee a particular outcome or remove the possibility of loss.',
      },
      {
        question: 'How can I compare trading institutes?',
        answer:
          'Ask for the current syllabus, teaching format, total cost, instructor details, and written terms. Be cautious of guaranteed returns or pressure to deposit money.',
      },
    ],
  },
  {
    slug: 'stock-market-training',
    title: 'Stock Market Trading Courses & Share Market Training',
    seoTitle: 'Stock Market Courses & Share Market Training | IGROW',
    description:
      'Understand what to look for in stock market and share market training, from market basics and company research to chart reading and risk.',
    introduction:
      'Stock market education can help learners understand how shares are traded and how market information is assessed. A useful stock market trading course should explain its scope clearly and separate educational examples from investment recommendations.',
    sections: [
      {
        heading: 'Stock market basics before strategies',
        body:
          'Before studying a stock market strategy, learn how exchanges, orders, liquidity, and price changes work. These foundations make it easier to interpret charts and company information without assuming that any single indicator predicts the future.',
        points: [
          'Learn the difference between market and limit orders.',
          'Understand volatility, liquidity, and the possibility of gaps.',
          'Use examples to practice reading price and volume information.',
        ],
      },
      {
        heading: 'Choosing a stock market institute',
        body:
          'If you are searching for the “best stock market institute” or a share market training institute, review the actual curriculum, teaching approach, and fees. Ask whether the program discusses both technical analysis and the limits of market forecasts.',
        points: [
          'Request a topic outline and sample learning material.',
          'Check whether live examples are explained after the event as well as before it.',
          'Confirm what support and course access are included in the stated fee.',
        ],
      },
      {
        heading: 'Stock market research as a learning skill',
        body:
          'A stock market research course may introduce learners to questions about a company, its sector, and the broader market. Research should identify sources and assumptions; it should not be presented as a certain prediction of future share prices.',
        points: [
          'Separate a company’s reported facts from an analyst’s interpretation.',
          'Compare information across time periods and relevant peers.',
          'Write down what evidence would change a conclusion.',
        ],
      },
    ],
    audience:
      'Beginners and developing learners who want a structured introduction to stock market or share market concepts.',
    faqs: [
      {
        question: 'Are stock market training and investment advice the same?',
        answer:
          'No. Training explains concepts and methods. It is not necessarily personal investment advice, and learners should assess their own circumstances and risk.',
      },
      {
        question: 'What should I ask before enrolling in a stock market course?',
        answer:
          'Ask for the current syllabus, teaching format, examples of course materials, fees, and a clear statement of what the course does and does not provide.',
      },
    ],
  },
  {
    slug: 'forex-trading',
    title: 'Forex Trading Institute & Market Analysis Training',
    seoTitle: 'Forex Trading & Market Analysis Training | IGROW',
    description:
      'Learn the concepts to compare in forex education, including currency pairs, market drivers, chart analysis, leverage, and risk.',
    introduction:
      'Forex markets involve exchanging one currency for another and can move quickly as economic and market conditions change. Forex education should explain how quotes, costs, and risk work before learners consider any trading approach.',
    sections: [
      {
        heading: 'Core concepts in forex trading',
        body:
          'A forex trading institute or course should make market terminology understandable. Learners can begin by studying currency pairs, bid and ask prices, spreads, trading sessions, and how news may affect exchange rates.',
        points: [
          'Read a currency quote and identify the base and quote currencies.',
          'Understand spreads, transaction costs, and order execution.',
          'Compare how different timeframes can tell different stories.',
        ],
      },
      {
        heading: 'Forex market analysis training',
        body:
          'Forex market analysis training may cover economic context, price behaviour, and technical tools. Analysis describes scenarios and uncertainty; it does not make an exchange-rate move predictable or assure a successful trade.',
        points: [
          'Distinguish scheduled economic releases from market interpretation.',
          'Check whether a chart observation has been tested beyond one example.',
          'Write down invalidation points and possible loss before evaluating an idea.',
        ],
      },
      {
        heading: 'Leverage and risk awareness',
        body:
          'Leverage can magnify both gains and losses. Before using it, learners should understand margin requirements, liquidation conditions, and how a small market move can have a large effect on account value.',
        points: [
          'Read the provider’s contract and margin terms.',
          'Never assume that a stop order eliminates all execution risk.',
          'Avoid risking money needed for essential expenses.',
        ],
      },
    ],
    audience:
      'Learners who want to understand currency markets and the risks that distinguish forex from other markets.',
    faqs: [
      {
        question: 'Is forex trading risk-free with training?',
        answer:
          'No. Training cannot remove market, leverage, execution, or provider risks. Forex trading can result in losses.',
      },
      {
        question: 'What does forex market analysis include?',
        answer:
          'Depending on the course, it may discuss currency quotes, economic context, price charts, and risk scenarios. Confirm the current syllabus with the provider.',
      },
    ],
  },
  {
    slug: 'trading-for-beginners',
    title: 'Trading Classes for Beginners',
    seoTitle: 'Trading Classes for Beginners | IGROW Learning Society',
    description:
      'A beginner-friendly guide to learning trading fundamentals, practicing with examples, understanding risk, and comparing course options.',
    introduction:
      'Trading classes for beginners should start with the language and mechanics of markets, not promises of quick results. A step-by-step learning path helps new learners ask better questions and recognize uncertainty.',
    sections: [
      {
        heading: 'A practical learning sequence',
        body:
          'Begin with how markets and orders work, then study how prices are displayed and what can cause them to change. Only after understanding these basics should a learner compare strategies or indicators.',
        points: [
          'Learn basic terms such as order, spread, volatility, and liquidity.',
          'Study one market at a time instead of switching between unrelated strategies.',
          'Use a simulator or paper journal to practice without risking capital.',
        ],
      },
      {
        heading: 'How to assess beginner trading classes',
        body:
          'Ask whether a class explains its examples, limitations, and potential losses. A responsible introduction should make it clear that past examples and simulated results do not guarantee future outcomes.',
        points: [
          'Request a lesson outline and expected time commitment.',
          'Check whether questions can be raised and how support is provided.',
          'Read enrollment, refund, and access terms before paying.',
        ],
      },
      {
        heading: 'Build habits before taking risk',
        body:
          'A written process is more useful than trying to predict every market move. Record what you observed, why it mattered, and what would prove your idea wrong. Review the notes for process quality, not just whether a trade gained or lost.',
        points: [
          'Set learning goals that do not depend on making money.',
          'Keep practice separate from funds needed for daily life.',
          'Pause if a course or seller pressures you to deposit or borrow money.',
        ],
      },
    ],
    audience:
      'People new to trading who want foundational instruction and a cautious way to compare beginner courses.',
    faqs: [
      {
        question: 'Can beginners start with live trading?',
        answer:
          'Beginners should first understand the product and its risks. Practice tools can help build familiarity, but simulated results are not the same as live trading.',
      },
      {
        question: 'How long does it take to learn trading?',
        answer:
          'There is no fixed timeline. It depends on the subject, prior knowledge, study time, and practice. Be skeptical of promises to become profitable by a set date.',
      },
    ],
  },
  {
    slug: 'technical-analysis',
    title: 'Technical Analysis Course: Charts, Market Structure & Price Action',
    seoTitle: 'Technical Analysis Course & Institute | IGROW',
    description:
      'Explore technical analysis topics including chart reading, market structure, price action, and how to assess the limits of indicators.',
    introduction:
      'Technical analysis studies historical market data, often using price charts and volume. A technical analysis course can help learners describe patterns consistently, while also understanding that a pattern is not a guarantee of what happens next.',
    sections: [
      {
        heading: 'Chart analysis and market structure',
        body:
          'Chart analysis begins with selecting a timeframe and observing how price has moved. Market structure is a way to describe relationships between highs, lows, ranges, and trends; different observers may interpret the same chart differently.',
        points: [
          'Mark relevant price areas before choosing an indicator.',
          'Compare higher and lower timeframes without assuming they must agree.',
          'Record the conditions that would invalidate a chart interpretation.',
        ],
      },
      {
        heading: 'Price action and technical tools',
        body:
          'Price action focuses on the movement of price itself. A price action trading course should explain how its examples are selected, while a market structure analysis course should define how trends and ranges are identified. Indicators can summarize past data, but adding more tools does not necessarily make a decision more reliable.',
        points: [
          'Define a pattern before reviewing its outcome.',
          'Consider transaction costs and market conditions in examples.',
          'Avoid treating a chart setup as a certain entry or exit signal.',
        ],
      },
      {
        heading: 'Selecting a technical analysis institute',
        body:
          'When comparing a technical analysis institute or chart analysis training institute, ask for a syllabus that explains chart methods, practice expectations, and limitations. An advanced trading analysis course should build on clear foundations rather than simply add jargon.',
        points: [
          'Ask how learners receive feedback on chart exercises.',
          'Look for examples from both successful and unsuccessful scenarios.',
          'Confirm whether the course is educational and not personalized advice.',
        ],
      },
    ],
    audience:
      'Learners who want to read and describe price charts across stock, forex, or crypto markets.',
    faqs: [
      {
        question: 'Does technical analysis predict prices?',
        answer:
          'It can help describe historical price behaviour and frame scenarios, but it cannot predict outcomes with certainty.',
      },
      {
        question: 'Are price action and market structure the same?',
        answer:
          'They are related chart-reading concepts, but they are not identical. A course should define its terms and explain how its methods are applied.',
      },
    ],
  },
  {
    slug: 'market-analysis',
    title: 'Trading & Financial Market Analysis Courses',
    seoTitle: 'Trading & Financial Market Analysis Courses | IGROW',
    description:
      'Learn how market analysis approaches differ across stocks, forex, and crypto, and what to ask about live, advanced, and institutional analysis training.',
    introduction:
      'Market analysis is the process of examining information to understand possible conditions and risks. If your search is for the “best trading analysis institute” or a “professional market analysis institute,” look for a clear method and discussion of uncertainty—not claims of certain predictions.',
    sections: [
      {
        heading: 'Compare analysis across markets',
        body:
          'A financial market analysis course or crypto market analysis course may discuss how stocks, currencies, and digital assets differ in structure, information, and volatility. The same method may not work in every market, so learners should ask which instruments and examples a course actually covers.',
        points: [
          'Separate market facts from interpretation and opinion.',
          'Check the date, source, and timeframe of each example.',
          'Consider liquidity, volatility, and costs in any scenario.',
        ],
      },
      {
        heading: 'Advanced and live market analysis training',
        body:
          'An advanced trading analysis course and live market analysis training should explain the method being demonstrated and the risks of acting on incomplete information. Live commentary can change as new data arrives and should not be treated as a guaranteed trade instruction.',
        points: [
          'Ask how live examples are reviewed after the market closes.',
          'Look for explicit discussion of uncertainty and alternative scenarios.',
          'Do not confuse commentary with personalized financial advice.',
        ],
      },
      {
        heading: 'Institutional analysis: ask what the term means',
        body:
          'The phrase institutional trading analysis course can mean different things. Ask whether it refers to studying public market data, institutional terminology, or a specific professional process. Do not assume a course provides access to proprietary institutional data or professional credentials.',
        points: [
          'Request definitions for specialist terms before enrolling.',
          'Confirm any claimed access, qualification, or certification in writing.',
          'Compare the advertised description with the actual course materials.',
        ],
      },
    ],
    audience:
      'Learners comparing analysis education for stock, forex, and crypto markets, from foundational concepts to advanced topics.',
    faqs: [
      {
        question: 'What is the difference between analysis and a trading signal?',
        answer:
          'Analysis explains observations and possible scenarios. A signal suggests an action. Neither can ensure a result, and learners should understand the risks and source of any signal.',
      },
      {
        question: 'Does IGROW provide every type of market analysis course listed here?',
        answer:
          'Course offerings can change. Contact IGROW to confirm the current syllabus, available markets, teaching format, and whether a specific topic is included.',
      },
    ],
  },
  {
    slug: 'market-research',
    title: 'Market Research & Trading Strategy Education',
    seoTitle: 'Market Research & Trading Strategy Education | IGROW',
    description:
      'Learn the foundations of market research, trading strategy evaluation, and research methods for stock and financial markets.',
    introduction:
      'Market research starts with a clear question and a repeatable way to examine evidence. Whether studying a stock, a trading strategy, or broader financial markets, a careful process helps separate observation from assumption.',
    sections: [
      {
        heading: 'A repeatable research process',
        body:
          'When searching for the “best trading research institute” or a market research training institute, look for a program that teaches learners to define a question, find relevant information, and document uncertainty. Research is stronger when another person can see the sources, assumptions, and reasoning behind a conclusion.',
        points: [
          'Write a specific research question before collecting examples.',
          'Use dated sources and note where information came from.',
          'Keep contrary evidence rather than selecting only supporting examples.',
        ],
      },
      {
        heading: 'Stock market and financial market research',
        body:
          'A stock market research course may examine companies, sectors, and market context. A broader financial market analysis course can compare instruments and their risks. In both cases, a research note is an informed view, not a promise about future prices.',
        points: [
          'Distinguish reported data from forecasts and personal interpretation.',
          'Compare like with like and note when data periods differ.',
          'State what new evidence could change the conclusion.',
        ],
      },
      {
        heading: 'Trading strategy research and development',
        body:
          'A trading strategy research course can introduce how to define rules and check them against suitable historical examples. Someone looking for a trading research & development institute should ask how research is scoped and evaluated. Costs, changing conditions, and overfitting all matter when testing a strategy.',
        points: [
          'Write rules clearly enough that another learner could follow them.',
          'Separate test data from examples used to develop the idea.',
          'Review losing periods and changing market conditions.',
        ],
      },
    ],
    audience:
      'Learners interested in research methods, strategy evaluation, stock analysis, and financial market education.',
    faqs: [
      {
        question: 'Is market research the same as a market prediction?',
        answer:
          'No. Research evaluates available evidence and assumptions. A prediction is uncertain and should not be presented as a guaranteed outcome.',
      },
      {
        question: 'What should a market research course explain?',
        answer:
          'Ask how it teaches source quality, research questions, assumptions, testing limits, and the difference between educational research and personalized advice.',
      },
    ],
  },
  {
    slug: 'professional-trader-training',
    title: 'Professional Trader Training & Advanced Education',
    seoTitle: 'Professional Trader Training Institute | IGROW',
    description:
      'Compare professional trader training by syllabus, practice, risk education, and transparent outcomes. No course can guarantee trading results.',
    introduction:
      'Professional trader training should mean a more structured study of markets and decision-making, not a promise of professional status or income. Learners should verify what a program teaches and what qualifications, if any, it actually awards.',
    sections: [
      {
        heading: 'What advanced trader education can involve',
        body:
          'Advanced study may build on market mechanics, research, chart interpretation, and risk controls. The exact topics vary by program, so ask for the current outline instead of assuming that “professional” or “advanced” means the same thing everywhere.',
        points: [
          'Review prerequisites and expected prior knowledge.',
          'Ask how practice work is reviewed and what feedback is available.',
          'Confirm whether a completion certificate is offered and what it represents.',
        ],
      },
      {
        heading: 'Evaluate process, not promises',
        body:
          'A professional trader training institute should be willing to explain fees, course terms, instructor experience, and the limits of its examples. Be cautious of claims about guaranteed returns, a guaranteed job, or a fixed timeline to profitability.',
        points: [
          'Request terms in writing before paying.',
          'Check claims about certification with the named issuing organization.',
          'Do not borrow or risk essential funds based on marketing promises.',
        ],
      },
      {
        heading: 'Continue learning with evidence',
        body:
          'Long-term development involves reviewing decisions, updating assumptions, and learning from both favourable and unfavourable outcomes. A consistent record can reveal whether a process is understood, even when individual results vary.',
        points: [
          'Keep a decision journal with reasons and risk assumptions.',
          'Review results over a meaningful sample, not one trade.',
          'Separate educational practice from real-money activity.',
        ],
      },
    ],
    audience:
      'Learners with foundational market knowledge who are comparing advanced or professional-level education.',
    faqs: [
      {
        question: 'Does completing trader training make someone a certified professional?',
        answer:
          'Not automatically. Ask whether a recognized qualification is offered, who issues it, and how to verify it independently.',
      },
      {
        question: 'Can professional training guarantee a trading career?',
        answer:
          'No. Education cannot guarantee employment, income, or trading performance. Evaluate any career-related claim carefully and in writing.',
      },
    ],
  },
];

export function getCourseTopic(slug: string) {
  return courseTopics.find((topic) => topic.slug === slug);
}
