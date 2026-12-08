// Demo data for the back office. Customers, enquiries, quotes and workshop jobs are made up.
// Dates are set relative to the week the demo is first opened, so the workshop board always looks current.
import { CARS } from './cars.js';
import { addDays, mondayOf, todayISO } from './lib.js';

export function makeSeed() {
  const today = todayISO();
  const M = mondayOf(today);
  const d = (n) => addDays(M, n);
  const at = (n, hm) => `${d(n)}T${hm}`;

  const customers = [
    { id: 'cu1', name: 'Richard Hale', town: 'Faversham', email: 'r.hale@example.com', phone: '07700 900101', tags: ['Elan +2 owner', 'Workshop'], history: [
      { date: '2019-05-14', text: 'Bought a 1971 Lotus Elan +2 from us' }, { date: '2024-11-02', text: 'Annual service' }, { date: '2025-11-08', text: 'Annual service' } ] },
    { id: 'cu2', name: 'Margaret Doyle', town: 'Canterbury', email: 'mdoyle@example.com', phone: '07700 900102', tags: ['VW camper'], history: [
      { date: '2021-04-20', text: 'Bought a 2012 VW T2 Danbury from us' }, { date: '2025-04-10', text: 'MOT' } ] },
    { id: 'cu3', name: 'Henrik Lund', town: 'Copenhagen, Denmark', email: 'henrik.lund@example.com', phone: '+45 20 00 00 00', tags: ['Overseas'], history: [] },
    { id: 'cu4', name: 'Siobhán Murphy', town: 'Cork, Ireland', email: 's.murphy@example.com', phone: '+353 87 000 0000', tags: ['Overseas', 'VW camper'], history: [] },
    { id: 'cu5', name: 'Tom Whitaker', town: 'Sandwich', email: 'tom.w@example.com', phone: '07700 900105', tags: ['Caterham owner', 'Workshop'], history: [
      { date: '2016-06-01', text: 'Bought a Caterham Seven Roadsport from us' }, { date: '2025-12-03', text: 'MOT' } ] },
    { id: 'cu6', name: 'James Okafor', town: 'London SE10', email: 'james.okafor@example.com', phone: '07700 900106', tags: ['Esprit'], history: [] },
    { id: 'cu7', name: 'Peter Ashdown', town: 'Deal', email: 'p.ashdown@example.com', phone: '07700 900107', tags: ['Elise owner', 'Workshop'], history: [
      { date: '2022-03-12', text: 'Bought a 1999 Lotus Elise S1 from us' } ] },
    { id: 'cu8', name: 'Clare Bennett', town: 'Whitstable', email: 'clare.b@example.com', phone: '07700 900108', tags: ['Selling'], history: [] },
    { id: 'cu9', name: 'David Marsh', town: 'Folkestone', email: 'dmarsh@example.com', phone: '07700 900109', tags: ['Restoration'], history: [
      { date: '2026-10-01', text: 'Europa S2 restoration agreed (Q-1043)' } ] },
    { id: 'cu10', name: 'Anna Kowalski', town: 'Ashford', email: 'anna.k@example.com', phone: '07700 900110', tags: [], history: [] },
    { id: 'cu11', name: 'Graham Fuller', town: 'Herne Bay', email: 'g.fuller@example.com', phone: '07700 900111', tags: ['Repeat buyer', 'Workshop'], history: [
      { date: '2009-07-18', text: 'Bought a Lotus Elan Sprint from us' }, { date: '2015-09-02', text: 'Bought a Porsche 944 from us' }, { date: '2022-05-21', text: 'Bought a Caterham Super Seven from us' } ] },
    { id: 'cu12', name: 'Kenji Watanabe', town: 'Osaka, Japan', email: 'k.watanabe@example.com', phone: '+81 6 0000 0000', tags: ['Overseas'], history: [] },
  ];

  const enquiries = [
    { id: 'e1', at: at(1, '09:12'), type: 'car', status: 'new', carId: 'c3', customerId: 'cu6', name: 'James Okafor', email: 'james.okafor@example.com', phone: '07700 900106',
      message: 'Is the S4S still available? I could come down on Thursday afternoon. I have a 2008 Porsche Cayman I would like to part-exchange.',
      partex: { car: '2008 Porsche Cayman 2.7', miles: '61,000', reg: '' }, assigned: 'Paul' },
    { id: 'e2', at: at(1, '07:40'), type: 'overseas', status: 'new', carId: 'c37', customerId: 'cu3', name: 'Henrik Lund', email: 'henrik.lund@example.com', phone: '+45 20 00 00 00',
      message: 'Beautiful Sprint. What would delivery to Copenhagen cost, and could you do a video walk-round?', country: 'Denmark', assigned: 'Sam' },
    { id: 'e3', at: at(0, '16:05'), type: 'sell', status: 'new', customerId: 'cu8', name: 'Clare Bennett', email: 'clare.b@example.com', phone: '07700 900108',
      message: 'My late father’s MGB GT. It has been in the garage for six years but was running when parked. Would you be interested?', sell: { car: '1973 MGB GT', miles: '64,000', how: 'Sell it to you', condition: 'Needs recommissioning' } },
    { id: 'e4', at: at(-3, '11:30'), type: 'viewing', status: 'booked', carId: 'c8', customerId: 'cu10', name: 'Anna Kowalski', email: 'anna.k@example.com', phone: '07700 900110',
      message: 'Booked a viewing from the website.', viewing: at(3, '11:00'), assigned: 'Sam' },
    { id: 'e5', at: at(-1, '18:22'), type: 'service', status: 'replied', customerId: 'cu7', name: 'Peter Ashdown', email: 'p.ashdown@example.com', phone: '07700 900107',
      message: 'Annual service and MOT for my Elise S1, please. Any time in the next fortnight.', service: { car: '1999 Lotus Elise S1', jobs: ['Annual service', 'MOT'] }, quoteId: 'q5' },
    { id: 'e6', at: at(-2, '20:47'), type: 'wanted', status: 'new', customerId: 'cu11', name: 'Graham Fuller', email: 'g.fuller@example.com', phone: '07700 900111',
      message: 'Looking for a Lotus Elan +2 in Carnival Red, ideally with a galvanised chassis. Budget around £30k.' },
    { id: 'e7', at: at(-4, '10:15'), type: 'car', status: 'replied', carId: 'c14', customerId: 'cu4', name: 'Siobhán Murphy', email: 's.murphy@example.com', phone: '+353 87 000 0000',
      message: 'Can you deliver the Danbury Rio to Cork? We would fly over to see it first.', assigned: 'Sam' },
    { id: 'e8', at: at(-8, '08:02'), type: 'overseas', status: 'done', carId: 'c1', customerId: 'cu12', name: 'Kenji Watanabe', email: 'k.watanabe@example.com', phone: '+81 6 0000 0000',
      message: 'Please send a shipping estimate to Osaka for the Elan S1.', country: 'Japan', assigned: 'Paul' },
  ];

  const quotes = [
    { id: 'q1', no: 'Q-1041', kind: 'workshop', status: 'sent', date: d(-2), customerId: 'cu1', vehicle: '1971 Lotus Elan +2', reg: '', vat: true,
      lines: [
        { id: 'l1', desc: 'Annual service (Elan +2): oil, filters, plugs, points, set-up', type: 'labour', qty: 4, price: null },
        { id: 'l2', desc: 'Service parts kit', type: 'parts', qty: 1, price: 86.5 },
        { id: 'l3', desc: 'Front wheel bearings, both sides', type: 'parts', qty: 2, price: 38 },
        { id: 'l4', desc: 'Fit front wheel bearings', type: 'labour', qty: 1.5, price: null },
        { id: 'l5', desc: 'MOT test', type: 'sublet', qty: 1, price: 54.85 },
      ], notes: 'Collection and delivery within 20 miles included. Courtesy car available.' },
    { id: 'q2', no: 'Q-1042', kind: 'sale', status: 'draft', date: d(1), customerId: 'cu6', carId: 'c3', vat: false,
      partex: { car: '2008 Porsche Cayman 2.7 (61,000 miles)', allowance: 16500 }, delivery: { mode: 'collect', cost: 0, dest: '' },
      extras: [{ id: 'x1', desc: 'Fresh service and MOT before handover', price: 0 }], deposit: 1000, notes: 'Subject to inspection of the part-exchange.' },
    { id: 'q3', no: 'Q-1043', kind: 'workshop', status: 'accepted', date: '2026-09-28', customerId: 'cu9', vehicle: '1970 Lotus Europa S2', reg: '', vat: true,
      lines: [
        { id: 'l1', desc: 'Strip, body off, assess chassis and body', type: 'labour', qty: 16, price: null },
        { id: 'l2', desc: 'New galvanised chassis', type: 'parts', qty: 1, price: 2450 },
        { id: 'l3', desc: 'Rebuild suspension and brakes onto new chassis', type: 'labour', qty: 22, price: null },
        { id: 'l4', desc: 'Suspension bushes, brake lines, hardware', type: 'parts', qty: 1, price: 640 },
      ], notes: 'Stage 1 of 3. Body and paint quoted separately once the body is off.', jobIds: ['j5', 'j11'] },
    { id: 'q4', no: 'Q-1044', kind: 'sale', status: 'sent', date: d(1), customerId: 'cu3', carId: 'c37', vat: false,
      partex: null, delivery: { mode: 'overseas', cost: 1450, dest: 'Copenhagen, Denmark' },
      extras: [{ id: 'x1', desc: 'Export paperwork and documents', price: 0 }], deposit: 2000, notes: 'Enclosed transport door to door. Video walk-round before purchase.' },
    { id: 'q5', no: 'Q-1045', kind: 'workshop', status: 'draft', date: d(0), customerId: 'cu7', vehicle: '1999 Lotus Elise S1', reg: '', vat: true,
      lines: [
        { id: 'l1', desc: 'Annual service (Elise S1)', type: 'labour', qty: 2.5, price: null },
        { id: 'l2', desc: 'Oil, filters and coolant', type: 'parts', qty: 1, price: 72 },
        { id: 'l3', desc: 'MOT test', type: 'sublet', qty: 1, price: 54.85 },
      ], notes: '' },
  ];

  const jobs = [
    { id: 'j1', bay: 'ramp1', start: d(0), days: 1, type: 'mot', title: 'MOT', vehicle: 'Caterham Seven Roadsport', customerId: 'cu5', status: 'done', hoursQuoted: 1, hoursLogged: 1, checklist: [['MOT test', true], ['Headlamp aim', true]] },
    { id: 'j2', bay: 'ramp1', start: d(1), days: 2, type: 'service', title: 'Annual service', vehicle: '1971 Lotus Elan +2', customerId: 'cu1', status: 'progress', hoursQuoted: 5.5, hoursLogged: 3, quoteId: 'q1',
      checklist: [['Oil & filters', true], ['Plugs & points', true], ['Front wheel bearings', false], ['Road test', false], ['MOT (Thursday)', false]] },
    { id: 'j3', bay: 'ramp1', start: d(3), days: 1, type: 'mot', title: 'MOT & check-over', vehicle: '2012 VW T2 Danbury', customerId: 'cu2', status: 'booked', hoursQuoted: 1.5, hoursLogged: 0, courtesy: true, checklist: [['MOT test', false], ['Habitation check', false]] },
    { id: 'j4', bay: 'ramp1', start: d(4), days: 1, type: 'prep', title: 'Pre-sale service', carId: 'c4', status: 'booked', hoursQuoted: 3, hoursLogged: 0, parts: 140, checklist: [['Service', false], ['MOT', false], ['Photos', false]] },
    { id: 'j5', bay: 'ramp2', start: d(0), days: 5, type: 'restoration', title: 'Restoration, stage 1', vehicle: '1970 Lotus Europa S2', customerId: 'cu9', status: 'progress', hoursQuoted: 38, hoursLogged: 21, quoteId: 'q3',
      checklist: [['Body off', true], ['Old chassis stripped', true], ['Galvanised chassis delivered', true], ['Suspension rebuilt', false], ['Brakes and lines', false]] },
    { id: 'j6', bay: 'body', start: d(0), days: 3, type: 'body', title: 'Paint touch-ins & polish', carId: 'c19', status: 'progress', hoursQuoted: 9, hoursLogged: 6, parts: 85, checklist: [['Sills', true], ['Front panel', false], ['Machine polish', false]] },
    { id: 'j7', bay: 'body', start: d(3), days: 2, type: 'body', title: 'Front bumper respray', vehicle: 'Porsche 944', customerId: 'cu11', status: 'booked', hoursQuoted: 7, hoursLogged: 0, checklist: [['Prep', false], ['Paint', false], ['Refit', false]] },
    { id: 'j8', bay: 'prep', start: d(0), days: 1, type: 'prep', title: 'Valet & photos for listing', carId: 'c2', status: 'done', hoursQuoted: 4, hoursLogged: 4, checklist: [['Valet', true], ['62 photos', true], ['Listed on website', true]] },
    { id: 'j9', bay: 'prep', start: d(2), days: 2, type: 'prep', title: 'Final prep before sale', carId: 'c27', status: 'parts', hoursQuoted: 6, hoursLogged: 1, parts: 220, checklist: [['Hood fitted', false], ['Service', false], ['Photos', false]], note: 'Waiting on the new mohair hood (due Wednesday).' },
    { id: 'j10', bay: 'trim', start: d(1), days: 3, type: 'trim', title: 'Seat re-trim in leather', vehicle: '1958 Austin-Healey Frogeye Sprite', carId: null, customerId: 'cu11', status: 'progress', hoursQuoted: 14, hoursLogged: 5, checklist: [['Seats stripped', true], ['Hide cut', false], ['Fitted', false]] },
    { id: 'j11', bay: 'ramp2', start: d(7), days: 5, type: 'restoration', title: 'Restoration, stage 1 (cont.)', vehicle: '1970 Lotus Europa S2', customerId: 'cu9', status: 'booked', hoursQuoted: 0, hoursLogged: 0, quoteId: 'q3', checklist: [] },
    { id: 'j12', bay: 'ramp1', start: d(7), days: 3, type: 'prep', title: 'Recommissioning', carId: 'c11', status: 'booked', hoursQuoted: 12, hoursLogged: 0, parts: 400, checklist: [['Fuel system', false], ['Brakes', false], ['Cambelt', false], ['MOT', false]] },
  ];

  const viewings = [
    { id: 'v1', at: at(3, '11:00'), carId: 'c8', name: 'Anna Kowalski', customerId: 'cu10', kind: 'In person' },
    { id: 'v2', at: at(4, '10:00'), carId: 'c37', name: 'Henrik Lund', customerId: 'cu3', kind: 'Video walk-round' },
    { id: 'v3', at: at(2, '15:30'), carId: 'c12', name: 'Tom Whitaker', customerId: 'cu5', kind: 'In person' },
  ];

  const stories = [
    { id: 's1', date: '2026-12-01', title: 'They came home', carId: 'c37', home: true,
      text: 'Eight of the cars in our showroom today are cars we have sold before. An Elan Sprint we sold 41 years ago to a good friend. A Gold Leaf Sprint we have looked after for its owner for 14 years. A Lotus Seven we last sold in 1991. When a car comes back to us, it comes with its whole story, and we know it inside out.' },
    { id: 's2', date: '2026-01-15', title: 'Restored here: the 1965 Split Screen', carId: 'c34', home: true,
      text: 'A genuine German-built, factory right-hand-drive bus with a pop-top roof, restored to the highest standard and specification in our own workshops in Wingham.' },
    { id: 's3', date: '2025-09-01', title: 'Our Elise S1 in Classic Cars magazine', carId: 'c18', home: true,
      text: 'Our 1998 Elise S1 in Norfolk Mustard, with its lightweight MMC alloy brake discs, was the subject of a double-page feature in Classic Cars magazine in September 2025.' },
    { id: 's4', date: '', title: 'Adrian Newey’s Split Screen camper', home: true, image: '',
      text: 'Adrian Newey bought a 1966 Volkswagen Split Screen Camper Van from us: a delightfully restored example with a bespoke camping interior.' },
    { id: 's5', date: '2012-01-21', title: 'An Esprit S1 for Chris Evans', home: false, image: '',
      text: 'Handing over the Lotus Esprit S1 we sold to Chris Evans and his son Noah on Saturday 21 January 2012.' },
    { id: 's6', date: '2018-10-01', title: 'Bespoke camper interiors', home: false, image: 'https://www.uksportscars.com/wp-content/uploads/2018/10/uksc-bespoke-interiors.jpg',
      text: 'One of our bespoke VW camper interiors: a three-quarter width rock and roll bed and long side cabinet in white laminate with oak veneered tops, Edelweiss lino flooring and a bespoke table.' },
  ];

  const settings = {
    hours: ['Monday to Friday, 8.30am to 5.30pm', 'Saturday and Sunday, closed', 'Viewing by appointment'],
    notice: { show: true, text: 'Viewing by appointment over Christmas. Call 01227 728190 to arrange a time.' },
    heroCar: 'c3',
    showAdvertLinks: true,
    labourRate: 75,
    vatRate: 20,
    deposit: 1000,
    wanted: ['Lotus Elan and Elan +2', 'Lotus Esprit, all years', 'Lotus Elise S1', 'Caterham Seven', 'VW Split Screen and Bay Window campers', 'Lotus Cortina Mk1'],
    nextQuote: 1046,
  };

  return {
    version: 2,
    created: today,
    cars: CARS.map((c) => ({ ...c, log: [] })),
    customers,
    enquiries,
    quotes,
    jobs,
    viewings,
    stories,
    settings,
  };
}
