const InterviewsSample = (() => {
  const bank = ['banking', 'large'];
  const health = ['health_care', 'public'];
  const supply = ['wholesale_trade', 'mid'];
  const common = ['any', 'any'];
  const sample = { evidence: 'sample' };

  function row(id, type, where, text, fields = {}) {
    return { id, type, industry: where[0], size: where[1], where: [where], text, n: 1, sources: [sample], ...fields };
  }
  const question = (id, where, topic, text, shows, sinks, model, families = []) =>
    row(id, 'question', where, text, { topic, shows, sinks, model, families, weight: .4 });
  const process = (id, where, employer, length, steps) => row(id, 'process', where, employer, {
    employer, length, steps: steps.map(([name, note]) => ({ name, note })),
  });

  const rows = [
    question('intro', common, 'about_you', 'Tell me about yourself.',
      'A short thread from your experience to this job.', 'Starting at the beginning of your résumé and reading every stop.',
      'I started on a service desk, where I learned to find out what someone needed before offering help. I took on the daily reconciliation because I liked seeing every number add up. I’d bring both habits to this role.'),
    question('interest', common, 'why_us', 'What made you apply here?',
      'One detail about the work and a reason it matters to you.', 'Praise that could fit any employer.',
      'The posting says you teach customers to use the self-service tools. I liked doing that at my last job because it gave people a way to solve the problem on their own next time.'),
    question('client', bank, 'customers', 'Tell me about a time you helped a frustrated client.',
      'Listens first, agrees on what happens next and follows through.', 'Blames the client or promises something outside their control.',
      'A client called twice about a delayed transfer. I checked the reference first, explained where it had stopped and agreed to call with an update at four. I called even though the transfer was still pending.', ['advisor']),
    question('sell', bank, 'selling', 'How would you introduce a new product to a customer who only came in to make a deposit?',
      'Asks about a need, asks permission to explain, accepts no.', 'Treats each visit as a pitch or offers a product before checking fit.',
      'I’d finish the deposit. If the customer mentioned saving for a move, I’d ask if they wanted to hear about an option for that money. I’d explain the access rules and fees before talking about the rate.', ['advisor', 'sales']),
    question('cash', bank, 'accuracy', 'How do you keep cash counts accurate when there is a line?',
      'A repeatable way to count and handle a mismatch.', 'Speeds up the count or silently corrects a difference.',
      'I count the same way each time, keep each transaction separate and stop if the balance doesn’t match. I record the difference and ask the designated person to check it with me.', ['advisor']),
    question('integrity', bank, 'integrity', 'What would you do if a colleague bypassed a required check?',
      'Protects the customer, checks the facts and uses the proper channel.', 'Assumes intent, covers for the colleague or spreads the story.',
      'I would pause the transaction if I could do so safely. I’d confirm what the procedure requires, note what I actually saw and raise it with the designated supervisor.', ['advisor']),
    question('service', bank, 'work_style', 'What does good service look like when you have to say no?',
      'Explains the reason and offers a useful next step.', 'Hides behind policy or offers an exception they cannot deliver.',
      'I’d explain what I can confirm about the decision, check what the person needs by when and offer another way to reach that goal if one is available.', ['advisor', 'service']),
    question('conflict', common, 'teamwork', 'Tell me about a conflict on a team and how you worked through it.',
      'Explains the disagreement and your own part in resolving it.', 'Takes all the credit or describes the other person as the problem.',
      'A teammate and I disagreed about what to count in our weekly report. We each brought a case the other rule handled poorly. We wrote a shared definition and added the cases to our checks.'),
    question('mistake', common, 'mistakes', 'Tell me about a mistake you caught before it got worse.',
      'Owns the error, fixes it and describes what changed afterwards.', 'Picks a harmless answer with no action or lesson.',
      'I spotted a duplicate in the daily totals just after sending the report. I told the recipients which number had changed and why. Then I added a duplicate check before the report runs.'),
    question('priorities', common, 'priorities', 'How do you handle two requests that are both urgent?',
      'Checks impact and deadlines, then agrees on an order.', 'Promises both before understanding the work.',
      'I ask what each person needs and what slips if it comes later. If both really need the same slot, I bring the trade-off to the person responsible and give both requesters a clear time.'),
    question('data', health, 'data_tools', 'How would you investigate a jump in the number on a hospital dashboard?',
      'Checks definitions, freshness and changes in the patient mix before drawing conclusions.', 'Calls the jump a trend before checking the denominator.',
      'I’d compare the dates and counts feeding both versions, check for duplicates and ask if the unit changed its intake. I’d report what I verified and what the dashboard still couldn’t tell us.', ['data']),
    question('privacy', health, 'integrity', 'How do you protect patient information in your reporting?',
      'Limits access and detail to what the work needs.', 'Copies identifiable records into a shared report.',
      'I start with the smallest set of fields I need and keep the work in the approved workspace. In the report, I combine small groups and check that only the named team can open it.', ['data']),
    question('delivery', supply, 'communication', 'How would you explain a late shipment to a customer?',
      'Verifies the facts and gives a reliable next update.', 'Guesses at a date or passes blame to the warehouse.',
      'I’d check the carrier scan and available stock. I’d give the customer the date I can confirm, offer a partial shipment if it helps and agree when I’ll update them.', ['supply']),
    question('result', common, 'strengths', 'What result are you proudest of, and what did you do to get it?',
      'A clear result with your contribution and a way to verify it.', 'Lists duties without saying what changed.',
      'I kept seeing the same three support queries, so I tested a one-page guide with two new starters. We revised it after watching them use it, and the next team answered those queries without escalation.'),
    process('large-bank', bank, 'Large branch network', '2 to 8 weeks in this example', [
      ['Application'], ['Online test', 'May include a recorded response'], ['Recruiter call', 'By phone or video'],
      ['Manager interview', 'One or two interviewers'], ['Checks and offer', 'References and employment history'],
    ]),
    process('small-bank', ['banking', 'small'], 'Small branch network', '', [
      ['Application'], ['Branch interview', 'A scenario about helping a customer'], ['References and offer'],
    ]),
    process('health-panel', health, 'Public health employer', 'About 45 minutes for the panel in this example', [
      ['Application'], ['Skills exercise', 'Check a short report for errors'], ['Panel interview'], ['References and offer'],
    ]),
    process('supply-meeting', supply, 'Mid-size supplier', '', [
      ['Phone screen'], ['Team interview', 'Talk through a late order'], ['References and offer'],
    ]),
    row('bank-difference', 'difference', bank, 'A branch interview may mix service scenarios with questions about accuracy and controls.'),
    row('health-difference', 'difference', health, 'A panel may ask each candidate the same questions and take notes while you answer.'),
    row('supply-difference', 'difference', supply, 'A team interview may ask how you keep purchasing, the warehouse and the customer informed.'),
    row('ask-bank', 'ask', bank, 'What does good service look like in this branch in the first six months?'),
    row('ask-health', 'ask', health, 'Which decisions will the team use my first reports to make?'),
    row('ask-next', 'ask', common, 'What are the next steps after today?'),
  ];

  function practice() {
    const day = (days, time) => {
      const date = new Date();
      date.setDate(date.getDate() + days);
      return localISO(date) + 'T' + time;
    };
    return {
      version: 1,
      apps: {
        'demo-waiting-0': { industry: 'banking', size: 'large', at: day(6, '11:00'), how: 'video', step: 'Manager interview' },
        demo3: { industry: 'health_care', size: 'public', at: day(15, '09:30'), how: 'in_person', step: 'Panel interview' },
        'demo-waiting-1': { industry: 'wholesale_trade', size: 'mid' },
        'demo-waiting-3': { industry: 'nonprofit_arts', size: 'small' },
        'demo-waiting-4': { industry: 'consulting_research', size: 'mid' },
      },
      marks: {
        intro: { mark: 'good' }, interest: { mark: 'again' }, client: { mark: 'good' },
        sell: { mark: 'again' }, cash: { mark: 'good' },
      },
      answers: {},
    };
  }
  return { rows, practice };
})();
