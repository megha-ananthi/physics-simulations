/*
 * content.js — all the words of the lesson: explanations, teacher questions,
 * prediction activities, experiments and the question bank.
 *
 * A teacher can edit the text here without touching the simulation code.
 * Source: NCERT "Curiosity", Science textbook for Grade 8, Chapter 10
 * "Light: Mirrors and Lenses". Parts marked "enrich" go beyond that chapter
 * and follow NCERT Class 10 Science, Chapter 9 "Light – Reflection and Refraction".
 */
(function (root) {
  'use strict';

  var G8 = 'NCERT Curiosity, Grade 8, Chapter 10';
  var G10 = 'NCERT Science, Class 10, Chapter 9';

  /* ------------------------------------------------------------------ the 40-minute guided lesson */
  var plan = [
    { sec: 'home', min: 2, title: 'Goals and a puzzle', what: 'Read the goals. Ask the “strange mirrors” question.' },
    { sec: 'light', min: 4, title: 'Light travels in straight lines', what: 'Line up the three cards. Recall how we see things.' },
    { sec: 'rays', min: 4, title: 'Incident ray, normal, reflected ray', what: 'Build the diagram step by step.' },
    { sec: 'laws', min: 5, title: 'The laws of reflection', what: 'Predict, then record three readings. Bend the paper.' },
    { sec: 'planeimage', min: 5, title: 'Image in a plane mirror', what: 'Move the candle. Compare the two distances.' },
    { sec: 'beams', min: 4, title: 'Converging and diverging', what: 'Parallel beams on plane, concave and convex mirrors.' },
    { sec: 'curved', min: 5, title: 'Images in curved mirrors', what: 'Move the object near and far. Concave, then convex.' },
    { sec: 'lensimage', min: 5, title: 'Images through lenses', what: 'Convex lens near and far. Then the concave lens.' },
    { sec: 'apps', min: 2, title: 'Where do we use them?', what: 'Which mirror or lens, and why?' },
    { sec: 'quiz', min: 4, title: 'Exit quiz', what: 'Five quick questions with instant feedback.' }
  ];

  /* ------------------------------------------------------------------ sections */
  var sections = [];

  sections.push({
    id: 'home', num: '', title: 'Start here: lesson plan', short: 'Start here', color: 'navy',
    objectives: [],
    teacher: {
      time: '2 min',
      before: [{ q: 'Have you ever seen your face look bigger, smaller or upside down in a shiny object?', a: 'A steel spoon, a steel bowl, a car door, a shop mirror.' }],
      during: [{ q: 'Car side mirrors say “Objects in mirror are closer than they appear.” Why would anyone write that?', a: 'Take guesses. Do not correct yet. The answer comes in “Applications”: a convex mirror makes images smaller, so vehicles look farther away than they are.' }],
      after: [{ q: 'Which goal sounds most interesting to you?', a: 'Take two or three answers. Come back to the goals at the end of the lesson.' }],
      tip: 'Press “Start the 40-minute lesson”. A bar at the top then leads you through ten stops with a timer. Every other page is there for extra periods and for students to explore.'
    },
    blocks: [
      { t: 'hero' },
      { t: 'h', text: 'By the end of this chapter, you can…' },
      { t: 'key', items: ['Explain how we see things.', 'State the two laws of reflection.', 'Describe the image formed by a plane mirror.', 'Tell a concave mirror from a convex mirror.', 'Say how the image in a curved mirror changes with distance.', 'Tell a convex lens from a concave lens.', 'Tell a real image from a virtual image.', 'Explain where each mirror or lens is used, and why.'] },
      { t: 'h', text: 'A puzzle to begin' },
      { t: 'p', html: 'Meena visited a science centre. In one mirror her face looked very <b>large</b>. Her brother, standing a little farther away, looked <b>upside down</b>. In another mirror she saw a <b>tiny</b> Meena. A guide smiled: “These are not plane mirrors. They are curved mirrors.” How can a mirror do that? Let us find out.' },
      { t: 'plan' },
      { t: 'h', text: 'How to use this website' },
      { t: 'cards', items: [
        { title: 'Predict first', text: 'Each topic begins with a question. Guess first, then test your guess in the simulation.' },
        { title: 'Drag and explore', text: 'Drag anything with a round handle. Sliders do the same job. “Reset experiment” puts everything back.' },
        { title: 'Step-by-step', text: 'Most simulations can build the diagram one step at a time with a short explanation.' },
        { title: 'Two modes', text: 'Teacher mode shows a teacher guide with questions to ask. Student mode shows tasks to explore.' }
      ] },
      { t: 'h', text: 'Colour code in every diagram' },
      { t: 'legend' },
      { t: 'note', html: '<b>Textbook link.</b> The content follows ' + G8 + ' (“Light: Mirrors and Lenses”). Topics marked <span class="badge badge-enrich">Enrichment</span> go beyond the Grade 8 textbook. They follow ' + G10 + ' and are a bridge to Grade 10.' },
      { t: 'note', html: '<b>Are the diagrams correct?</b> Every ray is calculated from the laws of reflection and refraction, not drawn by hand. <a href="tests/tests.html">Open the physics checks</a> to see the calculations tested against the textbook rules.' }
    ]
  });

  sections.push({
    id: 'light', num: 1, title: 'Introduction to light', color: 'amber',
    objectives: ['Light is a form of energy that lets us see.', 'Light travels in straight lines. A ray shows its path.', 'We see an object when light from it enters our eyes.'],
    teacher: {
      time: '4 min',
      before: [{ q: 'Close your eyes for five seconds. Now open them. What changed?', a: 'We can see again. Light entering our eyes is what makes seeing possible.' },
        { q: 'Why can we not see anything in a completely dark room, even with our eyes wide open?', a: 'No light falls on the objects, so no light comes from them to our eyes.' }],
      during: [{ q: 'If I move only the middle card, can the eye still see the flame? Why?', a: 'No. Light travels in a straight line. It cannot bend to find the hole.' },
        { q: 'Is the Moon luminous? It looks so bright!', a: 'No. It has no light of its own. It reflects sunlight.' }],
      after: [{ q: 'Why do we get shadows?', a: 'Light travels in straight lines and cannot bend around an opaque object.' },
        { q: 'Does light go from the eye to the object, or from the object to the eye?', a: 'From the source to the object, then from the object into the eye. The eye only receives light.' }],
      tip: 'A common wrong idea is that something goes out from our eyes. Use the three-card simulation to fix it: the ray always starts at the candle.'
    },
    blocks: [
      { t: 'cards', items: [
        { title: 'Light is energy', text: 'Light is a form of energy. It comes from sources like the Sun, a bulb or a candle.' },
        { title: 'It travels straight', text: 'Light travels along a straight line. We draw its path as a straight line with an arrow, called a ray.' },
        { title: 'It is very fast', text: 'Light travels about 3 lakh kilometres in one second.' },
        { title: 'How we see', text: 'A source sends out light. The light bounces off an object and enters our eyes. Then we see the object.' }
      ] },
      { t: 'predict', id: 'p-straight', q: 'A candle, three cards with holes, and an eye. The middle card is pushed a little higher than the others. Can the eye still see the flame?',
        options: ['Yes, light will bend through the hole', 'No, the light is blocked', 'Only half of the flame'], answer: 1,
        explain: 'Light travels only in straight lines. If the holes are not in one straight line, the light is stopped by a card. Test it below.' },
      { t: 'sim', id: 's-straight', kind: 'straight' },
      { t: 'h', text: 'Luminous or non-luminous?' },
      { t: 'p', html: '<b>Luminous</b> objects give out their own light. <b>Non-luminous</b> objects do not. We see them only when light from a source bounces off them into our eyes.' },
      { t: 'widget', id: 'w-lum', kind: 'sorter', cfg: {
        title: 'Sort it: luminous or not?', hint: 'Tap the correct word for each object. You get feedback at once.',
        buckets: [['L', 'Luminous'], ['N', 'Non-luminous']],
        items: [
          { name: 'Burning candle', icon: '🕯️', ans: 'L', why: 'The flame makes its own light.', hint: 'does the flame make light?' },
          { name: 'Moon', icon: '🌙', ans: 'N', why: 'The Moon only reflects sunlight.', hint: 'where does moonlight really come from?' },
          { name: 'Tube light (switched on)', icon: '💡', ans: 'L', why: 'A glowing tube light gives out its own light.', hint: 'it is switched on.' },
          { name: 'Mirror', icon: '🪞', ans: 'N', why: 'A mirror shines only because it reflects light very well. In a dark room you cannot see it.', hint: 'can you see a mirror in a dark room?' },
          { name: 'Firefly', icon: '✨', ans: 'L', why: 'A firefly makes light inside its body.', hint: 'it glows in the dark by itself.' },
          { name: 'Planet Venus', icon: '🪐', ans: 'N', why: 'Venus looks like a bright star, but it is a planet. It reflects sunlight.', hint: 'it is a planet, not a star.' },
          { name: 'A star', icon: '⭐', ans: 'L', why: 'Stars, like our Sun, make their own light.', hint: 'our Sun is a star.' },
          { name: 'Book', icon: '📘', ans: 'N', why: 'We see a book only when light falls on it.', hint: 'can you read it in the dark?' }
        ] } },
      { t: 'reveal', title: 'Quick check', items: [
        { q: 'In a completely dark room, can you see a red apple?', a: 'No. No light reaches the apple, so none bounces into our eyes.' },
        { q: 'Can the same object be luminous at one time and non-luminous at another?', a: 'Yes. A bulb is luminous when it glows and non-luminous when it is switched off.' }
      ] }
    ]
  });

  sections.push({
    id: 'reflection', num: 2, title: 'Reflection of light', color: 'amber',
    objectives: ['Reflection is the bouncing back of light from a surface.', 'A smooth, shiny surface gives a clear image. A rough surface does not.'],
    teacher: {
      time: '3 min (extra period)',
      before: [{ q: 'Shine a torch on a mirror. A bright patch appears on the wall. Where did it come from?', a: 'The light bounced off the mirror. This is reflection.' }],
      during: [{ q: 'I make the surface rough. Does each small ray still obey the law of reflection?', a: 'Yes. Each ray obeys it at the tiny spot where it lands. The spots face different ways, so the rays scatter.' }],
      after: [{ q: 'Why can we see our face in a steel plate but not in a wooden plank?', a: 'Steel is smooth and shiny, so the reflected rays stay together. Wood is rough and scatters them.' },
        { q: 'A wall gives no image. Then how do we see the wall?', a: 'It still reflects light, in all directions. Some of that light reaches our eyes.' }],
      tip: 'Analogy: light bouncing off a mirror is like a ball bouncing off a smooth wall. On a bumpy wall the balls fly off in all directions.'
    },
    blocks: [
      { t: 'p', html: 'When light falls on a surface and bounces back, we call it <b>reflection</b>. Trees seen in a calm lake and your face in a steel plate are reflections.' },
      { t: 'p', html: 'A <b>mirror</b> is a very smooth, shiny surface. It reflects almost all the light that falls on it, so it forms a clear image.' },
      { t: 'predict', id: 'p-surface', q: 'Parallel rays of light fall on a sheet of paper. What happens to the reflected rays?',
        options: ['They stay parallel, like on a mirror', 'They scatter in many directions', 'Paper does not reflect light at all'], answer: 1,
        explain: 'Paper is rough. Each ray is reflected in a different direction, so no image forms. But paper does reflect light: that is how we see it.' },
      { t: 'sim', id: 's-surface', kind: 'surface' },
      { t: 'table', caption: 'Smooth and rough surfaces', head: ['', 'Smooth and shiny', 'Rough'], rows: [
        ['Examples', 'Mirror, still water, polished steel', 'Paper, wall, cloth'],
        ['Reflected rays', 'Stay together, in one direction', 'Scatter in all directions'],
        ['Image', 'Clear image', 'No image']
      ] }
    ]
  });

  sections.push({
    id: 'rays', num: 3, title: 'Incident ray, reflected ray and normal', color: 'amber',
    objectives: ['Name the incident ray, the reflected ray and the normal.', 'Measure the angle of incidence and the angle of reflection from the normal.'],
    teacher: {
      time: '4 min',
      before: [{ q: 'To study reflection like scientists we need a few special words. Which line do you think we measure angles from: the mirror or something else?', a: 'From the normal, a line at 90° to the mirror. Students will see it in step 3.' }],
      during: [{ q: 'Press “Step-by-step”. Before each step ask: what do you think comes next?', a: 'Mirror → incident ray → normal → reflected ray → the two angles.' },
        { q: 'The incident ray makes 30° with the mirror. What is the angle of incidence?', a: '90° − 30° = 60°. Use the readout “Angle between ray and mirror” to show it.' }],
      after: [{ q: 'What is the point where the incident ray strikes the mirror called?', a: 'The point of incidence, O.' },
        { q: 'Tilt the mirror. Does the normal stay vertical?', a: 'No. The normal is always at 90° to the mirror, so it tilts with it.' }],
      tip: 'Common mistake: measuring angles from the mirror surface. Say it aloud with the class: “Always measure from the normal.”'
    },
    blocks: [
      { t: 'table', caption: 'Words we use for reflection (textbook Fig. 10.9)', head: ['Word', 'Meaning'], rows: [
        ['Incident ray', 'The ray of light that falls on the mirror.'],
        ['Point of incidence (O)', 'The point where the incident ray strikes the mirror.'],
        ['Normal', 'A line drawn at 90° to the mirror at the point of incidence.'],
        ['Reflected ray', 'The ray of light that comes back from the mirror.'],
        ['Angle of incidence (∠i)', 'The angle between the incident ray and the normal.'],
        ['Angle of reflection (∠r)', 'The angle between the reflected ray and the normal.']
      ] },
      { t: 'sim', id: 's-rays', kind: 'reflection', opts: { state: { step: 1 }, title: 'Build the diagram: incident ray, normal, reflected ray' } },
      { t: 'predict', id: 'p-normal', q: 'A ray makes an angle of 30° with the mirror surface. What is its angle of incidence?',
        options: ['30°', '60°', '90°', '120°'], answer: 1,
        explain: 'The angle of incidence is measured from the normal, and the normal is at 90° to the mirror. So ∠i = 90° − 30° = 60°. Set the slider to 60° and read “Angle between ray and mirror”.' }
    ]
  });

  sections.push({
    id: 'laws', num: 4, title: 'Laws of reflection', color: 'amber',
    objectives: ['First law: the angle of incidence is equal to the angle of reflection.', 'Second law: the incident ray, the normal and the reflected ray all lie in the same plane.', 'Both laws hold for all mirrors: plane, concave and convex.'],
    teacher: {
      time: '5 min',
      before: [{ q: 'A thin beam hits a mirror at 30° to the normal. At what angle will it bounce off: 15°, 30° or 60°?', a: 'Let students vote with fingers. Do not tell the answer; let the table show it.' }],
      during: [{ q: 'Record readings at 20°, 35° and 50°. What do you notice in every row?', a: '∠i and ∠r are equal each time.' },
        { q: 'Now send the beam along the normal (0°). Where does it go?', a: '∠i = 0° and ∠r = 0°. It goes straight back along the same path.' },
        { q: 'Bend the paper. Why does the reflected beam disappear from it?', a: 'The reflected beam stays in the same plane as the incident beam and the normal. The bent part of the paper is now a different plane.' }],
      after: [{ q: 'Do the laws of reflection work for a spoon?', a: 'Yes. They are true for every ray at every kind of mirror.' },
        { q: 'In a real experiment the two angles may differ by a degree. Why?', a: 'Small errors in drawing and measuring. Done carefully, they are equal.' }],
      tip: 'This page follows textbook Activities 10.4 and 10.5. If you have a torch, a comb and a mirror strip, do the real activity first and use the simulation to check the readings.'
    },
    blocks: [
      { t: 'predict', id: 'p-law1', q: 'A thin beam of light hits a plane mirror at 30° to the normal. At what angle to the normal will it bounce off?',
        options: ['15°', '30°', '60°'], answer: 1,
        explain: 'It leaves at 30°. Check it in the simulation: choose 30° and read ∠r. Then record three more readings.' },
      { t: 'sim', id: 's-laws', kind: 'reflection', opts: { record: true, title: 'Activity 10.4: is ∠i equal to ∠r?' } },
      { t: 'law', n: 'First law of reflection', html: 'The angle of incidence is equal to the angle of reflection. &nbsp; <b>∠i = ∠r</b>' },
      { t: 'predict', id: 'p-law2', q: 'The reflected beam falls on a part of the paper that sticks out beyond the table. We bend that part down. Will we still see the beam on it?',
        options: ['Yes, the beam bends with the paper', 'No, the beam disappears from the paper'], answer: 1,
        explain: 'The beam disappears from the bent paper. Light keeps going straight in its own plane.' },
      { t: 'sim', id: 's-law2', kind: 'secondlaw', opts: { title: 'Activity 10.5: bend the paper' } },
      { t: 'law', n: 'Second law of reflection', html: 'The incident ray, the normal to the mirror at the point of incidence, and the reflected ray all lie in the same plane.' },
      { t: 'reveal', title: 'Quick check', items: [
        { q: 'The angle of incidence is 40°. What angle does the reflected ray make with the mirror?', a: '50°. The reflected ray makes 40° with the normal, so 90° − 40° = 50° with the mirror.' },
        { q: 'Light falls on a mirror along the normal. What are ∠i and ∠r?', a: 'Both are 0°. The light goes straight back.' }
      ] }
    ]
  });

  sections.push({
    id: 'plane', num: 5, title: 'Plane mirrors', color: 'teal',
    objectives: ['A plane mirror is a flat mirror.', 'Its image is erect, the same size and laterally inverted.', 'Explain why AMBULANCE is written in mirror writing.'],
    teacher: {
      time: '4 min (extra period)',
      before: [{ q: 'Raise your right hand in front of a mirror. Which hand does your image raise?', a: 'Its left hand. Left and right are swapped.' }],
      during: [{ q: 'How should we write AMBULANCE so that it reads correctly in a mirror?', a: 'Let a student try on the board, then press “Write it in mirror writing”.' },
        { q: 'Which capital letters will look exactly the same in a mirror?', a: 'A H I M O T U V W X Y. Each has a vertical line of symmetry.' }],
      after: [{ q: 'Is a mirror image turned upside down?', a: 'No. Only left and right are swapped. Up and down do not change.' },
        { q: 'Is a steel spoon a plane mirror?', a: 'No. It is curved, so it is a spherical mirror.' }],
      tip: 'Extension: students write their own name in mirror writing and check it with a real mirror.'
    },
    blocks: [
      { t: 'p', html: 'A <b>plane mirror</b> has a flat, smooth, shiny surface. In a diagram we draw it as a straight line. Short slanting lines show the back of the mirror. Light falls on the other, shiny side.' },
      { t: 'cards', items: [
        { title: 'Erect', text: 'The image is the right way up.' },
        { title: 'Same size', text: 'The image is as big as the object.' },
        { title: 'Same distance', text: 'The image is as far behind the mirror as the object is in front.' },
        { title: 'Laterally inverted', text: 'Left and right are swapped.' }
      ] },
      { t: 'widget', id: 'w-lateral', kind: 'lateral' },
      { t: 'widget', id: 'w-letters', kind: 'letters' },
      { t: 'note', html: '<b>Textbook link.</b> Lateral inversion is seen in all three kinds of mirrors: plane, concave and convex (section 10.2).' }
    ]
  });

  sections.push({
    id: 'planeimage', num: 6, title: 'Image formation by plane mirrors', color: 'teal',
    objectives: ['Use the laws of reflection to find the image in a plane mirror.', 'The image is as far behind the mirror as the object is in front.', 'The image is virtual: it cannot be caught on a screen.'],
    teacher: {
      time: '5 min',
      before: [{ q: 'You stand 2 m in front of a mirror. How far behind the mirror does your image seem to be?', a: 'Take guesses. Many say “on the mirror”. The simulation shows 2 m behind.' }],
      during: [{ q: 'Move the candle to 100 cm, then to 150 cm. What happens to the image distance each time?', a: 'It is always equal to the object distance.' },
        { q: 'Do the dashed lines show real light?', a: 'No. No light goes behind the mirror. Our eye and brain trace the reflected rays straight back.' }],
      after: [{ q: 'You stand 2 m from a plane mirror. How far is your image from you?', a: '4 m: 2 m to the mirror and 2 m behind it.' },
        { q: 'You walk 1 m closer to the mirror. How much closer does your image come to you?', a: '2 m. You move 1 m and the image moves 1 m.' },
        { q: 'Can you catch this image on a sheet of paper held behind the mirror?', a: 'No. The image is virtual.' }],
      tip: 'Use “Step-by-step” for the board diagram: ray 1, ray 2, trace back, image. Students copy it with a ruler.'
    },
    blocks: [
      { t: 'predict', id: 'p-plane', q: 'A candle stands 20 cm in front of a plane mirror. Where is its image?',
        options: ['On the surface of the mirror', '10 cm behind the mirror', '20 cm behind the mirror', '40 cm behind the mirror'], answer: 2,
        explain: 'The image is as far behind the mirror as the object is in front: 20 cm. Move the candle and watch both distances.' },
      { t: 'sim', id: 's-plane', kind: 'plane' },
      { t: 'key', items: ['Each ray from the flame is reflected with ∠i = ∠r.', 'The reflected rays spread out as they enter the eye.', 'Traced back in straight lines, they seem to meet behind the mirror. That point is the image.', 'Object distance = image distance. The image is erect, the same size and virtual.'] },
      { t: 'reveal', title: 'Quick check', items: [
        { q: 'Riya stands 3 m in front of a plane mirror, then walks 1 m towards it. How far is she now from her image?', a: '4 m. She is 2 m from the mirror and her image is 2 m behind it.' },
        { q: 'Why is the image called virtual?', a: 'The rays only seem to come from behind the mirror. They do not really meet there, so the image cannot be caught on a screen.' }
      ] }
    ]
  });

  sections.push({
    id: 'spherical', num: 7, title: 'Spherical mirrors', color: 'blue',
    objectives: ['A spherical mirror has a reflecting surface that is part of a sphere.', 'Concave: the reflecting surface curves inwards. Convex: it curves outwards.', 'A shiny spoon is both: concave inside, convex outside.'],
    teacher: {
      time: '4 min (extra period)',
      before: [{ q: 'Look into a shiny steel spoon. What will your face look like on the inner side? On the outer side?', a: 'Students write their guess first. Inner side: upside down. Outer side: upright and smaller.' }],
      during: [{ q: 'Which side of the spoon is like Meena’s mirror that showed her brother upside down?', a: 'The inner, concave side.' },
        { q: 'Bring the “toy” very close to the inner side. What changes?', a: 'The image becomes upright and bigger.' }],
      after: [{ q: 'A shiny steel ball: is it a concave or a convex mirror?', a: 'Convex. Its outer surface bulges out.' },
        { q: 'In the mirror symbol, which side is shiny: the side with slanting lines or the side without?', a: 'The side without lines. The lines mark the back.' }],
      tip: 'Textbook Activity 10.1 needs one large, shiny spoon per pair. Memory trick: “concave caves in”.'
    },
    blocks: [
      { t: 'p', html: 'A shiny spoon acts like a mirror. But it is not flat. On its <b>inner side</b> your face looks upside down. On its <b>outer side</b> your face looks upright but smaller. Curved mirrors like this are called <b>spherical mirrors</b>.' },
      { t: 'sim', id: 's-slice', kind: 'slice' },
      { t: 'note', html: '<b>A step further (textbook).</b> Real spherical mirrors are not cut from glass balls. A flat piece of glass is ground and polished into a curve and then given a thin shiny coating.' },
      { t: 'predict', id: 'p-spoon', q: 'You hold a spoon at arm’s length and look at the inner (hollow) side. How does your face look?',
        options: ['Upright and bigger', 'Upright and smaller', 'Upside down', 'Exactly as in a plane mirror'], answer: 2,
        explain: 'At arm’s length your face is far from the small curved mirror, so the image is upside down. Try it below: choose the inner side and move the toy away.' },
      { t: 'sim', id: 's-spoon', kind: 'curved', opts: { simple: true, title: 'Activity 10.1: the spoon puzzle', hint: 'The inner side of a spoon is a concave mirror. The outer side is a convex mirror. Move the toy close, then far.',
        hide: ['formula', 'f'], state: { d: 60, f: 12 } } },
      { t: 'table', caption: 'Telling mirrors apart (Activities 10.2 and 10.3)', head: ['Test', 'Plane', 'Concave', 'Convex'], rows: [
        ['Look from the side', 'Flat', 'A dip in the middle', 'A bulge in the middle'],
        ['Your face, close up', 'Same size, upright', 'Bigger, upright', 'Smaller, upright'],
        ['An object far away', 'Upright', 'Upside down', 'Upright, small']
      ] }
    ]
  });

  sections.push({
    id: 'curved', num: 8, title: 'Concave and convex mirrors', color: 'blue',
    objectives: ['Concave mirror: the image can be enlarged, diminished or the same size, erect or inverted. It depends on the distance of the object.', 'Convex mirror: the image is always erect and diminished.', 'Enrichment: use P, F and C and two rays to find the image.'],
    teacher: {
      time: '5 min',
      before: [{ q: 'A toy starts close to a concave mirror and moves slowly away. What happens to the size of its image? Does it stay upright?', a: 'Collect predictions. Close: upright and big. Farther: it turns upside down, first big, then smaller and smaller.' }],
      during: [{ q: 'Find the place where the image flips from upright to upside down. What is special about it?', a: 'It is the focus F. Closer than F the image is virtual and erect. Beyond F it is real and inverted.' },
        { q: 'Switch to the convex mirror. Can you make the image bigger than the object? Upside down?', a: 'No. It is always erect and diminished.' },
        { q: 'Where must the object be for a same-size image in a concave mirror?', a: 'At C (twice the focal length). The image is also at C, real and inverted.' }],
      after: [{ q: 'A dentist holds a concave mirror very close to a tooth. Why?', a: 'The tooth is closer than F, so the image is erect and enlarged.' },
        { q: 'Which mirror would you use to see a large area behind your scooter?', a: 'A convex mirror. It gives an erect, smaller image of a wide area.' }],
      tip: 'The Grade 8 textbook describes these images in words (Activity 10.3). P, F, C and the ray diagrams are enrichment from Class 10. For a pure Grade 8 lesson, untick “Show rays” and “Show P, F and C”.'
    },
    blocks: [
      { t: 'predict', id: 'p-curved', q: 'A toy is kept very close to a concave mirror. How does its image look?',
        options: ['Erect and enlarged', 'Erect and diminished', 'Inverted and enlarged', 'Inverted and diminished'], answer: 0,
        explain: 'Very close to a concave mirror, the image is erect and enlarged. Move the object away and watch it flip.' },
      { t: 'sim', id: 's-curved', kind: 'curved' },
      { t: 'table', caption: 'What the textbook says (section 10.2)', head: ['', 'Plane mirror', 'Concave mirror', 'Convex mirror'], rows: [
        ['Object close to the mirror', 'Erect, same size', 'Erect, enlarged', 'Erect, diminished'],
        ['Object moved away', 'Erect, same size', 'Becomes inverted; enlarged at first, then smaller', 'Stays erect; becomes slightly smaller'],
        ['Lateral inversion', 'Yes', 'Yes', 'Yes']
      ] },
      { t: 'enrich', title: 'Terms for spherical mirrors', html: '<ul><li><b>Pole (P)</b>: the centre of the reflecting surface. It lies on the mirror.</li><li><b>Centre of curvature (C)</b>: the centre of the sphere of which the mirror is a part.</li><li><b>Radius of curvature (R)</b>: the distance PC.</li><li><b>Principal axis</b>: the straight line through P and C.</li><li><b>Principal focus (F)</b>: rays parallel to the principal axis meet at F after reflection from a concave mirror. For a convex mirror they seem to come from F.</li><li><b>Focal length (f)</b>: the distance PF. For a small mirror, <b>R = 2f</b>.</li></ul>' },
      { t: 'enrich', title: 'Concave mirror: where is the image?', table: { head: ['Position of the object', 'Position of the image', 'Size', 'Nature'], rows: [
        ['Very far away (at infinity)', 'At F', 'Point-sized', 'Real, inverted'],
        ['Beyond C', 'Between F and C', 'Diminished', 'Real, inverted'],
        ['At C', 'At C', 'Same size', 'Real, inverted'],
        ['Between C and F', 'Beyond C', 'Enlarged', 'Real, inverted'],
        ['At F', 'At infinity', 'Reflected rays are parallel', 'No image nearby'],
        ['Between P and F', 'Behind the mirror', 'Enlarged', 'Virtual, erect']
      ] }, html: '<p>A convex mirror: the image is always behind the mirror, between P and F, diminished, virtual and erect.</p>' }
    ]
  });

  sections.push({
    id: 'beams', num: 9, title: 'Converging and diverging light rays', color: 'blue',
    objectives: ['A concave mirror converges a parallel beam of light.', 'A convex mirror diverges a parallel beam of light.', 'A concave mirror can concentrate sunlight at one spot.'],
    teacher: {
      time: '4 min',
      before: [{ q: 'Parallel beams fall on a plane, a concave and a convex mirror. After reflection, will they stay parallel, come together or spread out?', a: 'Vote for each mirror. Plane: parallel. Concave: come together. Convex: spread out.' }],
      during: [{ q: 'Does each beam still obey ∠i = ∠r on the curved mirror?', a: 'Yes. Read the line “Check one beam”. It is the curved surface that sends the beams in different directions.' },
        { q: 'Put the paper in the light. Where is the bright patch smallest?', a: 'At one distance only: where the beams meet. In sunlight that spot gets very hot.' }],
      after: [{ q: 'Which mirror is a converging mirror? Which is a diverging mirror?', a: 'Concave converges. Convex diverges.' },
        { q: 'Can a convex mirror burn paper with sunlight?', a: 'No. Its reflected rays spread out and never really meet.' }],
      tip: 'Safety for the real Activity 10.7: never look at the Sun or at sunlight reflected by a mirror. The burning demonstration is done only by the teacher, outdoors, with water or sand ready.'
    },
    blocks: [
      { t: 'predict', id: 'p-beams', q: 'Many parallel beams of light fall on a concave mirror. What do the reflected beams do?',
        options: ['Stay parallel', 'Come closer together and meet', 'Spread out'], answer: 1,
        explain: 'A concave mirror converges light. Try all three mirrors below.' },
      { t: 'sim', id: 's-beams', kind: 'beams', opts: { family: 'mirror', title: 'Activity 10.6: parallel beams on three mirrors', hint: 'Choose a mirror. Each beam is traced with the law of reflection at the exact point where it lands.' } },
      { t: 'key', items: ['Plane mirror: the reflected beams stay parallel.', 'Concave mirror: the reflected beams converge (come closer).', 'Convex mirror: the reflected beams diverge (spread out).', 'Every single ray still obeys both laws of reflection.'] },
      { t: 'h', text: 'A concave mirror can concentrate sunlight' },
      { t: 'p', html: 'Rays from the Sun are parallel. A concave mirror brings them to one sharp, bright spot. The spot becomes hot enough to burn paper (Activity 10.7). Devices that concentrate sunlight with mirrors or lenses are called <b>solar concentrators</b>.' },
      { t: 'sim', id: 's-sun', kind: 'beams', opts: { family: 'mirror', paper: true, title: 'Activity 10.7: find the bright spot', hint: 'Drag the paper towards the mirror and away from it. Find the place where the patch of light is smallest.', hide: ['source', 'bx'] } },
      { t: 'safety', html: '<b>Safety.</b> Never look at the Sun, or at sunlight reflected by a mirror. Do the real activity only with your teacher.' },
      { t: 'enrich', title: 'The focus', html: '<p>The point where rays parallel to the principal axis meet after reflection is the <b>principal focus F</b> of the concave mirror. Its distance from the mirror is the focal length. For a convex mirror the rays only seem to come from F, behind the mirror. In the simulation F is marked in pink. Rays far from the axis meet a little closer to a real spherical mirror; that is why mirrors in ray diagrams are kept small.</p>' }
    ]
  });

  sections.push({
    id: 'lenses', num: 10, title: 'Convex and concave lenses', color: 'violet',
    objectives: ['A lens is a piece of transparent material with curved surfaces.', 'Convex lens: thicker in the middle. Concave lens: thicker at the edges.', 'A convex lens converges light. A concave lens diverges light.'],
    teacher: {
      time: '4 min (extra period)',
      before: [{ q: 'Put a drop of water on an oiled plastic strip and hold it over printed text. Will the letters look bigger, smaller or the same?', a: 'Bigger. The curved drop acts like a tiny lens (Activity 10.8).' },
        { q: 'How is a lens different from a mirror?', a: 'Light passes through a lens. We see things through a lens, but in a mirror.' }],
      during: [{ q: 'Parallel beams pass through a glass plate, a convex lens and a concave lens. What happens each time?', a: 'Plate: straight through. Convex: converge. Concave: diverge.' },
        { q: 'Look at the convex lens. Towards which part does each beam bend: the thick part or the thin part?', a: 'Towards the thicker part. That is an easy rule for both lenses.' }],
      after: [{ q: 'A lens is thin at the centre and thick at the edges. Name it.', a: 'A concave lens.' },
        { q: 'Which lens can burn paper in sunlight? Why not the other?', a: 'A convex lens: it converges sunlight to a spot. A concave lens spreads the light.' }],
      tip: 'The Grade 8 textbook says lenses converge or diverge light. The word “refraction” and Snell’s law are enrichment from Class 10.'
    },
    blocks: [
      { t: 'p', html: 'Through a flat window pane, things look the same size. Through a transparent material with a <b>curved</b> surface, they look different. A drop of water makes the letters under it look bigger. A <b>lens</b> is a piece of transparent material, usually glass or plastic, with curved surfaces.' },
      { t: 'cards', items: [
        { title: 'Convex lens', text: 'Thicker in the middle than at the edges. It is also called a converging lens. A magnifying glass is a convex lens.' },
        { title: 'Concave lens', text: 'Thicker at the edges than in the middle. It is also called a diverging lens.' },
        { title: 'Lens or mirror?', text: 'A mirror sends light back. A lens lets light pass through. We see things through a lens.' }
      ] },
      { t: 'predict', id: 'p-lensbeam', q: 'Parallel beams of light pass through a concave lens. What happens to them?',
        options: ['They pass straight through', 'They come together and meet', 'They spread out'], answer: 2,
        explain: 'A concave lens diverges light. Check all three glass pieces below.' },
      { t: 'sim', id: 's-lensbeams', kind: 'beams', opts: { family: 'lens', title: 'Activity 10.10: parallel beams through glass', hint: 'Each beam is traced through the real shape of the lens: it bends when it enters the glass and again when it leaves.' } },
      { t: 'h', text: 'A convex lens can concentrate sunlight' },
      { t: 'sim', id: 's-lenssun', kind: 'beams', opts: { family: 'lens', paper: true, title: 'Activity 10.11: can a lens burn paper?', hint: 'Drag the paper. Find the smallest, brightest spot. Then try the concave lens.', hide: ['source', 'bx'] } },
      { t: 'safety', html: '<b>Safety.</b> Do not look at the Sun directly or through a lens. It can damage your eyes.' },
      { t: 'enrich', title: 'Why does a lens bend light? Refraction', html: '<p>Light travels at different speeds in different materials. When it passes at a slant from air into glass or water, it changes direction. This bending is called <b>refraction</b>. A ray that enters along the normal does not bend. A pencil standing in a glass of water looks bent for the same reason (textbook question 12).</p>' },
      { t: 'sim', id: 's-refraction', kind: 'refraction' }
    ]
  });

  sections.push({
    id: 'lensimage', num: 11, title: 'Image formation by lenses', color: 'violet',
    objectives: ['Convex lens: the image can be enlarged, diminished or the same size, erect or inverted. It depends on the distance of the object.', 'Concave lens: the image is always erect and diminished.', 'Enrichment: use O, F₁ and F₂ and two rays to find the image.'],
    teacher: {
      time: '5 min',
      before: [{ q: 'We look at a toy through a convex lens and move the toy farther away. What will happen to what we see?', a: 'Close: erect and enlarged. Farther: inverted, first enlarged, then smaller.' }],
      during: [{ q: 'Which mirror behaves just like this convex lens?', a: 'The concave mirror. Both converge light.' },
        { q: 'Switch to the concave lens. Can you get an inverted image?', a: 'No. The image is always erect and diminished, like a convex mirror.' },
        { q: 'Hold the object closer than F₁. Which everyday tool works like this?', a: 'A magnifying glass.' }],
      after: [{ q: 'You lift a magnifying glass away from the page. The print becomes blurred and then upside down. Why?', a: 'The page is now farther than the focal length, so the image is no longer erect.' },
        { q: 'Which lens always forms an erect, smaller image?', a: 'A concave lens.' }],
      tip: 'The Grade 8 textbook describes these images in words (Activity 10.9). O, F₁, F₂ and ray diagrams are enrichment from Class 10.'
    },
    blocks: [
      { t: 'predict', id: 'p-lens', q: 'A small object is seen through a convex lens from far away. How does it look?',
        options: ['Erect and enlarged', 'Erect and diminished', 'Inverted', 'It cannot be seen'], answer: 2,
        explain: 'Far from a convex lens the object appears inverted. Close to the lens it appears erect and enlarged. Move the object and see.' },
      { t: 'sim', id: 's-lens', kind: 'lens' },
      { t: 'table', caption: 'What the textbook says (section 10.4)', head: ['', 'Convex lens', 'Concave lens'], rows: [
        ['Object close to the lens', 'Erect, enlarged', 'Erect, diminished'],
        ['Object moved away', 'Becomes inverted; enlarged at first, then smaller', 'Stays erect and diminished'],
        ['What it does to light', 'Converges', 'Diverges']
      ] },
      { t: 'enrich', title: 'Terms for lenses', html: '<ul><li><b>Optical centre (O)</b>: the centre of the lens. A ray through O goes straight on.</li><li><b>Principal axis</b>: the line through O at 90° to the lens.</li><li><b>Principal focus</b>: a lens has two, F₁ and F₂, one on each side.</li><li><b>Focal length (f)</b>: the distance from O to F.</li></ul>' },
      { t: 'enrich', title: 'Convex lens: where is the image?', table: { head: ['Position of the object', 'Position of the image', 'Size', 'Nature'], rows: [
        ['Very far away (at infinity)', 'At F₂', 'Point-sized', 'Real, inverted'],
        ['Beyond 2F₁', 'Between F₂ and 2F₂', 'Diminished', 'Real, inverted'],
        ['At 2F₁', 'At 2F₂', 'Same size', 'Real, inverted'],
        ['Between F₁ and 2F₁', 'Beyond 2F₂', 'Enlarged', 'Real, inverted'],
        ['At F₁', 'At infinity', 'Rays are parallel after the lens', 'No image nearby'],
        ['Between F₁ and O', 'On the same side as the object', 'Enlarged', 'Virtual, erect']
      ] }, html: '<p>A concave lens: the image is always on the same side as the object, between F₁ and O, diminished, virtual and erect.</p>' }
    ]
  });

  sections.push({
    id: 'realvirtual', num: 12, title: 'Real and virtual images', color: 'indigo',
    objectives: ['A real image can be caught on a screen. A virtual image cannot.', 'Describe any image with four questions: real or virtual, erect or inverted, size, position.'],
    teacher: {
      time: '4 min (extra period)',
      before: [{ q: 'Can the image in a plane mirror be caught on a sheet of paper held behind the mirror?', a: 'No. Nothing appears on the paper. The image is virtual.' }],
      during: [{ q: 'Move the screen. Why is the picture sharp at one distance only?', a: 'The rays from each point of the candle meet at one distance only. Nearer or farther, they are spread over a patch.' },
        { q: 'Now bring the candle very close to the lens. Can you find any place for the screen?', a: 'No. The rays spread out after the lens. The image is virtual.' }],
      after: [{ q: 'Is the picture on a cinema screen real or virtual?', a: 'Real. It is formed on the screen.' },
        { q: 'The bright spot of the Sun on paper in Activity 10.7: real or virtual?', a: 'Real. It is caught on the paper.' }],
      tip: 'The words “real” and “virtual” are enrichment for Grade 8. The textbook uses erect, inverted, enlarged and diminished. The screen test is the simplest way to tell real from virtual.'
    },
    blocks: [
      { t: 'enrichbanner', html: 'The Grade 8 textbook describes images as erect or inverted, enlarged or diminished. The words <b>real</b> and <b>virtual</b> are used from Class 10 onwards.' },
      { t: 'table', caption: 'Two kinds of image', head: ['', 'Real image', 'Virtual image'], rows: [
        ['Light rays', 'really meet at the image', 'only seem to come from the image'],
        ['On a screen?', 'Yes', 'No'],
        ['Orientation (single mirror or lens)', 'Inverted', 'Erect'],
        ['Example', 'The Sun’s bright spot on paper; a cinema picture', 'Your image in a plane mirror; print seen through a magnifying glass']
      ] },
      { t: 'predict', id: 'p-screen', q: 'A candle is placed very close to a convex lens (closer than its focal length). Can its image be caught on a screen?',
        options: ['Yes, if the screen is far enough', 'No, at no position of the screen', 'Yes, but only in a dark room'], answer: 1,
        explain: 'So close, the rays spread out after the lens and never meet. The image is virtual. Try the button “Candle very close”.' },
      { t: 'sim', id: 's-screen', kind: 'screen' },
      { t: 'widget', id: 'w-realvirtual', kind: 'sorter', cfg: {
        title: 'Sort it: real or virtual?', hint: 'Ask yourself: could I catch it on a screen?',
        buckets: [['R', 'Real'], ['V', 'Virtual']],
        items: [
          { name: 'Your face in a dressing mirror', icon: '🪞', ans: 'V', why: 'A plane mirror always forms a virtual image, behind the mirror.', hint: 'can you catch it on paper behind the mirror?' },
          { name: 'The Sun’s bright spot made on paper by a concave mirror', icon: '☀️', ans: 'R', why: 'It is caught on the paper, so it is real.', hint: 'it is on the paper.' },
          { name: 'A film shown on a cinema screen', icon: '🎬', ans: 'R', why: 'The picture is formed on the screen.', hint: 'where is the picture formed?' },
          { name: 'Traffic seen in a car’s side mirror', icon: '🚗', ans: 'V', why: 'A convex mirror always forms a virtual, erect, smaller image.', hint: 'a convex mirror never gives an image on a screen.' },
          { name: 'Small print seen through a magnifying glass', icon: '🔍', ans: 'V', why: 'The print is closer than the focal length. The image is virtual, erect and enlarged.', hint: 'is the image erect or inverted?' },
          { name: 'The picture formed on a camera’s sensor', icon: '📷', ans: 'R', why: 'A convex lens forms a small, real, inverted image on the sensor.', hint: 'the sensor works like a screen.' }
        ] } },
      { t: 'key', items: ['<b>Nature</b>: real or virtual?', '<b>Orientation</b>: erect or inverted?', '<b>Size</b>: enlarged, same size or diminished?', '<b>Position</b>: where is it, and how far?'] }
    ]
  });

  sections.push({
    id: 'apps', num: 13, title: 'Applications of mirrors and lenses', color: 'pink',
    objectives: ['Name the mirror or lens used in common devices.', 'Give the reason: which property of the image or of the light is useful?'],
    teacher: {
      time: '2 min',
      before: [{ q: 'Name one thing at home that uses a mirror and one that uses a lens.', a: 'Dressing mirror, spoon, scooter mirror; spectacles, magnifying glass, phone camera.' }],
      during: [{ q: 'For each card ask two questions before you tap it: Which mirror or lens? Why that one?', a: 'Students should use the words erect, inverted, enlarged, diminished, wide view, converge, diverge.' },
        { q: 'What happens to a torch beam if the bulb slips away from the focus?', a: 'The beam is no longer parallel. It spreads and gets weaker. Show it with the bulb simulation.' }],
      after: [{ q: 'Why does a plane mirror not need the warning “Objects in mirror are closer than they appear”?', a: 'It gives same-size images, so distances look right. A convex mirror makes everything smaller, so it looks farther away.' },
        { q: 'Why is a concave mirror not used as a side mirror?', a: 'Vehicles far away would look upside down, and the view would be narrow.' }],
      tip: 'Accuracy note: in many cars the mirror inside, on the windscreen, is a plane mirror. The side mirrors outside are convex.'
    },
    blocks: [
      { t: 'p', html: 'For every device ask two questions. <b>Which mirror or lens is it?</b> <b>Why that one?</b> Tap a card to check.' },
      { t: 'apps', id: 'a-cards', items: [
        { name: 'Side mirror of a vehicle', icon: '🚗', uses: 'Convex mirror', why: 'It always forms an erect image, smaller than the vehicles, of a much wider area of the road behind.', src: 'Textbook Fig. 10.7a' },
        { name: 'Mirror at a sharp road bend', icon: '🛣️', uses: 'Convex mirror', why: 'Drivers from both sides can see the other side, so collisions are prevented.', src: 'Textbook Fig. 10.7b' },
        { name: 'Surveillance mirror in a big store', icon: '🏬', uses: 'Convex mirror', why: 'One mirror shows a large area, which helps to deter theft.', src: 'Textbook Fig. 10.7c' },
        { name: 'Reflector of a torch or headlight', icon: '🔦', uses: 'Concave mirror', why: 'With the bulb at the right place (the focus), the reflector sends out a strong beam.', src: 'Textbook Fig. 10.6a' },
        { name: 'Dentist’s mirror', icon: '🦷', uses: 'Concave mirror', why: 'Held close to a tooth, it gives an enlarged, erect view of the tooth.', src: 'Textbook Fig. 10.6b' },
        { name: 'Solar cooker and solar furnace', icon: '☀️', uses: 'Concave mirror', why: 'It concentrates sunlight into a small area to produce heat.', src: 'Textbook: solar concentrators' },
        { name: 'Reflecting telescope', icon: '🔭', uses: 'Large concave mirror', why: 'A big concave mirror collects the faint light of stars.', src: 'Textbook: A step further' },
        { name: 'Magnifying glass', icon: '🔍', uses: 'Convex lens', why: 'Held close to small print, it makes the letters appear erect and bigger.', src: 'Textbook Fig. 10.14' },
        { name: 'Camera and our eye', icon: '📷', uses: 'Convex lens', why: 'It forms a small picture of things far away. The lens in our eye can even change its shape.', src: 'Textbook Fig. 10.20' },
        { name: 'Eyeglasses', icon: '👓', uses: 'Convex or concave lenses', why: 'Lenses help the eye to see clearly.', src: 'Textbook Fig. 10.20a' },
        { name: 'Dressing mirror', icon: '🪞', uses: 'Plane mirror', why: 'It shows an erect image of the same size.', src: 'Grade 7 recall' },
        { name: 'Periscope', icon: '🌊', uses: 'Two plane mirrors', why: 'Each mirror turns the light through 90°, so we can see over a wall or above water.', src: 'Enrichment' }
      ] },
      { t: 'h', text: 'Torch: why must the bulb be at one special place?' },
      { t: 'sim', id: 's-torch', kind: 'beams', opts: { family: 'mirror', allowBulb: true, source: 'bulb', title: 'The torch reflector', enrich: true, hint: 'Drag the bulb along the axis. Watch the spread of the beam. F marks the focus of the concave reflector.', state: { bx: 14, R: 50, n: 7, width: 14 }, hide: ['paper', 'sx'] } },
      { t: 'h', text: 'Side mirror: why convex?' },
      { t: 'predict', id: 'p-fov', q: 'A plane mirror and a convex mirror have the same size. In which one can the driver see more of the road behind?',
        options: ['The plane mirror', 'The convex mirror', 'Both show the same'], answer: 1,
        explain: 'The convex mirror shows a much wider area. Count the cars in the simulation.' },
      { t: 'sim', id: 's-fov', kind: 'fov' },
      { t: 'note', html: '<b>“Objects in mirror are closer than they appear.”</b> A convex mirror makes every image smaller. Smaller things look farther away. So a vehicle seen in a side mirror is really closer than it looks.' },
      { t: 'h', text: 'Periscope: two plane mirrors' },
      { t: 'sim', id: 's-periscope', kind: 'periscope', opts: { enrich: true } },
      { t: 'note', html: '<b>Our scientific heritage (textbook).</b> More than 800 years ago, in the time of Bhāskara II, astronomers used shallow bowls of water as mirrors. They looked at the reflected images of stars and planets through tubes set at suitable angles and measured their positions.' }
    ]
  });

  sections.push({
    id: 'labs', num: 14, title: 'Interactive experiments', color: 'green',
    objectives: ['Work like a scientist: ask, predict, do, observe, conclude.', 'Complete five virtual experiments from the textbook activities.'],
    teacher: {
      time: 'One extra period, or homework',
      before: [{ q: 'A good scientist changes only one thing at a time. In Experiment 1, what is the one thing we change?', a: 'The angle of incidence.' }],
      during: [{ q: 'Was your prediction correct? If not, what did you learn?', a: 'A wrong prediction teaches something too. Ask students to compare prediction and observation each time.' }],
      after: [{ q: 'Which experiment surprised you the most?', a: 'Open question. Homework idea: write one lab report (aim, materials, procedure, observation, conclusion).' }],
      tip: 'Each experiment ticks its own checklist when the student reaches the goal. The conclusion appears when every box is ticked.'
    },
    blocks: [
      { t: 'p', html: 'Every experiment has the same steps: <b>Predict → Do → Observe → Conclude</b>. Always predict first. The checklist ticks itself as you work.' },
      { t: 'safety', html: '<b>Lab safety for the real activities.</b> Never look at the Sun, directly or in a mirror or through a lens. Never shine light at anyone’s eyes. Hold mirrors and lenses by their edges. Burning-paper demonstrations are done only by the teacher.' },
      { t: 'labs' }
    ]
  });

  sections.push({
    id: 'quiz', num: 15, title: 'Practice questions and assessment', color: 'navy',
    objectives: ['Check what you have learned with five kinds of questions.', 'Get feedback at once and a final score.'],
    teacher: {
      time: '4 min for the exit quiz; 15 to 20 min for the full assessment',
      before: [{ q: 'Which goal from the start of the lesson can you now tick off?', a: 'Go back to the goals on the first page.' }],
      during: [{ q: 'For the exit quiz on the smartboard: students show 1, 2, 3 or 4 fingers before you tap.', a: 'Tap the option most students chose. Read the feedback aloud.' }],
      after: [{ q: 'Exit ticket 3–2–1: three things I learned, two places mirrors or lenses are used, one question I still have.', a: 'Collect the slips. Use the “one question” to plan the next lesson.' }],
      tip: 'The full assessment has 33 marks: multiple choice, identify the diagram, predict the image, match the following and application questions. “Try again” reshuffles the questions.'
    },
    blocks: [{ t: 'quiz' }]
  });

  /* ------------------------------------------------------------------ experiments */
  var labs = [
    {
      id: 'lab1', title: 'Experiment 1: the first law of reflection', ref: 'Textbook Activity 10.4',
      aim: 'To find out how the angle of reflection is related to the angle of incidence.',
      need: 'A plane mirror, a torch, a comb with one slit open, white paper, a protractor.',
      predict: { q: 'If the angle of incidence is made bigger, the angle of reflection will…', options: ['become smaller', 'stay the same', 'become bigger by the same amount'], answer: 2, explain: 'Test it: record readings at different angles.' },
      sim: { kind: 'reflection', opts: { record: true, title: 'Record at least three different angles' } },
      goals: [
        { text: 'Record a reading with ∠i between 10° and 30°.', test: function (st) { return st.records.some(function (r) { return r.i >= 10 && r.i <= 30; }); } },
        { text: 'Record a reading with ∠i between 40° and 70°.', test: function (st) { return st.records.some(function (r) { return r.i >= 40 && r.i <= 70; }); } },
        { text: 'Record a reading with the beam along the normal (∠i = 0°).', test: function (st) { return st.records.some(function (r) { return r.i === 0; }); } }
      ],
      conclusion: 'In every reading the angle of incidence is equal to the angle of reflection (∠i = ∠r). Along the normal both are 0° and the light goes straight back.',
      think: [{ q: 'Why should we measure the angles from the normal and not from the mirror?', a: 'That is how the angles are defined. It also works for curved mirrors, where the “surface direction” changes from point to point but each point still has a normal.' }]
    },
    {
      id: 'lab2', title: 'Experiment 2: your image in a plane mirror', ref: 'Builds on Grade 7 and section 10.3',
      aim: 'To compare the distance of the object and the distance of the image from a plane mirror.',
      need: 'A mirror strip with a stand, graph paper, a small object.',
      predict: { q: 'The candle is moved from 10 cm to 20 cm in front of the mirror. The image will…', options: ['stay where it was', 'move to 20 cm behind the mirror', 'move to 40 cm behind the mirror'], answer: 1, explain: 'Record three different distances and compare.' },
      sim: { kind: 'plane', opts: { record: true, title: 'Record three different object distances' } },
      goals: [
        { text: 'Record a reading.', test: function (st) { return st.records.length >= 1; } },
        { text: 'Record three readings with three different object distances.', test: function (st) { var s = {}; st.records.forEach(function (r) { s[r.o] = 1; }); return Object.keys(s).length >= 3; } }
      ],
      conclusion: 'The image is always as far behind the mirror as the object is in front. It is erect and the same size. It cannot be caught on a screen.',
      think: [{ q: 'You stand 1.5 m from a mirror. How far is your image from you?', a: '3 m: 1.5 m to the mirror and 1.5 m behind it.' }]
    },
    {
      id: 'lab3', title: 'Experiment 3: images in curved mirrors', ref: 'Textbook Activity 10.3',
      aim: 'To see how the image changes when an object is moved away from a concave and a convex mirror.',
      need: 'A concave mirror, a convex mirror, a small toy.',
      predict: { q: 'A toy is moved slowly away from a concave mirror. Its image…', options: ['stays erect and gets smaller', 'becomes inverted', 'does not change'], answer: 1, explain: 'Move the toy and watch for the flip.' },
      sim: { kind: 'curved', opts: { simple: true, title: 'Move the toy; then change the mirror', hide: ['formula'] } },
      goals: [
        { text: 'Concave mirror: get an erect, enlarged image.', test: function (st, sim) { var q = sim.cfg.calc(st); return st.type === 'concave' && !q.d.atInfinity && q.d.erect && q.d.size === 'enlarged'; } },
        { text: 'Concave mirror: get an inverted, enlarged image.', test: function (st, sim) { var q = sim.cfg.calc(st); return st.type === 'concave' && !q.d.atInfinity && !q.d.erect && q.d.size === 'enlarged'; } },
        { text: 'Concave mirror: get an inverted, diminished image.', test: function (st, sim) { var q = sim.cfg.calc(st); return st.type === 'concave' && !q.d.atInfinity && !q.d.erect && q.d.size === 'diminished'; } },
        { text: 'Convex mirror: look at the image near and far.', test: function (st) { return st.type === 'convex'; } }
      ],
      conclusion: 'Concave mirror: close up the image is erect and enlarged. Farther away it becomes inverted, enlarged at first and then smaller. Convex mirror: the image is always erect and diminished.',
      think: [{ q: 'How can you tell a concave mirror from a convex mirror without touching them?', a: 'Look at your face close up: bigger means concave, smaller means convex. A far object looks upside down only in the concave mirror.' }]
    },
    {
      id: 'lab4', title: 'Experiment 4: collecting sunlight', ref: 'Textbook Activities 10.7 and 10.11',
      aim: 'To show that a concave mirror brings parallel rays of sunlight to one spot.',
      need: 'A concave mirror, thin paper, a metre scale. Outdoors, with the teacher.',
      predict: { q: 'We move the paper towards the mirror, starting far away. The patch of light on it will…', options: ['keep getting smaller', 'get smaller, then bigger again', 'stay the same size'], answer: 1, explain: 'There is one best distance. Find it.' },
      sim: { kind: 'beams', opts: { family: 'mirror', paper: true, title: 'Find the smallest, brightest spot', hide: ['source', 'bx'] } },
      goals: [
        { text: 'Concave mirror: make the bright patch less than 1 cm wide.', test: function (st, sim) { var q = sim.cfg.geom(st); return st.device === 'concave' && st.paper && q.spotCm != null && q.spotCm < 1; } },
        { text: 'Now try the convex mirror. Can you get a small spot anywhere?', test: function (st) { return st.device === 'convex' && st.paper; } }
      ],
      conclusion: 'A concave mirror converges sunlight to a small, bright, hot spot. The spot forms at one distance only. A convex mirror spreads the light, so it cannot make a bright spot.',
      think: [{ q: 'Why does the paper start to burn at that spot?', a: 'All the sunlight that falls on the mirror is collected on a tiny area, which produces a lot of heat.' }, { q: 'Name two devices that use this idea.', a: 'A solar cooker and a solar furnace.' }]
    },
    {
      id: 'lab5', title: 'Experiment 5: looking through lenses', ref: 'Textbook Activity 10.9',
      aim: 'To see how an object appears through a convex lens and a concave lens at different distances.',
      need: 'A convex lens, a concave lens, a lens holder, a small object.',
      predict: { q: 'Through a concave lens, a toy held at any distance looks…', options: ['erect and enlarged', 'erect and diminished', 'inverted'], answer: 1, explain: 'Check near and far.' },
      sim: { kind: 'lens', opts: { simple: true, title: 'Move the toy; then change the lens', hide: ['formula'] } },
      goals: [
        { text: 'Convex lens: get an erect, enlarged image (a magnifying glass).', test: function (st, sim) { var q = sim.cfg.calc(st); return st.type === 'convex' && !q.d.atInfinity && q.d.erect && q.d.size === 'enlarged'; } },
        { text: 'Convex lens: get an inverted image.', test: function (st, sim) { var q = sim.cfg.calc(st); return st.type === 'convex' && !q.d.atInfinity && !q.d.erect; } },
        { text: 'Concave lens: look at the image near and far.', test: function (st) { return st.type === 'concave'; } }
      ],
      conclusion: 'Convex lens: close up the object appears erect and enlarged. Farther away it appears inverted. Concave lens: the object always appears erect and diminished.',
      think: [{ q: 'Which mirror behaves like a convex lens? Which like a concave lens?', a: 'A concave mirror behaves like a convex lens: both converge light. A convex mirror behaves like a concave lens: both diverge light.' }]
    }
  ];

  /* ------------------------------------------------------------------ question bank */
  var NATURE = ['Erect and enlarged', 'Erect and diminished', 'Inverted and enlarged', 'Inverted and diminished'];
  var quiz = {
    mcq: [
      { q: 'Which of these is a luminous object?', options: ['Moon', 'Mirror', 'Firefly', 'Book'], answer: 2, why: 'A firefly makes its own light. The others only reflect light.' },
      { q: 'A ray falls on a plane mirror with an angle of incidence of 35°. The angle of reflection is:', options: ['35°', '55°', '70°', '90°'], answer: 0, why: 'First law: ∠i = ∠r.' },
      { q: 'Light falls on a plane mirror along the normal. Which statement is true?', options: ['The angle of incidence is 90°', 'The angle of incidence is 0°', 'The angle of reflection is 90°', 'No light is reflected'], answer: 1, why: 'Along the normal, ∠i = 0° and ∠r = 0°. The light goes straight back.' },
      { q: 'The inner (hollow) side of a shiny spoon behaves like a:', options: ['plane mirror', 'convex mirror', 'concave mirror', 'convex lens'], answer: 2, why: 'Its reflecting surface curves inwards.' },
      { q: 'Which mirror always forms an erect and diminished image?', options: ['Plane mirror', 'Concave mirror', 'Convex mirror', 'None of these'], answer: 2, why: 'A convex mirror: always erect and smaller than the object.' },
      { q: 'A lens that is thicker in the middle than at the edges is a:', options: ['concave lens', 'convex lens', 'plane glass plate', 'concave mirror'], answer: 1, why: 'Thicker in the middle: convex lens.' },
      { q: 'Which of these can concentrate sunlight to burn a piece of paper?', options: ['Convex mirror', 'Concave lens', 'Convex lens', 'Plane mirror'], answer: 2, why: 'A convex lens converges light, like a concave mirror.' },
      { q: 'The laws of reflection are valid for:', options: ['plane mirrors only', 'concave mirrors only', 'convex mirrors only', 'all kinds of mirrors'], answer: 3, why: 'They hold for plane, concave and convex mirrors.' },
      { q: 'You stand 2 m in front of a plane mirror. How far is your image from you?', options: ['1 m', '2 m', '4 m', '8 m'], answer: 2, why: 'The image is 2 m behind the mirror, so 2 m + 2 m = 4 m.' },
      { q: 'The incident ray, the normal and the reflected ray:', options: ['lie in three different planes', 'all lie in the same plane', 'are always at 90° to each other', 'are always parallel'], answer: 1, why: 'This is the second law of reflection.' }
    ],
    identify: [
      { diagram: 'mirror-concave', q: 'Light comes from the left. Which mirror does this symbol show?', options: ['Plane mirror', 'Concave mirror', 'Convex mirror'], answer: 1, why: 'The slanting lines mark the back. The shiny side curves inwards, towards the light.' },
      { diagram: 'mirror-convex', q: 'Light comes from the left. Which mirror does this symbol show?', options: ['Plane mirror', 'Concave mirror', 'Convex mirror'], answer: 2, why: 'The shiny side bulges out towards the light.' },
      { diagram: 'reflect-abc', q: 'Which line is the normal?', options: ['A', 'B', 'C'], answer: 1, why: 'B is at 90° to the mirror at the point of incidence. A is the incident ray and C is the reflected ray.' },
      { diagram: 'box-converge', q: 'Parallel beams enter the box and come out as shown. What is hidden in the box?', options: ['A convex lens', 'A concave lens', 'A thin glass plate'], answer: 0, why: 'The beams come together: a convex (converging) lens.' },
      { diagram: 'box-diverge', q: 'Parallel beams enter the box and come out as shown. What is hidden in the box?', options: ['A convex lens', 'A concave lens', 'A thin glass plate'], answer: 1, why: 'The beams spread out: a concave (diverging) lens.' },
      { diagram: 'lens-concave', q: 'Name this lens.', options: ['Convex lens', 'Concave lens'], answer: 1, why: 'It is thicker at the edges than in the middle.' },
      { diagram: 'angle-40', q: 'The angle of incidence is 40°. What is the angle marked “?” between the reflected ray and the mirror?', options: ['40°', '45°', '50°', '60°'], answer: 2, why: 'The reflected ray makes 40° with the normal, so 90° − 40° = 50° with the mirror (textbook question 1).' }
    ],
    predict: [
      { sim: 'curved', state: { type: 'concave', d: 45, f: 15, h: 8 }, q: 'The object is far from a concave mirror (beyond C). Predict the image.', options: NATURE, expect: { erect: false, size: 'diminished' }, why: 'Far from a concave mirror the image is inverted and smaller.' },
      { sim: 'curved', state: { type: 'concave', d: 8, f: 15, h: 8 }, q: 'The object is very close to a concave mirror (closer than F). Predict the image.', options: NATURE, expect: { erect: true, size: 'enlarged' }, why: 'Very close to a concave mirror the image is erect and enlarged. A dentist’s mirror works this way.' },
      { sim: 'curved', state: { type: 'convex', d: 30, f: 15, h: 8 }, q: 'The object is in front of a convex mirror. Predict the image.', options: NATURE, expect: { erect: true, size: 'diminished' }, why: 'A convex mirror always gives an erect, diminished image.' },
      { sim: 'lens', state: { type: 'convex', d: 22, f: 15, h: 8 }, q: 'The object is between F₁ and 2F₁ of a convex lens. Predict the image.', options: NATURE, expect: { erect: false, size: 'enlarged' }, why: 'Here a convex lens gives an inverted, enlarged image. A projector works this way.' },
      { sim: 'lens', state: { type: 'concave', d: 30, f: 15, h: 8 }, q: 'The object is seen through a concave lens. Predict the image.', options: NATURE, expect: { erect: true, size: 'diminished' }, why: 'A concave lens always gives an erect, diminished image.' }
    ],
    match: [
      { title: 'Match each mirror or lens with what it does (textbook question 9)', pairs: [
        ['Concave mirror', 'Spherical mirror whose reflecting surface curves inwards'],
        ['Convex mirror', 'Its image is always erect and diminished'],
        ['Convex lens', 'An object seen through it may appear inverted at some distance'],
        ['Concave lens', 'An object seen through it always appears diminished'],
        ['Plane mirror', 'Its image is always erect and the same size as the object']
      ] },
      { title: 'Match each device with the mirror or lens it uses', pairs: [
        ['Side-view mirror of a vehicle', 'Convex mirror'],
        ['Reflector of a torch', 'Concave mirror'],
        ['Magnifying glass', 'Convex lens'],
        ['Periscope', 'Two plane mirrors'],
        ['Dressing-table mirror', 'A single plane mirror']
      ] }
    ],
    apply: [
      { q: 'A shopkeeper wants one mirror to watch a large part of the shop. Which mirror should be fixed near the ceiling?', options: ['Plane mirror', 'Concave mirror', 'Convex mirror'], answer: 2, why: 'A convex mirror gives an erect image of a wide area.' },
      { q: 'The word AMBULANCE is written in mirror writing on the front of an ambulance so that:', options: ['it looks attractive', 'drivers ahead can read it correctly in their mirrors', 'it can be read from far away', 'it shines at night'], answer: 1, why: 'A mirror swaps left and right (lateral inversion), so the mirror writing reads correctly in the mirror.' },
      { q: 'A dentist holds a small mirror close to a tooth to see it bigger. The mirror is:', options: ['a plane mirror', 'a convex mirror', 'a concave mirror'], answer: 2, why: 'A concave mirror held close gives an enlarged, erect image.' },
      { q: 'Asha looks at a far-away tree in a mirror and sees it upside down. The mirror must be:', options: ['a plane mirror', 'a concave mirror', 'a convex mirror'], answer: 1, why: 'Only a concave mirror can form an inverted image.' },
      { q: 'A pen cap looks smaller than it is when seen through a piece of glass, at every distance. The glass is:', options: ['a convex lens', 'a concave lens', 'a flat glass plate'], answer: 1, why: 'A concave lens always gives an erect, diminished image.' },
      { q: 'Why should we never look at the Sun through a convex lens?', options: ['The Sun would look too small', 'The lens converges sunlight and can damage the eyes', 'The lens would break', 'Nothing would be seen'], answer: 1, why: 'A convex lens concentrates sunlight into a tiny, very hot spot.' },
      { q: 'A solar cooker uses mirrors to cook food. What do the mirrors do?', options: ['Spread the sunlight over a large area', 'Concentrate sunlight into a small area', 'Stop the sunlight'], answer: 1, why: 'Solar concentrators collect sunlight into a small area to produce heat.' }
    ]
  };

  /* ------------------------------------------------------------------ tasks shown in "Student exploration" mode */
  var explore = {
    home: ['Read the goals. Which one do you already know something about?', 'Open any topic from the list on the left and try its simulation.'],
    light: ['Line up the three holes so that the eye sees the flame.', 'Now drag only the candle. What must you do to the cards to see it again?', 'Sort all eight objects without a mistake.'],
    reflection: ['Make the surface as smooth as a mirror. What do the reflected rays do?', 'Make it rough like a wall. By how many degrees do the reflected rays spread?'],
    rays: ['Use “Step-by-step” and say each new word aloud.', 'Drag the torch to the other side of the normal. What happens to the reflected ray?', 'Tilt the mirror. Is the normal still at 90° to it?'],
    laws: ['Record four readings, one of them at 0°. Compare the two columns.', 'Find the angle of incidence for which the reflected ray makes 30° with the mirror.', 'Bend the paper and explain to a friend why the beam leaves it.'],
    plane: ['Type your name and read it in the mirror.', 'Find all 11 letters that look the same in a mirror.', 'Find a word that reads the same in a mirror (try MOM, WOW, TOOT).'],
    planeimage: ['Put the candle 100 cm from the mirror. Where is the image?', 'Move the eye. Does the image move?', 'Move the mirror 20 cm towards the candle. How far does the image move?'],
    spherical: ['Choose the inner side, then the outer side. Which is concave?', 'Spoon puzzle: find the distance at which the image flips.', 'Outer side of the spoon: can you ever make the image upside down?'],
    curved: ['Concave mirror: find a same-size image. Where is the object?', 'Find the biggest erect image you can.', 'Convex mirror: try to make the image bigger than the object. Can you?', 'Tick “Show the Class 10 mirror formula” and check one answer with a calculator.'],
    beams: ['Send the beams to all three mirrors. Which one makes them meet?', 'Make the concave mirror more strongly curved. Where do the beams meet now?', 'Use the paper to find the smallest bright spot. How far is it from the mirror?'],
    lenses: ['Send the beams through all three glass pieces.', 'Find the smallest bright spot behind the convex lens.', 'Refraction: send the ray in along the normal. Does it bend?', 'Which bends light more: water, glass or diamond?'],
    lensimage: ['Convex lens: find a same-size image. Where is the object?', 'Make a magnifying glass: an erect, enlarged image.', 'Concave lens: try to get an inverted image. Can you?'],
    realvirtual: ['Catch a sharp picture of the candle on the screen.', 'Move the candle to twice the focal length. How big is the picture?', 'Bring the candle very close. Can any screen position give a picture?', 'Sort all six images without a mistake.'],
    apps: ['Before you tap a card, say which mirror or lens it uses and why.', 'Torch: find the bulb position that gives a parallel beam.', 'Side mirror: how many cars does each mirror show?', 'Periscope: at which tilt does the light reach the eye?'],
    labs: ['Finish all five experiments. Predict first each time.', 'Write one lab report in your notebook: aim, what you need, steps, observation, conclusion.'],
    quiz: ['Take the exit quiz.', 'Then try the full assessment and beat your own score.']
  };

  root.LessonContent = { plan: plan, sections: sections, labs: labs, quiz: quiz, explore: explore, sources: { g8: G8, g10: G10 } };
}(typeof window !== 'undefined' ? window : this));
