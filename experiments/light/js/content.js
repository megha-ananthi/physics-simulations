/*
 * content.js — all the words of the lesson: explanations, presenter questions,
 * prediction activities, experiments and the question bank.
 *
 * The text can be edited here without touching the simulation code.
 * Parts marked "Enrichment" go a step further (pole, focus, ray diagrams, the
 * mirror and lens formulas, refraction, real and virtual images).
 *
 * How a section is shown (js/stage.js and script.js):
 *   - every block with t: 'sim' or t: 'widget' is a "scene" on the stage, in the written order
 *       tab     two or three words for the scene button
 *       dock    names of the large buttons (keys of the controls, or steps, labels, sweep, play, reset)
 *       safety  html, shown as a card before the scene
 *       real    html, how to do the same thing with real objects
 *       enrich  true for a scene that goes a step further
 *   - a t: 'predict' block directly before a scene is asked before that scene
 *   - all other blocks are shown below the stage
 *   - plan: the guided lesson; `scenes` lists the scenes of that section to use, in order
 *
 * Questions: `answer` is the index in the written order. `core` is false when a question needs Enrichment.
 * `keep` asks the page not to shuffle the options (they name lines or points of a diagram).
 * `views` are pictures drawn by js/eyeview.js.
 *
 * Site branding rule: no school names, levels, syllabus names, numbered references to a book
 * or special sections for school staff in any text a visitor sees.
 */
(function (root) {
  'use strict';

  var ENRICH = '<span class="badge badge-enrich">Enrichment</span>';
  var SUN_MIRROR = 'Do this only with an adult. Let the light fall only on a sheet of paper, never towards a face, eyes or anything else that can burn. Never look at the Sun or at its reflection in the mirror. Keep water or sand ready.';
  var SUN_LENS = 'Do this only with an adult. Let the light fall only on a sheet of paper, never towards a face, eyes or anything else that can burn. Never look at the Sun, directly or through the lens, or at its reflection. Keep water or sand ready.';

  /* ------------------------------------------------------------------ the 40-minute guided lesson */
  var plan = [
    { sec: 'light', scenes: ['s-puzzle'], min: 2, title: 'The puzzle of the strange mirrors', what: 'Big, tiny and upside-down faces. Take guesses. Do not explain yet.' },
    { sec: 'spherical', scenes: ['s-spoon', 's-sidename'], min: 4, title: 'Spherical mirrors', what: 'Look into a spoon, near and far. Then name each mirror from its side view.' },
    { sec: 'curved', scenes: ['s-twomirrors', 's-curved', 's-convex'], min: 6, title: 'Images in curved mirrors', what: 'Two mirrors side by side. Then the concave mirror, near and far. Then the convex mirror.' },
    { sec: 'laws', scenes: ['s-lawrays', 's-laws', 's-law2'], min: 7, title: 'The laws of reflection', what: 'Name the rays and the normal. Record three readings. Bend the paper.' },
    { sec: 'beams', scenes: ['s-beams', 's-sun'], min: 5, title: 'Converging and diverging', what: 'Parallel beams on three mirrors. Then find the bright spot.' },
    { sec: 'lenses', scenes: ['s-waterdrop', 's-lensbeams'], min: 5, title: 'What is a lens?', what: 'Letters under a water drop. Then parallel beams through three glass pieces.' },
    { sec: 'lensimage', scenes: ['s-threeglass', 's-lens'], min: 5, title: 'Images through lenses', what: 'One object through three glasses. Then move it away from the convex lens.' },
    { sec: 'apps', scenes: ['s-fov'], min: 2, title: 'Where do we use them?', what: 'Why is a side mirror convex? Then press “Read” and check two guesses from the start: the words on the car mirror and the line on the glasses.' },
    { sec: 'quiz', scenes: [], min: 4, title: 'Exit quiz', what: 'Five quick questions with instant feedback.' }
  ];

  /* ------------------------------------------------------------------ sections */
  var sections = [];

  sections.push({
    id: 'home', num: '', title: 'Start here: lesson plan', short: 'Start here', color: 'navy',
    objectives: [],
    teacher: {
      time: 'Before the lesson',
      before: [{ q: 'Have you ever seen your face look bigger, smaller or upside down in a shiny object?', a: 'A steel spoon, a steel bowl, a car door, a shop mirror.' }],
      during: [{ q: 'Some side mirrors say “Objects in mirror are closer than they appear.” Why would anyone write that?', a: 'Take guesses. Do not correct yet. The answer comes in “Applications”: a convex mirror makes images smaller, so vehicles look farther away than they are.' },
        { q: 'Why do some reading glasses have a curved line across them?', a: 'Take guesses. Each side is two lenses in one. This also comes back in “Applications”.' }],
      after: [{ q: 'Which goal sounds most interesting to you?', a: 'Take two or three answers. Come back to the goals at the end of the lesson.' }],
      tip: 'Press “Start the 40-minute lesson”. It leads you through nine stops with a timer. A clicker or the arrow keys take you to the next step. All other pages are for extra sessions and for free exploring. Useful things to bring: a large shiny spoon, a magnifying glass, a torch and a comb.'
    },
    blocks: [
      { t: 'hero' },
      { t: 'h', text: 'By the end of this lesson, you can…' },
      { t: 'key', items: ['Tell a concave mirror from a convex mirror, in more than one way.', 'Say how the image in each mirror changes when the object moves away.', 'State the two laws of reflection.', 'Say which mirrors and lenses converge light and which diverge it.', 'Tell a convex lens from a concave lens.', 'Say how things look through each lens, near and far.', 'Explain where each mirror or lens is used, and why.', ENRICH + ' Draw ray diagrams, and tell a real image from a virtual image.'] },
      { t: 'h', text: 'A puzzle to begin' },
      { t: 'p', html: 'Meena visited a science centre. In one mirror her face looked very <b>large</b>. Her brother, standing a little farther away, looked <b>upside down</b>. In another mirror she saw a <b>tiny</b> Meena. A guide smiled: “These are not plane mirrors. They are curved mirrors.” How can a mirror do that? Let us find out.' },
      { t: 'plan' },
      { t: 'h', text: 'How to use this website' },
      { t: 'cards', items: [
        { title: 'Predict first', text: 'Many simulations begin with a question. Guess first. Then see it happen.' },
        { title: 'Drag things directly', text: 'Put your finger or the mouse on the object, the mirror, the torch or the paper, and move it. “Reset” puts everything back.' },
        { title: 'One step at a time', text: 'A clicker or the arrow keys go to the next step and back. The “Next” button does the same. “Step by step” builds a diagram slowly.' },
        { title: 'Let it move by itself', text: '“Move slowly” moves the object for you while you talk. The space bar pauses and plays.' },
        { title: 'Large picture', text: 'Press F for full screen. The Escape key closes it.' },
        { title: 'More', text: '“More” opens a drawer with all other controls, the exact numbers and “Do it for real” notes.' },
        { title: 'Two modes', text: 'Present mode has presenter notes with questions to ask. Explore mode has tasks to try on your own.' }
      ] },
      { t: 'h', text: 'Colour code in every diagram' },
      { t: 'legend' },
      { t: 'note', html: '<b>What is Enrichment?</b> Topics marked ' + ENRICH + ' go a step further: pole, focus, ray diagrams, the mirror and lens formulas, refraction, and real and virtual images. You can skip them the first time.' },
      { t: 'note', html: '<b>Are the diagrams correct?</b> Every ray is calculated from the laws of reflection and refraction, not drawn by hand. <a href="tests/tests.html">Open the physics checks</a> to see the calculations tested against the rules of optics.' }
    ]
  });

  sections.push({
    id: 'light', num: 1, title: 'Introduction to light', color: 'amber',
    objectives: ['Some mirrors make us look bigger, smaller or upside down.', 'Light travels in straight lines. A ray shows its path.', 'We see an object when light from it enters our eyes.'],
    teacher: {
      time: '2 min for the puzzle; 5 min more for the other scenes',
      before: [{ q: 'In one mirror Meena’s face looked very large. What could be special about that mirror?', a: 'Take guesses. It is not flat. Its surface is curved.' },
        { q: 'Why can we not see anything in a completely dark room, even with our eyes wide open?', a: 'No light falls on the objects, so no light comes from them to our eyes.' }],
      during: [{ q: 'Strange mirrors: which face is large, which is tiny and which is upside down? Could one flat mirror do all this?', a: 'No. A flat mirror always shows us the right way up and the same size. These mirrors are curved.' },
        { q: 'Straight lines: if I move only the middle card, can the eye still see the flame? Why?', a: 'No. Light travels in a straight line. It cannot bend to find the hole.' },
        { q: 'Luminous or not: is the Moon luminous? It looks so bright!', a: 'No. It has no light of its own. It reflects sunlight.' }],
      after: [{ q: 'Why do we get shadows?', a: 'Light travels in straight lines and cannot bend around an opaque object.' },
        { q: 'Does light go from the eye to the object, or from the object to the eye?', a: 'From the source to the object, then from the object into the eye. The eye only receives light.' }],
      tip: 'In the 40-minute lesson show only the puzzle and move on. Leave the question open: the next two stops answer it. A common wrong idea is that something goes out from our eyes. In the straight-line scene the ray always starts at the candle.'
    },
    blocks: [
      { t: 'sim', id: 's-puzzle', kind: 'puzzle', tab: 'Strange mirrors', real: 'Pass round a large shiny spoon or a steel ladle. Let everyone find a big face, a small face and an upside-down face.' },
      { t: 'predict', id: 'p-straight', q: 'A candle, three cards with holes, and an eye. The middle card is pushed a little higher than the others. Can the eye still see the flame?',
        options: ['Yes, light will bend through the hole', 'No, the light is blocked', 'Only half of the flame'], answer: 1,
        explain: 'Light travels only in straight lines. If the holes are not in one straight line, a card stops the light.' },
      { t: 'sim', id: 's-straight', kind: 'straight', tab: 'Straight lines', dock: ['line', 'mix', 'labels', 'reset'], real: 'Make a hole at the same height in three stiff cards. Stand them in a row. Use a small torch at one end and look from the other end. Pull a string through the holes to line them up.' },
      { t: 'widget', id: 'w-lum', kind: 'sorter', tab: 'Luminous or not', cfg: {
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
      { t: 'cards', items: [
        { title: 'Light is energy', text: 'Light is a form of energy. It comes from sources like the Sun, a bulb or a candle.' },
        { title: 'It travels straight', text: 'Light travels along a straight line. We draw its path as a straight line with an arrow, called a ray.' },
        { title: 'It is very fast', text: 'Light travels about 3 lakh kilometres in one second.' },
        { title: 'How we see', text: 'A source sends out light. The light bounces off an object and enters our eyes. Then we see the object.' }
      ] },
      { t: 'h', text: 'Luminous or non-luminous?' },
      { t: 'p', html: '<b>Luminous</b> objects give out their own light. <b>Non-luminous</b> objects do not. We see them only when light from a source bounces off them into our eyes.' },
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
      time: '3 min (extra session)',
      before: [{ q: 'Shine a torch on a mirror. A bright patch appears on the wall. Where did it come from?', a: 'The light bounced off the mirror. This is reflection.' }],
      during: [{ q: 'I make the surface rough. Does each small ray still obey the law of reflection?', a: 'Yes. Each ray obeys it at the tiny spot where it lands. The spots face different ways, so the rays scatter.' }],
      after: [{ q: 'Why can we see our face in a steel plate but not in a wooden plank?', a: 'Steel is smooth and shiny, so the reflected rays stay together. Wood is rough and scatters them.' },
        { q: 'A wall gives no image. Then how do we see the wall?', a: 'It still reflects light, in all directions. Some of that light reaches our eyes.' }],
      tip: 'Light bouncing off a mirror is like a ball bouncing off a smooth wall. On a bumpy wall the balls fly off in all directions.'
    },
    blocks: [
      { t: 'predict', id: 'p-surface', q: 'Parallel rays of light fall on a sheet of paper. What happens to the reflected rays?',
        options: ['They stay parallel, like on a mirror', 'They scatter in many directions', 'Paper does not reflect light at all'], answer: 1,
        explain: 'Paper is rough. Each ray is reflected in a different direction, so no image forms. But paper does reflect light: that is how we see it.' },
      { t: 'sim', id: 's-surface', kind: 'surface', tab: 'Smooth or rough', real: 'Look at your face in a flat piece of kitchen foil. Crumple the foil, open it again and look once more.' },
      { t: 'p', html: 'When light falls on a surface and bounces back, we call it <b>reflection</b>. Trees seen in a calm lake and your face in a steel plate are reflections.' },
      { t: 'p', html: 'A <b>mirror</b> is a very smooth, shiny surface. It reflects almost all the light that falls on it, so it forms a clear image.' },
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
      time: '4 min (extra session)',
      before: [{ q: 'We need a few special words. Which line do you think we measure angles from: the mirror or something else?', a: 'From the normal, a line at 90° to the mirror. It appears in step 3.' }],
      during: [{ q: 'Before each step ask: what do you think comes next?', a: 'Mirror → incident ray → normal → reflected ray → the two angles.' },
        { q: 'The incident ray makes 30° with the mirror. What is the angle of incidence?', a: '90° − 30° = 60°. Set the angle to 60° to show it.' }],
      after: [{ q: 'What do we call the point where the incident ray strikes the mirror?', a: 'The point of incidence, O.' },
        { q: 'Tilt the mirror. Does the normal stay vertical?', a: 'No. The normal is always at 90° to the mirror, so it tilts with it.' }],
      tip: 'Common mistake: measuring angles from the mirror surface. Say it aloud together: “Always measure from the normal.”'
    },
    blocks: [
      { t: 'sim', id: 's-rays', kind: 'reflection', tab: 'Build the diagram', dock: ['steps', 'i', 'tilt', 'labels'], opts: { state: { step: 1 }, title: 'Build the diagram: incident ray, normal, reflected ray' }, real: 'Cover a comb with black paper so that only one gap stays open. Shine a torch through it along a sheet of white paper. Stand a plane mirror on the paper. Mark the beams with a pencil and draw the normal with a protractor.' },
      { t: 'table', caption: 'Words we use for reflection', head: ['Word', 'Meaning'], rows: [
        ['Incident ray', 'The ray of light that falls on the mirror.'],
        ['Point of incidence (O)', 'The point where the incident ray strikes the mirror.'],
        ['Normal', 'A line drawn at 90° to the mirror at the point of incidence.'],
        ['Reflected ray', 'The ray of light that comes back from the mirror.'],
        ['Angle of incidence (∠i)', 'The angle between the incident ray and the normal.'],
        ['Angle of reflection (∠r)', 'The angle between the reflected ray and the normal.']
      ] },
      { t: 'predict', id: 'p-normal', q: 'A ray makes an angle of 30° with the mirror surface. What is its angle of incidence?',
        options: ['30°', '60°', '90°', '120°'], answer: 1,
        explain: 'We measure from the normal, and the normal is at 90° to the mirror. So ∠i = 90° − 30° = 60°.' }
    ]
  });

  sections.push({
    id: 'laws', num: 4, title: 'Laws of reflection', color: 'amber',
    objectives: ['First law: the angle of incidence is equal to the angle of reflection.', 'Second law: the incident ray, the normal and the reflected ray all lie in the same plane.', 'Both laws hold for all mirrors: plane, concave and convex.'],
    teacher: {
      time: '7 min',
      before: [{ q: 'We draw light as a straight line with an arrow. What do we call this line?', a: 'A ray. It shows the path of light.' },
        { q: 'A thin beam hits a mirror at 30° to the normal. At what angle will it bounce off: 15°, 30° or 60°?', a: 'Let everyone vote with fingers. Do not tell the answer. Let the readings show it.' }],
      during: [{ q: 'Rays and normal: before each step ask, what comes next?', a: 'Mirror → incident ray → normal → reflected ray → the two angles. Always measure from the normal.' },
        { q: 'Record angles: take readings at 20°, 35° and 50°. What do you notice every time?', a: '∠i and ∠r are equal each time.' },
        { q: 'Now send the beam along the normal (0°). Where does it go?', a: '∠i = 0° and ∠r = 0°. It goes straight back along the same path.' },
        { q: 'Bend the paper: why does the reflected beam disappear from it?', a: 'The reflected beam stays in the same plane as the incident beam and the normal. The bent part of the paper is now a different plane.' }],
      after: [{ q: 'The angle of incidence is 40°. What angle does the reflected ray make with the mirror?', a: '50°, because 90° − 40° = 50°.' },
        { q: 'Do the laws of reflection work for a spoon?', a: 'Yes. They are true for every ray at every kind of mirror.' },
        { q: 'In a real experiment the two angles may differ by a degree. Why?', a: 'Small errors in drawing and measuring. Done carefully, they are equal.' }],
      tip: 'Time guide: 2 min for the names, 3 min for the readings, 2 min for the paper. If you have a torch, a comb and a mirror strip, do one real reading first and use the simulation to check it.'
    },
    blocks: [
      { t: 'sim', id: 's-lawrays', kind: 'reflection', tab: 'Rays and normal', dock: ['steps', 'i', 'labels'], opts: { state: { step: 1 }, title: 'Incident ray, normal, reflected ray and the two angles' }, real: 'Cover a comb with black paper so that only one gap stays open. Shine a torch through it along white paper onto a standing plane mirror. You see the incident beam and the reflected beam on the paper.' },
      { t: 'predict', id: 'p-law1', q: 'A thin beam of light hits a plane mirror at 30° to the normal. At what angle to the normal will it bounce off?',
        options: ['15°', '30°', '60°'], answer: 1,
        explain: 'It leaves at 30°. Now record readings at three other angles and compare.' },
      { t: 'sim', id: 's-laws', kind: 'reflection', tab: 'Record angles', dock: ['i', 'record', 'sweep', 'labels'], opts: { record: true, title: 'Is ∠i equal to ∠r?' }, real: 'Use the comb, the torch and the mirror again. Mark the mirror line, both beams and the point O. Take the mirror away, draw the normal and measure both angles. Repeat for three more angles.' },
      { t: 'predict', id: 'p-law2', q: 'The reflected beam falls on a part of the paper that sticks out beyond the table. We bend that part down. Will we still see the beam on it?',
        options: ['Yes, the beam bends with the paper', 'No, the beam disappears from the paper'], answer: 1,
        explain: 'The beam disappears from the bent paper. Light keeps going straight in its own plane.' },
      { t: 'sim', id: 's-law2', kind: 'secondlaw', tab: 'Bend the paper', dock: ['bend', 'jump'], opts: { title: 'Bend the paper' }, real: 'Place stiff chart paper so that one part sticks out over the edge of the table. Send the reflected beam onto that part. Bend the paper down along the edge, then flatten it again.' },
      { t: 'predict', id: 'p-tilt', q: 'The mirror is tilted by 20°. The light still falls along the normal of the tilted mirror. Where does the reflected ray go?',
        options: ['Straight back along the same path', 'Away at 20° to the normal', 'Away at 40° to the normal'], answer: 0,
        explain: 'The normal tilts with the mirror. Along the normal ∠i = 0°, so ∠r = 0° too. The light goes straight back.' },
      { t: 'sim', id: 's-tilt', kind: 'reflection', tab: 'Tilted mirror', dock: ['tilt', 'i', 'labels', 'reset'], opts: { state: { tilt: 20, i: 0 }, title: 'What if the mirror is tilted?' }, real: 'Turn the mirror slowly on the paper while the torch stays still. The reflected beam swings round.' },
      { t: 'law', n: 'First law of reflection', html: 'The angle of incidence is equal to the angle of reflection. &nbsp; <b>∠i = ∠r</b>' },
      { t: 'law', n: 'Second law of reflection', html: 'The incident ray, the normal to the mirror at the point of incidence, and the reflected ray all lie in the same plane.' },
      { t: 'table', caption: 'Words we use for reflection', head: ['Word', 'Meaning'], rows: [
        ['Incident ray', 'The ray that falls on the mirror.'],
        ['Reflected ray', 'The ray that comes back from the mirror.'],
        ['Normal', 'The line at 90° to the mirror at the point of incidence, O.'],
        ['∠i and ∠r', 'The angles of these two rays, measured from the normal.']
      ] },
      { t: 'reveal', title: 'Quick check', items: [
        { q: 'The angle of incidence is 40°. What angle does the reflected ray make with the mirror?', a: '50°. The reflected ray makes 40° with the normal, so 90° − 40° = 50° with the mirror.' },
        { q: 'The angle of incidence is 40°. What is the angle between the incident ray and the reflected ray?', a: '80°. 40° on one side of the normal and 40° on the other side.' },
        { q: 'Light falls on a mirror along the normal. What are ∠i and ∠r?', a: 'Both are 0°. The light goes straight back.' },
        { q: 'A mirror is tilted. A ray falls on it at 20° from its normal. What is the angle of reflection?', a: '20°. The tilt does not matter. Only the angle from the normal counts.' }
      ] }
    ]
  });

  sections.push({
    id: 'plane', num: 5, title: 'Plane mirrors', color: 'teal',
    objectives: ['A plane mirror is a flat mirror.', 'Its image is erect, the same size and laterally inverted.', 'Explain why AMBULANCE is written in mirror writing.'],
    teacher: {
      time: '4 min (extra session)',
      before: [{ q: 'Raise your right hand in front of a mirror. Which hand does your image raise?', a: 'Its left hand. Left and right are swapped.' }],
      during: [{ q: 'Mirror writing: how should we write AMBULANCE so that it reads correctly in a mirror?', a: 'Let someone try on the board, then press “Write it in mirror writing”.' },
        { q: 'Mirror letters: which capital letters will look exactly the same in a mirror?', a: 'A H I M O T U V W X Y. The left half of each letter matches its right half.' }],
      after: [{ q: 'Is a mirror image turned upside down?', a: 'No. Only left and right are swapped. Up and down do not change.' },
        { q: 'Is a steel spoon a plane mirror?', a: 'No. It is curved.' }],
      tip: 'To go further, everyone writes their own name in mirror writing and checks it with a real mirror.'
    },
    blocks: [
      { t: 'widget', id: 'w-lateral', kind: 'lateral', tab: 'Mirror writing' },
      { t: 'widget', id: 'w-letters', kind: 'letters', tab: 'Mirror letters' },
      { t: 'p', html: 'A <b>plane mirror</b> has a flat, smooth, shiny surface. In a diagram we draw it as a straight line. Short slanting lines show the back of the mirror. Light falls on the other, shiny side.' },
      { t: 'cards', items: [
        { title: 'Erect', text: 'The image is the right way up.' },
        { title: 'Same size', text: 'The image is as big as the object.' },
        { title: 'Same distance', text: 'The image is as far behind the mirror as the object is in front.' },
        { title: 'Laterally inverted', text: 'Left and right are swapped.' }
      ] },
      { t: 'note', html: '<b>Good to know.</b> Lateral inversion is seen in all three kinds of mirrors: plane, concave and convex.' }
    ]
  });

  sections.push({
    id: 'planeimage', num: 6, title: 'Image formation by plane mirrors', color: 'teal',
    objectives: ['Use the laws of reflection to find the image in a plane mirror.', 'The image is as far behind the mirror as the object is in front.', 'The image cannot be caught on a screen.'],
    teacher: {
      time: '5 min (extra session)',
      before: [{ q: 'You stand 2 m in front of a mirror. How far behind the mirror does your image seem to be?', a: 'Take guesses. Many say “on the mirror”. The answer is 2 m behind it.' }],
      during: [{ q: 'Move the candle to 30 cm, then to 80 cm. What happens to the image distance each time?', a: 'It is always equal to the object distance.' },
        { q: 'Do the dashed lines show real light?', a: 'No. No light goes behind the mirror. Our eye and brain trace the reflected rays straight back.' }],
      after: [{ q: 'You stand 2 m from a plane mirror. How far is your image from you?', a: '4 m: 2 m to the mirror and 2 m behind it.' },
        { q: 'You walk 1 m closer to the mirror. How much closer does your image come to you?', a: '2 m. You move 1 m and the image moves 1 m.' },
        { q: 'Can you catch this image on a sheet of paper held behind the mirror?', a: 'No. No light reaches that place.' }],
      tip: 'Use “Step by step” for a drawing on paper: ray 1, ray 2, trace back, image. Everyone copies it with a ruler.'
    },
    blocks: [
      { t: 'predict', id: 'p-plane', q: 'A candle stands 20 cm in front of a plane mirror. Where is its image?',
        options: ['On the surface of the mirror', '10 cm behind the mirror', '20 cm behind the mirror', '40 cm behind the mirror'], answer: 2,
        explain: 'The image is as far behind the mirror as the candle is in front: 20 cm.' },
      { t: 'sim', id: 's-plane', kind: 'plane', tab: 'Find the image', real: 'Stand a clear glass sheet upright on graph paper. Put a small object in front of it. Move an identical object behind the glass until it covers the image. Count the squares on both sides.' },
      { t: 'key', items: ['Each ray from the flame is reflected with ∠i = ∠r.', 'The reflected rays spread out as they enter the eye.', 'Traced back in straight lines, they seem to meet behind the mirror. That point is the image.', 'Object distance = image distance. The image is erect and the same size.'] },
      { t: 'reveal', title: 'Quick check', items: [
        { q: 'Riya stands 3 m in front of a plane mirror, then walks 1 m towards it. How far is she now from her image?', a: '4 m. She is 2 m from the mirror and her image is 2 m behind it.' },
        { q: 'Why can we not catch this image on a screen?', a: 'The rays only seem to come from behind the mirror. They do not really meet there.' }
      ] },
      { t: 'enrich', title: 'A virtual image', html: '<p>An image that cannot be caught on a screen is called a <b>virtual image</b>. The image in a plane mirror is always virtual. The topic “Real and virtual images” tells you more.</p>' }
    ]
  });

  sections.push({
    id: 'spherical', num: 7, title: 'Spherical mirrors', color: 'blue',
    objectives: ['A spherical mirror has a reflecting surface that is part of a sphere.', 'Concave: the reflecting surface curves inwards. Convex: it curves outwards.', 'Name a mirror by looking at it from the side.'],
    teacher: {
      time: '4 min',
      before: [{ q: 'Look into a shiny steel spoon. What will your face look like on the inner side? On the outer side?', a: 'Everyone writes a guess first. Inner side, held away: upside down. Outer side: upright and smaller.' }],
      during: [{ q: 'The spoon: which side is like the mirror that showed Meena’s brother upside down?', a: 'The inner, concave side.' },
        { q: 'The spoon: bring the toy very close to the inner side. What changes?', a: 'The image becomes upright and bigger.' },
        { q: 'From the side: the mirrors lie on a table with the shiny side up. How do you know which one is concave?', a: 'It dips in the middle, like a shallow bowl. The convex mirror bulges up in the middle, like a small hill.' },
        { q: 'Part of a sphere: which side must be shiny to make a convex mirror?', a: 'The outer side.' }],
      after: [{ q: 'A shiny steel ball: is it a concave or a convex mirror?', a: 'Convex. Its outer surface bulges out.' },
        { q: 'In the drawing of a mirror, which side is shiny: the side with slanting lines or the side without?', a: 'The side without lines. The lines mark the back.' }],
      tip: 'Memory trick: “concave caves in”. With real spoons, one large shiny spoon for two people is enough. A small spoon must come very close (1 to 2 cm) before the upright, bigger image appears.'
    },
    blocks: [
      { t: 'predict', id: 'p-spoon', q: 'You hold a spoon at arm’s length and look at the inner (hollow) side. How does your face look?',
        options: ['Upright and bigger', 'Upright and smaller', 'Upside down', 'Exactly as in a plane mirror'], answer: 2,
        explain: 'At arm’s length your face is far from the small curved mirror, so the image is upside down.' },
      { t: 'sim', id: 's-spoon', kind: 'curved', tab: 'The spoon', dock: ['type', 'jump', 'sweep'], opts: { simple: true, frame: 'spoon', title: 'The spoon puzzle', hint: 'The inner side of a spoon is a concave mirror. The outer side is a convex mirror. Move the toy close, then far.',
        hide: ['formula', 'f'], state: { d: 60, f: 12, h: 6 } }, real: 'Hold a large shiny spoon in front of your face. Look at the inner side and move the spoon slowly away. Turn it round and do the same with the outer side.' },
      { t: 'sim', id: 's-sidename', kind: 'sidename', tab: 'Name it from the side', real: 'Lay a concave and a convex mirror on a table with the shiny sides up. Bring your eye down to the level of the table and look across them. A shallow steel lid, placed both ways up, works too.' },
      { t: 'sim', id: 's-slice', kind: 'slice', tab: 'Part of a sphere', opts: { title: 'A spherical mirror is like a part of a hollow sphere' }, real: 'Cut an old plastic ball. Look at a piece of it from the inside and from the outside.' },
      { t: 'p', html: 'A shiny spoon acts like a mirror. But it is not flat. On its <b>inner side</b> your face looks upside down. On its <b>outer side</b> your face looks upright but smaller. Special curved mirrors are shaped like a part of a hollow sphere. We call them <b>spherical mirrors</b>.' },
      { t: 'cards', items: [
        { title: 'Concave mirror', text: 'The reflecting surface curves inwards. From the side you see a dip in the middle.' },
        { title: 'Convex mirror', text: 'The reflecting surface curves outwards. From the side you see a bulge in the middle.' }
      ] },
      { t: 'table', caption: 'Telling mirrors apart', head: ['Test', 'Plane', 'Concave', 'Convex'], rows: [
        ['Look from the side', 'Flat', 'A dip in the middle', 'A bulge in the middle'],
        ['Your face, close up', 'Same size, upright', 'Bigger, upright', 'Smaller, upright'],
        ['An object far away', 'Upright', 'Upside down', 'Upright, small']
      ] },
      { t: 'note', html: '<b>A step further.</b> Real spherical mirrors are not cut from glass balls. A flat piece of glass is ground and polished into a curve and then given a thin shiny coating. The coating goes on the back of the glass, and we look at it through the glass. A coating on the outer curved side makes a concave mirror. A coating on the inner curved side makes a convex mirror.' },
      { t: 'reveal', title: 'Quick check', items: [
        { q: 'Without looking at any image, how can you tell a concave mirror from a convex mirror?', a: 'Look at it from the side. The shiny surface of a concave mirror dips in. The shiny surface of a convex mirror bulges out.' },
        { q: 'Is the back of a shiny spoon concave or convex?', a: 'Convex. It bulges outwards.' }
      ] }
    ]
  });

  sections.push({
    id: 'curved', num: 8, title: 'Concave and convex mirrors', color: 'blue',
    objectives: ['Concave mirror: the image can be enlarged, diminished or the same size, erect or inverted. It depends on the distance of the object.', 'Convex mirror: the image is always erect and diminished.', 'All three kinds of mirrors swap left and right.'],
    teacher: {
      time: '6 min',
      before: [{ q: 'A toy starts close to a concave mirror and moves slowly away. What happens to its image? Does it stay upright?', a: 'Collect predictions. Close: upright and big. Farther: it turns upside down, first big, then smaller and smaller.' }],
      during: [{ q: 'Side by side: the same toy stands close to both mirrors. Which image is bigger than the toy? Are both images erect?', a: 'The image in the concave mirror is bigger. The image in the convex mirror is smaller. Both are erect.' },
        { q: 'Concave mirror: find the place where the image turns upside down. What happens just before and just after it?', a: 'Just before, the image is erect and very big. Just after, it is inverted and very big.' },
        { q: 'Concave mirror: keep moving the toy away. What happens to the size now?', a: 'The inverted image keeps getting smaller.' },
        { q: 'Convex mirror: can you make the image bigger than the toy? Upside down?', a: 'No. It is always erect and diminished. It gets smaller when the toy moves away.' }],
      after: [{ q: 'You have three mirrors that look alike. How can you find out which one is plane, concave or convex?', a: 'Bring a finger close. Same size: plane. Bigger: concave. Smaller: convex.' },
        { q: 'A dentist holds a concave mirror very close to a tooth. Why?', a: 'Close to a concave mirror the image is erect and enlarged.' },
        { q: 'In which of the three mirrors are left and right swapped?', a: 'In all three.' }],
      tip: 'Use the words erect, inverted, enlarged and diminished here. “Move slowly” moves the toy for you while you talk. The scene “Ray diagram” with P, F and C is Enrichment. Skip it the first time.'
    },
    blocks: [
      { t: 'predict', id: 'p-curved', q: 'A toy is kept very close to a concave mirror. How does its image look?',
        options: ['Erect and enlarged', 'Erect and diminished', 'Inverted and enlarged', 'Inverted and diminished'], answer: 0,
        explain: 'Very close to a concave mirror, the image is erect and enlarged.' },
      { t: 'sim', id: 's-twomirrors', kind: 'twomirrors', tab: 'Side by side', real: 'Stand a concave and a convex mirror side by side, each held by a wooden block. Put a small toy 3 to 4 cm in front of them. Look at both images. Then move the toy slowly away.' },
      { t: 'predict', id: 'p-flip', q: 'The toy has moved away from the concave mirror, and its image has just turned upside down. We move the toy even farther away. The upside-down image…',
        options: ['gets bigger and bigger', 'gets smaller and smaller', 'turns the right way up again'], answer: 1,
        explain: 'Just after the flip the image is big. Then it keeps getting smaller and stays upside down.' },
      { t: 'sim', id: 's-curved', kind: 'curved', tab: 'Concave: near and far', dock: ['jump', 'sweep', 'type'], opts: { simple: true, title: 'Concave mirror: move the toy near and far', hint: 'Drag the green object towards the mirror and away from it. Watch the image.', hide: ['formula'], state: { type: 'concave', d: 6, f: 15 } }, real: 'Use a shaving or make-up mirror. Look at one finger very close to it. Move the finger slowly away.' },
      { t: 'predict', id: 'p-convex', q: 'Now we use a convex mirror. Can we find a place for the toy where the image is upside down?',
        options: ['Yes, very close to the mirror', 'Yes, very far from the mirror', 'No, nowhere'], answer: 2,
        explain: 'The image in a convex mirror is always erect and diminished.' },
      { t: 'sim', id: 's-convex', kind: 'curved', tab: 'Convex: near and far', dock: ['jump', 'sweep', 'type'], opts: { simple: true, title: 'Convex mirror: move the toy near and far', hint: 'Drag the green object towards the mirror and away from it. Watch the image.', hide: ['formula'], state: { type: 'convex', d: 6, f: 15 } }, real: 'Use the outer side of a large spoon, a steel ball or the side mirror of a parked scooter.' },
      { t: 'sim', id: 's-curvedrays', kind: 'curved', tab: 'Ray diagram', enrich: true, dock: ['type', 'jump', 'steps', 'rays'], opts: { enrich: true, title: 'Ray diagram', state: { d: 40, f: 15, h: 5 } }, real: 'Draw it on squared paper: axis, mirror, P, F, C and the object. Use a ruler and any two rays.' },
      { t: 'table', caption: 'Images in mirrors, in words', head: ['', 'Plane mirror', 'Concave mirror', 'Convex mirror'], rows: [
        ['Object close to the mirror', 'Erect, same size', 'Erect, enlarged', 'Erect, diminished'],
        ['Object moved away', 'Erect, same size', 'Becomes inverted; enlarged at first, then smaller', 'Stays erect; becomes smaller'],
        ['Lateral inversion', 'Yes', 'Yes', 'Yes']
      ] },
      { t: 'reveal', title: 'Quick check', items: [
        { q: 'A woman walks towards a large convex mirror. What happens to her image?', a: 'It stays erect and grows. It is always smaller than she is.' },
        { q: 'You see an upside-down tree in a mirror. Which mirror is it?', a: 'A concave mirror. A plane or a convex mirror never shows an upside-down image.' }
      ] },
      { t: 'enrich', title: 'Terms for spherical mirrors', html: '<ul><li><b>Pole (P)</b>: the centre of the reflecting surface. It lies on the mirror.</li><li><b>Centre of curvature (C)</b>: the centre of the sphere of which the mirror is a part.</li><li><b>Radius of curvature (R)</b>: the distance PC.</li><li><b>Principal axis</b>: the straight line through P and C.</li><li><b>Principal focus (F)</b>: rays parallel to the principal axis meet at F after reflection from a concave mirror. For a convex mirror they seem to come from F.</li><li><b>Focal length (f)</b>: the distance PF. For a small mirror, <b>R = 2f</b>.</li></ul>' },
      { t: 'enrich', title: 'Four rays for a ray diagram', html: '<p>Any two of these rays are enough to find the image in a concave mirror.</p><ul><li><b>Ray 1 (red)</b>: parallel to the principal axis. After reflection it passes through F.</li><li><b>Ray 2 (blue)</b>: through F. After reflection it is parallel to the principal axis.</li><li><b>Ray 3 (brown)</b>: through C. It comes straight back along the same path.</li><li><b>Ray 4 (green)</b>: to the pole P. It leaves at an equal angle on the other side of the axis.</li></ul><p>For a convex mirror, F and C are behind the mirror. The rays only aim at these points or seem to come from them.</p>' },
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
      time: '5 min',
      before: [{ q: 'Parallel beams fall on a plane, a concave and a convex mirror. After reflection, will they stay parallel, come together or spread out?', a: 'Vote for each mirror. Plane: parallel. Concave: come together. Convex: spread out.' }],
      during: [{ q: 'Plane mirror: the beams arrive at a slant. What happens to them?', a: 'They change direction, but they stay parallel to each other.' },
        { q: 'Does each beam still obey ∠i = ∠r on the curved mirrors?', a: 'Yes. The surface faces a slightly different way at each point. That sends the beams in different directions.' },
        { q: 'Bright spot: move the paper. Where is the patch of light smallest?', a: 'At one distance only: where the beams meet. In sunlight that spot gets very hot.' }],
      after: [{ q: 'Which mirror converges light? Which mirror diverges light?', a: 'Concave converges. Convex diverges.' },
        { q: 'Can a convex mirror burn paper with sunlight?', a: 'No. Its reflected rays spread out and never meet.' }],
      tip: 'Show the plane mirror first, then the concave and the convex mirror. The real sunlight activity is done outdoors by an adult, with water or sand ready. In the 40-minute lesson the simulation is enough.'
    },
    blocks: [
      { t: 'predict', id: 'p-beams', q: 'Parallel beams of light fall on three mirrors, one after another. Which mirror brings the beams together?',
        options: ['Plane mirror', 'Concave mirror', 'Convex mirror'], answer: 1,
        explain: 'A concave mirror converges light. Now watch all three mirrors.' },
      { t: 'sim', id: 's-beams', kind: 'beams', tab: 'Three mirrors', dock: ['device', 'labels', 'reset'], opts: { family: 'mirror', title: 'Parallel beams on three mirrors', hint: 'Choose a mirror. Each beam is traced with the law of reflection at the exact point where it lands.', state: { device: 'plane', slant: 25 } }, real: 'Leave many gaps of the comb open, so that the torch gives several parallel beams along white paper. Stand a plane, a concave and a convex mirror in the beams, one by one.' },
      { t: 'sim', id: 's-sun', kind: 'beams', tab: 'Find the bright spot', dock: ['device', 'sx', 'sweep'], opts: { family: 'mirror', paper: true, title: 'Find the bright spot', hint: 'Drag the paper towards the mirror and away from it. Find the place where the patch of light is smallest.', hide: ['source', 'bx'], state: { sx: 60 } },
        safety: SUN_MIRROR, real: 'An adult holds a concave mirror with its shiny side towards the Sun and sends the light onto a sheet of thin paper. Move the paper until the spot is small and bright. Tilt the mirror a little, so that the paper does not block the sunlight.' },
      { t: 'sim', id: 's-focus', kind: 'beams', tab: 'The focus', enrich: true, dock: ['device', 'R', 'points', 'reset'], opts: { family: 'mirror', enrich: true, title: 'The focus of a mirror', hint: 'Make the mirror more or less curved. Watch the point F.', state: { device: 'concave', points: true } }, real: 'Catch the light of a far-away window or tree on paper with a concave mirror. The distance from the mirror to the sharp picture is close to the focal length.' },
      { t: 'key', items: ['Plane mirror: the reflected beams stay parallel.', 'Concave mirror: the reflected beams converge (come closer).', 'Convex mirror: the reflected beams diverge (spread out).', 'Every single ray still obeys both laws of reflection.'] },
      { t: 'h', text: 'A concave mirror can concentrate sunlight' },
      { t: 'p', html: 'Rays from the Sun are almost parallel. A concave mirror brings them to one small, bright spot. The spot becomes hot enough to burn paper.' },
      { t: 'cards', items: [
        { title: 'Solar concentrator', text: 'A device that collects sunlight into a small area with mirrors or lenses. The heat can turn a liquid into steam. The steam can make electricity or cook food for many people.' },
        { title: 'Solar cooker', text: 'Mirrors send sunlight onto a dark pot. The food cooks without gas or wood.' },
        { title: 'Solar furnace', text: 'Many large mirrors heat one spot. It can get hot enough to melt steel.' }
      ] },
      { t: 'enrich', title: 'The focus', html: '<p>The point where rays parallel to the principal axis meet after reflection is the <b>principal focus F</b> of the concave mirror. Its distance from the mirror is the focal length. For a convex mirror the rays only seem to come from F, behind the mirror. Rays far from the axis meet a little closer to a real spherical mirror. That is why mirrors in ray diagrams are kept small.</p>' }
    ]
  });

  sections.push({
    id: 'lenses', num: 10, title: 'Convex and concave lenses', color: 'violet',
    objectives: ['A lens is a piece of transparent material with curved surfaces.', 'Convex lens: thicker in the middle. Concave lens: thicker at the edges.', 'A convex lens converges light. A concave lens diverges light.'],
    teacher: {
      time: '5 min',
      before: [{ q: 'We put a drop of water on an oiled plastic strip and hold it over printed text. Will the letters look bigger, smaller or the same?', a: 'Take guesses. The answer is bigger. The curved drop acts like a tiny lens.' }],
      during: [{ q: 'Water drop: is the top of the drop flat, curved inwards or curved outwards?', a: 'Curved outwards. That is why it changes the size of the letters.' },
        { q: 'Beams through glass: what happens in the flat plate, the convex lens and the concave lens?', a: 'Plate: straight through. Convex: converge. Concave: diverge.' },
        { q: 'Towards which part of the lens does each beam bend: the thick part or the thin part?', a: 'Towards the thicker part. That is an easy rule for both lenses.' },
        { q: 'Pencil in water: how does the part behind the water look?', a: 'Cut at the water line, and thicker. The glass with water has a curved surface, so it acts like a lens.' }],
      after: [{ q: 'A lens is thin at the centre and thick at the edges. Name it.', a: 'A concave lens.' },
        { q: 'How is a lens different from a mirror?', a: 'Light passes through a lens. We see things through a lens, but in a mirror.' },
        { q: 'Which lens can burn paper in sunlight? Why not the other?', a: 'A convex lens: it converges sunlight to a spot. A concave lens spreads the light.' }],
      tip: 'In the 40-minute lesson show the water drop and the beams. The other scenes are for an extra session. “Light bends” with angles is Enrichment.'
    },
    blocks: [
      { t: 'predict', id: 'p-drop', q: 'A round drop of water lies on a clear plastic strip above some printed words. How do the letters under the drop look?',
        options: ['Bigger', 'Smaller', 'The same as before'], answer: 0,
        explain: 'The top of the drop is curved outwards. It works like a small convex lens and makes the letters look bigger.' },
      { t: 'sim', id: 's-waterdrop', kind: 'waterdrop', tab: 'Water drop', real: 'Rub a little oil or wax on a clear plastic ruler. Put one small drop of water on that spot. Hold the ruler just above printed text and look down through the drop.' },
      { t: 'predict', id: 'p-lensbeam', q: 'Parallel beams of light pass through three pieces of glass. Which one spreads the beams out?',
        options: ['The thin flat plate', 'The convex lens', 'The concave lens'], answer: 2,
        explain: 'A concave lens diverges light. A convex lens converges it. A thin flat plate lets it pass straight through.' },
      { t: 'sim', id: 's-lensbeams', kind: 'beams', tab: 'Beams through glass', dock: ['device', 'labels', 'reset'], opts: { family: 'lens', title: 'Parallel beams through glass', hint: 'Each beam is traced through the real shape of the lens: it bends when it enters the glass and again when it leaves.', state: { device: 'plate' } }, real: 'Place two books side by side with a small gap. Fix the glass plate or the lens upright in the gap. Put white paper on both books. Send parallel beams from the torch and the comb through the glass.' },
      { t: 'sim', id: 's-lenssun', kind: 'beams', tab: 'Lens and sunlight', dock: ['device', 'sx', 'sweep'], opts: { family: 'lens', paper: true, title: 'Can a lens burn paper?', hint: 'Drag the paper. Find the smallest, brightest spot. Then try the concave lens.', hide: ['source', 'bx'], state: { sx: 80 } },
        safety: SUN_LENS, real: 'An adult holds a magnifying glass between the Sun and a sheet of paper on the ground. Move the lens up and down until the spot is as small as possible.' },
      { t: 'predict', id: 'p-tumbler', q: 'A straight pencil stands behind a glass tumbler. We fill the tumbler halfway with water. How does the pencil look now?',
        options: ['Just as before', 'Cut at the water line: the lower part looks thicker', 'The lower part cannot be seen'], answer: 1,
        explain: 'The pencil is still straight. The tumbler with water has a curved surface. It works like a lens and changes how the lower part looks.' },
      { t: 'sim', id: 's-tumbler', kind: 'tumbler', tab: 'Pencil in water', opts: { state: { place: 'behind' } }, real: 'Stand a pencil behind a clear glass tumbler. Pour in water up to the middle. Look from the front, then move your head to the left and right.' },
      { t: 'sim', id: 's-refraction', kind: 'refraction', tab: 'Light bends', enrich: true, real: 'Put a coin in a bowl. Step back until the edge just hides it. Ask a friend to pour in water slowly. The coin comes into view.' },
      { t: 'p', html: 'Through a flat window pane, things look the same size. Through a transparent material with a <b>curved</b> surface, they look different. A drop of water makes the letters under it look bigger. A <b>lens</b> is a piece of transparent material, usually glass or plastic, with curved surfaces.' },
      { t: 'cards', items: [
        { title: 'Convex lens', text: 'Thicker in the middle than at the edges. It is also called a converging lens. A magnifying glass is a convex lens.' },
        { title: 'Concave lens', text: 'Thicker at the edges than in the middle. It is also called a diverging lens.' },
        { title: 'Lens or mirror?', text: 'A mirror sends light back. A lens lets light pass through. We see things through a lens.' }
      ] },
      { t: 'reveal', title: 'Quick check', items: [
        { q: 'Can a convex lens burn paper in sunlight, like a concave mirror?', a: 'Yes. Both converge light to a small, hot spot.' },
        { q: 'Why does a pencil behind a tumbler of water look different?', a: 'Light changes its direction when it passes through the water and the curved glass. The tumbler acts like a lens. The pencil itself has not changed.' }
      ] },
      { t: 'enrich', title: 'Why does a lens bend light? Refraction', html: '<p>Light travels at different speeds in different materials. When it passes at a slant from air into glass or water, it changes direction. This bending is called <b>refraction</b>. A ray that enters along the normal does not bend. Refraction also makes a pool look less deep than it is.</p>' }
    ]
  });

  sections.push({
    id: 'lensimage', num: 11, title: 'Image formation by lenses', color: 'violet',
    objectives: ['Convex lens: an object close to it looks erect and enlarged. Farther away it looks inverted, first enlarged, then diminished.', 'Concave lens: the image is always erect and diminished.', 'A flat glass plate does not change the size.'],
    teacher: {
      time: '5 min',
      before: [{ q: 'We look at a toy through a convex lens and move the toy farther away. What will happen to what we see?', a: 'Close: erect and enlarged. Farther: inverted, first enlarged, then smaller.' }],
      during: [{ q: 'Three glasses: the same object is at the same distance behind each glass. Which one is the convex lens? How do you know?', a: 'The one that makes the object look bigger. The concave lens makes it look smaller. The flat glass changes nothing.' },
        { q: 'Convex lens: move the object away. When does it turn upside down?', a: 'At one certain distance. After that the image stays inverted and gets smaller.' },
        { q: 'Which mirror behaves just like this convex lens?', a: 'The concave mirror. Both converge light.' },
        { q: 'Switch to the concave lens. Can you get an inverted image?', a: 'No. The image is always erect and diminished, like the image in a convex mirror.' }],
      after: [{ q: 'You lift a magnifying glass away from the page. The print gets bigger, then blurred, then upside down. Which lens is it?', a: 'A convex lens. Only a convex lens can show things upside down.' },
        { q: 'Which lens always forms an erect, smaller image?', a: 'A concave lens.' }],
      tip: 'Compare mirrors and lenses in one sentence: concave mirror and convex lens converge, convex mirror and concave lens diverge. The scene “Ray diagram” is Enrichment.'
    },
    blocks: [
      { t: 'sim', id: 's-threeglass', kind: 'threeglass', tab: 'Three glasses', real: 'Place a pen cap behind a flat piece of clear plastic, then behind a convex lens, then behind a concave lens. Keep the same small distance each time.' },
      { t: 'predict', id: 'p-lens', q: 'A small object stands far behind a convex lens. You look at it through the lens. How does it look?',
        options: ['Erect and enlarged', 'Erect and diminished', 'Inverted', 'It cannot be seen'], answer: 2,
        explain: 'Far from a convex lens the object appears inverted. Close to the lens it appears erect and enlarged.' },
      { t: 'sim', id: 's-lens', kind: 'lens', tab: 'Lens: near and far', dock: ['type', 'jump', 'sweep'], opts: { simple: true, title: 'Looking through a lens: near and far', hide: ['formula'], state: { type: 'convex', d: 6, f: 15 } }, real: 'Fix a magnifying glass upright. Put a small toy just behind it and look through the lens from the other side at arm’s length. Move the toy slowly away from the lens.' },
      { t: 'sim', id: 's-lensrays', kind: 'lens', tab: 'Ray diagram', enrich: true, dock: ['type', 'jump', 'steps', 'rays'], opts: { enrich: true, title: 'Ray diagram', state: { d: 35, f: 15 } }, real: 'Draw it on squared paper: axis, lens, O, F₁, F₂ and the object. Use a ruler and two rays.' },
      { t: 'table', caption: 'Images through lenses, in words', head: ['', 'Convex lens', 'Concave lens'], rows: [
        ['Object close to the lens', 'Erect, enlarged', 'Erect, diminished'],
        ['Object moved away', 'Becomes inverted; enlarged at first, then smaller', 'Stays erect and diminished; its size changes'],
        ['What it does to light', 'Converges', 'Diverges']
      ] },
      { t: 'reveal', title: 'Quick check', items: [
        { q: 'Hold a magnifying glass close to a page. Then move it slowly away. What do you notice?', a: 'Close to the page the letters are erect and bigger. Then they become blurred. Farther away they are upside down.' },
        { q: 'A flat glass, a convex lens and a concave lens stand in front of the same pen cap. How do you tell them apart?', a: 'The cap looks the same size through the flat glass, bigger through the convex lens and smaller through the concave lens.' }
      ] },
      { t: 'enrich', title: 'Terms for lenses', html: '<ul><li><b>Optical centre (O)</b>: the centre of the lens. A ray through O goes straight on.</li><li><b>Principal axis</b>: the line through O at 90° to the lens.</li><li><b>Principal focus</b>: a lens has two, F₁ and F₂, one on each side.</li><li><b>Focal length (f)</b>: the distance from O to F.</li></ul>' },
      { t: 'enrich', title: 'Three rays for a ray diagram', html: '<p>Any two of these rays are enough to find the image formed by a convex lens.</p><ul><li><b>Ray 1 (red)</b>: parallel to the principal axis. After the lens it passes through F₂.</li><li><b>Ray 2 (blue)</b>: through the optical centre O. It goes straight on.</li><li><b>Ray 3 (brown)</b>: through F₁. After the lens it is parallel to the principal axis.</li></ul><p>With a concave lens, Ray 1 seems to come from F₁, and Ray 3 is aimed at F₂.</p>' },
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
    id: 'realvirtual', num: 12, title: 'Real and virtual images', color: 'indigo', enrich: true,
    objectives: ['Enrichment: a real image can be caught on a screen. A virtual image cannot.', 'Enrichment: describe any image with four questions: real or virtual, erect or inverted, size, position.'],
    teacher: {
      time: '4 min (extra session)',
      before: [{ q: 'Can the image in a plane mirror be caught on a sheet of paper held behind the mirror?', a: 'No. Nothing appears on the paper. The image is virtual.' }],
      during: [{ q: 'Move the screen. Why is the picture sharp at one distance only?', a: 'The rays from each point of the candle meet at one distance only. Nearer or farther, they are spread over a patch.' },
        { q: 'Now bring the candle very close to the lens. Can you find any place for the screen?', a: 'No. The rays spread out after the lens. The image is virtual.' }],
      after: [{ q: 'Is the picture on a cinema screen real or virtual?', a: 'Real. It is formed on the screen.' },
        { q: 'The bright spot of the Sun on paper, made by a concave mirror: real or virtual?', a: 'Real. It is caught on the paper.' }],
      tip: 'The words “real” and “virtual” are Enrichment. The main lesson uses only erect, inverted, enlarged and diminished. The screen test is the simplest way to tell real from virtual.'
    },
    blocks: [
      { t: 'predict', id: 'p-screen', q: 'A candle is placed very close to a convex lens (closer than its focal length). Can its image be caught on a screen?',
        options: ['Yes, if the screen is far enough', 'No, at no position of the screen', 'Yes, but only in a dark room'], answer: 1,
        explain: 'So close, the rays spread out after the lens and never meet. The image is virtual.' },
      { t: 'sim', id: 's-screen', kind: 'screen', tab: 'The screen test', enrich: true, opts: { enrich: true }, real: 'In a dim room, hold a magnifying glass between a bright window and a white wall. Move it until a small upside-down window appears on the wall.' },
      { t: 'widget', id: 'w-realvirtual', kind: 'sorter', tab: 'Real or virtual', enrich: true, cfg: {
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
      { t: 'enrichbanner', html: 'So far we described images as erect or inverted, enlarged or diminished. The words <b>real</b> and <b>virtual</b> go a step further.' },
      { t: 'table', caption: 'Two kinds of image', head: ['', 'Real image', 'Virtual image'], rows: [
        ['Light rays', 'really meet at the image', 'only seem to come from the image'],
        ['On a screen?', 'Yes', 'No'],
        ['Orientation (single mirror or lens)', 'Inverted', 'Erect'],
        ['Example', 'The Sun’s bright spot on paper; a cinema picture', 'Your image in a plane mirror; print seen through a magnifying glass']
      ] },
      { t: 'key', items: ['<b>Nature</b>: real or virtual?', '<b>Orientation</b>: erect or inverted?', '<b>Size</b>: enlarged, same size or diminished?', '<b>Position</b>: where is it, and how far?'] }
    ]
  });

  sections.push({
    id: 'apps', num: 13, title: 'Applications of mirrors and lenses', color: 'pink',
    objectives: ['Name the mirror or lens used in common devices.', 'Give the reason: which property of the image or of the light is useful?'],
    teacher: {
      time: '2 min; 10 min more for all cards and scenes',
      before: [{ q: 'Name one thing at home that uses a mirror and one that uses a lens.', a: 'Dressing mirror, spoon, scooter mirror; spectacles, magnifying glass, phone camera.' }],
      during: [{ q: 'Side mirror: how many cars does the driver see in each mirror?', a: 'Many more in the convex mirror. It shows a wider area of the road.' },
        { q: 'For each device card ask two questions before you tap it: Which mirror or lens? Why that one?', a: 'Good answers use the words erect, inverted, enlarged, diminished, wide view, converge, diverge.' },
        { q: 'Torch: what happens to the beam if the bulb slips away from its place?', a: 'The beam is no longer parallel. It spreads and gets weaker.' }],
      after: [{ q: 'Why does a plane mirror not need the warning “Objects in mirror are closer than they appear”?', a: 'It gives same-size images, so distances look right. A convex mirror makes everything smaller, so it looks farther away.' },
        { q: 'Why is a concave mirror not used as a side mirror?', a: 'Vehicles far away would look upside down.' },
        { q: 'Why is there a curved line on some reading glasses?', a: 'Two lenses are joined there: the upper part for far things, the lower part for reading.' }],
      tip: 'Accuracy note: in many cars the mirror inside, on the windscreen, is a plane mirror. The side mirrors outside are convex. In the 40-minute lesson choose the side mirror and two or three cards.'
    },
    blocks: [
      { t: 'predict', id: 'p-fov', q: 'A plane mirror and a convex mirror have the same size. In which one can the driver see more of the road behind?',
        options: ['The plane mirror', 'The convex mirror', 'Both show the same'], answer: 1,
        explain: 'The convex mirror shows a much wider area. Count the cars.' },
      { t: 'sim', id: 's-fov', kind: 'fov', tab: 'Side mirror', real: 'Hold up a small plane mirror and count the people you can see behind you. Do the same with a convex mirror of the same size or the outer side of a large spoon.' },
      { t: 'sim', id: 's-torch', kind: 'beams', tab: 'Torch', enrich: true, dock: ['bx', 'labels', 'reset'], opts: { family: 'mirror', allowBulb: true, source: 'bulb', title: 'The torch: where must the bulb be?', enrich: true, hint: 'Drag the bulb along the axis. Watch the spread of the beam. F marks the focus of the concave reflector.', state: { bx: 14, R: 50, n: 7, width: 12 }, hide: ['paper', 'sx', 'device', 'source', 'slant', 'points'] }, real: 'Some old torches have a head that turns. Turn it and watch the bright patch on a wall become smaller and larger.' },
      { t: 'sim', id: 's-periscope', kind: 'periscope', tab: 'Periscope', enrich: true, opts: { enrich: true }, real: 'Fix two small plane mirrors in a long cardboard box, both tilted at 45° and facing each other. Cut one window at the top and one at the bottom, on opposite sides.' },
      { t: 'p', html: 'For every device ask two questions. <b>Which mirror or lens is it?</b> <b>Why that one?</b> Tap a card to check.' },
      { t: 'apps', id: 'a-cards', items: [
        { name: 'Side mirror of a vehicle', icon: '🚗', uses: 'Convex mirror', why: 'It always forms an erect image, smaller than the vehicles, of a much wider area of the road behind.' },
        { name: 'Mirror at a sharp road bend', icon: '🛣️', uses: 'Convex mirror', why: 'Drivers from both sides can see the other side, so collisions are prevented.' },
        { name: 'Watching mirror in a big store', icon: '🏬', uses: 'Convex mirror', why: 'One mirror shows a large area, which helps to stop theft.' },
        { name: 'Reflector of a torch or headlight', icon: '🔦', uses: 'Concave mirror', why: 'With the bulb at the right place, the reflector sends out a strong beam.' },
        { name: 'Dentist’s mirror', icon: '🦷', uses: 'Concave mirror', why: 'Held close to a tooth, it gives an enlarged, erect view of the tooth.' },
        { name: 'Solar cooker and solar furnace', icon: '☀️', uses: 'Concave mirror, or many mirrors together', why: 'They concentrate sunlight into a small area to produce heat.' },
        { name: 'Large telescope', icon: '🔭', uses: 'Large concave mirror', why: 'A big concave mirror collects the faint light of stars. Some smaller telescopes use lenses.' },
        { name: 'Magnifying glass', icon: '🔍', uses: 'Convex lens', why: 'Held close to small print, it makes the letters appear erect and bigger.' },
        { name: 'Microscope', icon: '🔬', uses: 'Convex lenses', why: 'Two or more lenses work together and make very tiny things look large.' },
        { name: 'Camera', icon: '📷', uses: 'Convex lens', why: 'It forms a small picture of the scene inside the camera or phone.' },
        { name: 'Our eye', icon: '👁️', uses: 'Convex lens', why: 'The lens in our eye can change its shape. So we can read a book and also see something far away.' },
        { name: 'Eyeglasses', icon: '👓', uses: 'Convex or concave lenses', why: 'Lenses help the eye to see clearly. Some people need convex lenses, others concave lenses.' },
        { name: 'Dressing mirror', icon: '🪞', uses: 'Plane mirror', why: 'It shows an erect image of the same size.' },
        { name: 'Periscope', icon: '🌊', uses: 'Two plane mirrors', why: 'Each mirror turns the light through 90°, so we can see over a wall or above water.', src: 'Enrichment' }
      ] },
      { t: 'h', text: 'Two puzzles from everyday life' },
      { t: 'note', html: '<b>“Objects in mirror are closer than they appear.”</b> A side mirror is convex, so every image in it is smaller. Smaller things look farther away. So a vehicle seen in the mirror is really closer than it looks. The warning tells the driver to take care.' },
      { t: 'note', html: '<b>Why is there a curved line on some reading glasses?</b> Each side of these glasses is two lenses in one. The upper part is for seeing far things. The lower part is for reading and other near things. The curved line is the edge where the two lenses meet.' },
      { t: 'reveal', title: 'Quick check', items: [
        { q: 'What do a solar cooker and a torch reflector have in common?', a: 'Both use a concave mirror. The cooker brings light together at one place. The torch sends the light of a small bulb out as a strong beam.' },
        { q: 'Why can one convex mirror near the ceiling watch a whole shop?', a: 'It bulges outwards, so it shows a very wide area. All images are erect and small.' }
      ] },
      { t: 'h', text: 'Projects to try' },
      { t: 'cards', items: [
        { title: 'Ask a doctor', text: 'Visit a dentist or an ear, nose and throat doctor with an adult. Ask to see the mirrors used to look at teeth, ears, nose and throat. Is each mirror plane, concave or convex? How do you know?' },
        { title: 'Design a solar cooker', text: 'Plan a cooker for your home. Draw it, list what you need, work out the cost, and explain where the light goes. Shiny foil on a curved or folded card can be the mirror.' },
        { title: 'Mirror hunt', text: 'Look for curved mirrors and lenses on your way through town. Make a table: place, mirror or lens, reason.' }
      ] },
      { t: 'safety', html: '<b>Safety for the solar cooker.</b> Build and use it only with an adult. The bright spot can burn skin and damage eyes. Never look into the mirrors when the Sun shines on them. Use thick gloves for the pot. Cover the mirrors or turn them away from the Sun when you stop.' },
      { t: 'note', html: '<b>Our scientific heritage.</b> More than 800 years ago, in the time of the mathematician Bhāskara II, astronomers used shallow bowls of water as mirrors. They looked at the reflected images of stars and planets through tubes set at suitable angles. In this way they measured where the stars and planets were in the sky. Their writings do not mention the laws of reflection. But their tools and methods suggest that they knew how to use them.' }
    ]
  });

  sections.push({
    id: 'labs', num: 14, title: 'Interactive experiments', color: 'green',
    objectives: ['Work like a scientist: ask, predict, do, observe, conclude.', 'Complete five virtual experiments.'],
    teacher: {
      time: 'One extra session, or to try at home',
      before: [{ q: 'A good scientist changes only one thing at a time. In Experiment 1, what is the one thing we change?', a: 'The angle of incidence.' }],
      during: [{ q: 'Was your prediction correct? If not, what did you learn?', a: 'A wrong prediction teaches something too. Compare prediction and observation each time.' }],
      after: [{ q: 'Which experiment surprised you the most?', a: 'Open question. Idea for home: write one lab report (aim, materials, steps, observation, conclusion).' }],
      tip: 'Each goal is ticked when it is reached. The conclusion appears when every box is ticked.'
    },
    blocks: [
      { t: 'p', html: 'Every experiment has the same steps: <b>Predict → Do → Observe → Conclude</b>. Always predict first. The checklist ticks itself as you work.' },
      { t: 'safety', html: '<b>Safety for the real activities.</b> Never look at the Sun, directly or in a mirror or through a lens. Never shine light at anyone’s eyes. Hold mirrors and lenses by their edges. Burning-paper demonstrations are done only by an adult.' },
      { t: 'labs' }
    ]
  });

  sections.push({
    id: 'quiz', num: 15, title: 'Practice questions and assessment', color: 'navy',
    objectives: ['Check what you have learned with five kinds of questions.', 'Get feedback at once and a final score.'],
    teacher: {
      time: '4 min for the exit quiz; 15 to 20 min for the full assessment',
      before: [{ q: 'Which goal from the start of the lesson can you now tick off?', a: 'Go back to the goals on the first page.' }],
      during: [{ q: 'Exit quiz: who thinks it is the first answer? The second? Show 1, 2, 3 or 4 fingers.', a: 'Tap the answer most people chose. Read the feedback aloud.' }],
      after: [{ q: 'Exit ticket 3–2–1: three things I learned, two places mirrors or lenses are used, one question I still have.', a: 'Collect the slips. Use the “one question” to plan the next lesson.' }],
      tip: 'The exit quiz uses only the core ideas. The full assessment mixes multiple choice, diagrams and pictures, image predictions, matching and application questions. Every new try brings freshly mixed questions.'
    },
    blocks: [{ t: 'quiz' }]
  });

  /* ------------------------------------------------------------------ experiments
   * Every goal has a test(state, sim). It is false in the starting state, so a goal is ticked only by the visitor. */
  function mirrorIs(st, sim, erect, size) { var q = sim.cfg.calc(st).d; return st.type === 'concave' && !q.atInfinity && q.erect === erect && q.size === size; }
  function lensIs(st, sim, erect, size) { var q = sim.cfg.calc(st).d; return st.type === 'convex' && !q.atInfinity && q.erect === erect && q.size === size; }
  var labs = [
    {
      id: 'lab1', title: 'Experiment 1: the first law of reflection',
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
      think: [{ q: 'Why should we measure the angles from the normal and not from the mirror?', a: 'It also works for curved mirrors. Their surface turns from point to point, but every point has its own normal.' }]
    },
    {
      id: 'lab2', title: 'Experiment 2: your image in a plane mirror',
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
      id: 'lab3', title: 'Experiment 3: images in curved mirrors',
      aim: 'To see how the image changes when an object is moved away from a concave and a convex mirror.',
      need: 'A concave mirror, a convex mirror, a small toy.',
      predict: { q: 'A toy starts very close to a concave mirror. We move it slowly away. Its image…', options: ['stays erect and gets smaller', 'becomes inverted', 'does not change'], answer: 1, explain: 'Move the toy and watch for the flip.' },
      sim: { kind: 'curved', opts: { simple: true, title: 'Move the toy; then change the mirror', hide: ['formula'], state: { type: 'concave', d: 30, f: 15 } } },
      goals: [
        { text: 'Concave mirror: get an erect, enlarged image.', test: function (st, sim) { return mirrorIs(st, sim, true, 'enlarged'); } },
        { text: 'Concave mirror: get an inverted, enlarged image.', test: function (st, sim) { return mirrorIs(st, sim, false, 'enlarged'); } },
        { text: 'Concave mirror: get an inverted, diminished image.', test: function (st, sim) { return mirrorIs(st, sim, false, 'diminished'); } },
        { text: 'Convex mirror: bring the toy very close (12 cm or less) and look at the image.', test: function (st) { return st.type === 'convex' && st.d <= 12; } },
        { text: 'Convex mirror: move the toy far away (50 cm or more) and look again.', test: function (st) { return st.type === 'convex' && st.d >= 50; } }
      ],
      conclusion: 'Concave mirror: close up the image is erect and enlarged. Farther away it becomes inverted, enlarged at first and then smaller. Convex mirror: the image is always erect and diminished.',
      think: [{ q: 'How can you tell a concave mirror from a convex mirror without touching them?', a: 'Look at your face close up: bigger means concave, smaller means convex. A far object looks upside down only in the concave mirror.' }]
    },
    {
      id: 'lab4', title: 'Experiment 4: collecting sunlight',
      aim: 'To show that a concave mirror brings parallel rays of sunlight to one spot.',
      need: 'A concave mirror, thin paper, a metre scale. Outdoors, with an adult.',
      predict: { q: 'We move the paper towards the mirror, starting far away. The patch of light on it will…', options: ['keep getting smaller', 'get smaller, then bigger again', 'stay the same size'], answer: 1, explain: 'There is one best distance. Find it.' },
      sim: { kind: 'beams', opts: { family: 'mirror', paper: true, title: 'Find the smallest, brightest spot', hide: ['source', 'bx'], state: { sx: 60 } } },
      goals: [
        { text: 'Concave mirror: make the bright patch less than 1 cm wide.', test: function (st, sim) { var q = sim.cfg.geom(st); return st.device === 'concave' && st.paper && q.spotCm != null && q.spotCm < 1; } },
        { text: 'Concave mirror: move the paper closer than the bright spot, until the patch is more than 5 cm wide again.', test: function (st, sim) { var q = sim.cfg.geom(st); return st.device === 'concave' && st.paper && st.sx < st.R / 2 && q.spotCm != null && q.spotCm > 5; } },
        { text: 'Convex mirror: bring the paper close (20 cm or less). Is there a small spot?', test: function (st) { return st.device === 'convex' && st.paper && st.sx <= 20; } }
      ],
      conclusion: 'A concave mirror converges sunlight to a small, bright, hot spot. The spot forms at one distance only. A convex mirror spreads the light, so it cannot make a bright spot.',
      think: [{ q: 'Why does the paper start to burn at that spot?', a: 'All the sunlight that falls on the mirror is collected on a tiny area, which produces a lot of heat.' }, { q: 'Name two devices that use this idea.', a: 'A solar cooker and a solar furnace.' }]
    },
    {
      id: 'lab5', title: 'Experiment 5: looking through lenses',
      aim: 'To see how an object appears through a convex lens and a concave lens at different distances.',
      need: 'A convex lens, a concave lens, a lens holder, a small object.',
      predict: { q: 'Through a concave lens, a toy held at any distance looks…', options: ['erect and enlarged', 'erect and diminished', 'inverted'], answer: 1, explain: 'Check near and far.' },
      sim: { kind: 'lens', opts: { simple: true, title: 'Move the toy; then change the lens', hide: ['formula'], state: { type: 'convex', d: 30, f: 15 } } },
      goals: [
        { text: 'Convex lens: get an erect, enlarged image (a magnifying glass).', test: function (st, sim) { return lensIs(st, sim, true, 'enlarged'); } },
        { text: 'Convex lens: get an inverted, enlarged image.', test: function (st, sim) { return lensIs(st, sim, false, 'enlarged'); } },
        { text: 'Convex lens: get an inverted, diminished image.', test: function (st, sim) { return lensIs(st, sim, false, 'diminished'); } },
        { text: 'Concave lens: bring the toy very close (12 cm or less) and look at the image.', test: function (st) { return st.type === 'concave' && st.d <= 12; } },
        { text: 'Concave lens: move the toy far away (50 cm or more) and look again.', test: function (st) { return st.type === 'concave' && st.d >= 50; } }
      ],
      conclusion: 'Convex lens: close up the object appears erect and enlarged. Farther away it appears inverted, enlarged at first and then smaller. Concave lens: the object always appears erect and diminished.',
      think: [{ q: 'Which mirror behaves like a convex lens? Which like a concave lens?', a: 'A concave mirror behaves like a convex lens: both converge light. A convex mirror behaves like a concave lens: both diverge light.' }]
    }
  ];

  /* ------------------------------------------------------------------ question bank */
  var NATURE = ['Erect and enlarged', 'Erect and diminished', 'Inverted and enlarged', 'Inverted and diminished'];
  var REASON = ['Both are correct, and the reason explains the statement', 'Both are correct, but the reason does not explain the statement', 'The statement is correct, but the reason is wrong', 'The statement and the reason are wrong'];

  /* Pictures seen by the eye, traced by js/eyeview.js. All objects stand at the same distance. */
  function seen(label, kind, f, d, object) { return { label: label, spec: { kind: kind, f: f, d: d, object: object } }; }
  var CAPS_MIRRORS = [seen('1', 'mirror', -10, 8, 'cap'), seen('2', 'mirror', 24, 8, 'cap'), seen('3', 'mirror', null, 8, 'cap')];
  var CAPS_GLASSES = [seen('1', 'lens', 24, 8, 'cap'), seen('2', 'lens', -8, 8, 'cap'), seen('3', 'plate', null, 8, 'cap')];
  var GRIDS = [seen('1', 'mirror', null, 8, 'grid'), seen('2', 'mirror', -10, 8, 'grid'), seen('3', 'mirror', 16, 8, 'grid')];

  var quiz = {
    mcq: [
      { core: true, exit: false, q: 'Which of these is a luminous object?', options: ['Moon', 'Mirror', 'Firefly', 'Book'], answer: 2, why: 'A firefly makes its own light. The others only reflect light.' },
      { core: true, q: 'A ray falls on a plane mirror with an angle of incidence of 35°. The angle of reflection is:', options: ['35°', '55°', '70°', '90°'], answer: 0, why: 'First law: ∠i = ∠r.' },
      { core: true, q: 'Light falls on a plane mirror along the normal. Which statement is true?', options: ['The angle of incidence is 90°', 'The angle of incidence is 0°', 'The angle of reflection is 90°', 'No light is reflected'], answer: 1, why: 'Along the normal, ∠i = 0° and ∠r = 0°. The light goes straight back.' },
      { core: true, q: 'The inner (hollow) side of a shiny spoon behaves like a:', options: ['plane mirror', 'convex mirror', 'concave mirror', 'convex lens'], answer: 2, why: 'Its reflecting surface curves inwards.' },
      { core: true, q: 'Which mirror always forms an erect and diminished image?', options: ['Plane mirror', 'Concave mirror', 'Convex mirror'], answer: 2, why: 'The image in a convex mirror is always erect and smaller than the object.' },
      { core: true, q: 'A lens that is thicker in the middle than at the edges is a:', options: ['concave lens', 'convex lens', 'flat glass plate', 'concave mirror'], answer: 1, why: 'Thicker in the middle: convex lens.' },
      { core: true, q: 'Which of these can concentrate sunlight to burn a piece of paper?', options: ['Convex mirror', 'Concave lens', 'Convex lens', 'Plane mirror'], answer: 2, why: 'A convex lens converges light, like a concave mirror.' },
      { core: true, q: 'The laws of reflection are valid for:', options: ['plane mirrors only', 'concave mirrors only', 'convex mirrors only', 'every kind of mirror'], answer: 3, why: 'They hold for plane, concave and convex mirrors.' },
      { core: false, q: 'You stand 2 m in front of a plane mirror. How far is your image from you?', options: ['1 m', '2 m', '4 m', '8 m'], answer: 2, why: 'The image is 2 m behind the mirror, so 2 m + 2 m = 4 m.' },
      { core: true, q: 'The incident ray, the normal and the reflected ray:', options: ['lie in three different planes', 'all lie in the same plane', 'are always at 90° to each other', 'are always parallel'], answer: 1, why: 'This is the second law of reflection.' },
      { core: true, q: 'The angle between the incident ray and the normal is 40°. What is the angle between the incident ray and the reflected ray?', options: ['40°', '50°', '80°', '90°'], answer: 2, why: 'The reflected ray makes 40° on the other side of the normal. 40° + 40° = 80°.' },
      { core: true, q: 'A toy is moved slowly away from a concave mirror, starting very close to it. What happens to its image?', options: ['It stays erect and gets smaller', 'It is erect and big, then inverted and big, then inverted and smaller and smaller', 'It is inverted at first and then becomes erect', 'It does not change'], answer: 1, why: 'Close up the image is erect and enlarged. Farther away it is inverted, enlarged at first and then smaller.' },
      { core: true, q: 'Slanting parallel beams of light fall on a plane mirror. After reflection the beams:', options: ['stay parallel to each other', 'come together at one point', 'spread out', 'stop at the mirror'], answer: 0, why: 'A flat mirror turns all beams by the same amount, so they stay parallel.' },
      { core: true, q: 'Two mirrors lie on a table with the shiny sides up. You look at them from the side. The concave mirror is the one that:', options: ['bulges up in the middle', 'dips down in the middle', 'is completely flat', 'has no edge'], answer: 1, why: 'The reflecting surface of a concave mirror curves inwards, like a shallow bowl.' },
      { core: true, q: 'In which mirrors are left and right swapped (lateral inversion)?', options: ['Only in plane mirrors', 'Only in concave mirrors', 'Only in convex mirrors', 'In plane, concave and convex mirrors'], answer: 3, why: 'Lateral inversion is seen in all three kinds of mirrors.' },
      { core: true, q: 'What is the main difference between a mirror and a lens?', options: ['A mirror sends light back, a lens lets light pass through', 'A mirror is always curved, a lens is always flat', 'A mirror makes light, a lens stops light', 'A mirror is made of glass, a lens is made of steel'], answer: 0, why: 'We see an image in a mirror. We see things through a lens.' },
      { core: true, q: 'Which pair both converge a parallel beam of light?', options: ['Concave mirror and convex lens', 'Convex mirror and concave lens', 'Concave mirror and concave lens', 'Plane mirror and flat glass plate'], answer: 0, why: 'A concave mirror and a convex lens bring the beams together.' },
      { core: true, q: 'An object is seen through a concave lens and moved farther and farther away. It always appears:', options: ['inverted and enlarged', 'inverted and diminished', 'erect and enlarged', 'erect and diminished'], answer: 3, why: 'Through a concave lens an object always appears erect and smaller.' },
      { core: false, q: 'The radius of curvature of a small concave mirror is 32 cm. What is its focal length?', options: ['8 cm', '16 cm', '32 cm', '64 cm'], answer: 1, why: 'R = 2f, so f = 32 cm ÷ 2 = 16 cm.' },
      { core: false, q: 'Which image can be caught on a screen?', options: ['A real image', 'A virtual image', 'The image in a plane mirror', 'The image in a convex mirror'], answer: 0, why: 'In a real image the rays really meet. The images in plane and convex mirrors are virtual.' },
      { core: false, q: 'Where must an object stand so that a concave mirror gives an image of the same size?', options: ['At the focus F', 'At the centre of curvature C', 'At the pole P', 'Between P and F'], answer: 1, why: 'With the object at C, the image is also at C: real, inverted and the same size.' },
      { core: false, q: 'Where is the principal focus of a convex mirror?', options: ['In front of the mirror', 'On the surface of the mirror', 'Behind the mirror', 'It has none'], answer: 2, why: 'Parallel rays spread out after reflection and seem to come from F behind the mirror.' },
      { core: false, q: 'A ray passes through the optical centre of a thin lens. What does it do?', options: ['It goes straight on', 'It turns back', 'It passes through the focus', 'It travels parallel to the principal axis'], answer: 0, why: 'A ray through O goes straight on without bending.' },
      { core: false, q: 'A ray of light passes at a slant from air into water. It:', options: ['bends towards the normal', 'bends away from the normal', 'goes straight on', 'goes back along its path'], answer: 0, why: 'Light slows down in water, so the ray bends towards the normal.' },
      { core: false, q: 'A concave mirror has a focal length of 15 cm. An object stands 25 cm in front of it. Where is the image?', options: ['37.5 cm in front of the mirror', '37.5 cm behind the mirror', '25 cm in front of the mirror', '10 cm behind the mirror'], answer: 0, why: '1/v + 1/u = 1/f with u = −25 cm and f = −15 cm gives v = −37.5 cm. The minus sign means in front of the mirror.' },
      { core: false, q: 'A convex lens has a focal length of 10 cm. An object stands 15 cm in front of it. The image is:', options: ['30 cm from the lens, inverted and twice as tall', '30 cm from the lens, erect and twice as tall', '6 cm from the lens, inverted and smaller', '15 cm from the lens and the same size'], answer: 0, why: '1/v − 1/u = 1/f with u = −15 cm and f = 10 cm gives v = 30 cm. m = v/u = −2: inverted and twice as tall.' }
    ],
    identify: [
      { core: true, diagram: 'mirror-concave', q: 'Light comes from the left. Which mirror does this symbol show?', options: ['Plane mirror', 'Concave mirror', 'Convex mirror'], answer: 1, why: 'The slanting lines mark the back. The shiny side curves inwards, like a cave.' },
      { core: true, diagram: 'mirror-convex', q: 'Light comes from the left. Which mirror does this symbol show?', options: ['Plane mirror', 'Concave mirror', 'Convex mirror'], answer: 2, why: 'The shiny side bulges out towards the light.' },
      { core: true, diagram: 'mirror-plane', q: 'Light comes from the left. Which mirror does this symbol show?', options: ['Plane mirror', 'Concave mirror', 'Convex mirror'], answer: 0, why: 'A straight line shows a flat mirror. The slanting lines mark its back.' },
      { core: true, diagram: 'reflect-abc', keep: true, q: 'Which line is the normal?', options: ['Line A', 'Line B', 'Line C'], answer: 1, why: 'The normal is the dashed line at 90° to the mirror.' },
      { core: true, diagram: 'box-converge', q: 'Parallel beams enter the box and come out as shown. What is hidden in the box?', options: ['A convex lens', 'A concave lens', 'A thin glass plate'], answer: 0, why: 'The beams come together: a convex (converging) lens.' },
      { core: true, diagram: 'box-diverge', q: 'Parallel beams enter the box and come out as shown. What is hidden in the box?', options: ['A convex lens', 'A concave lens', 'A thin glass plate'], answer: 1, why: 'The beams spread out: a concave (diverging) lens.' },
      { core: true, diagram: 'box-straight', q: 'Parallel beams enter the box and come out as shown. What is hidden in the box?', options: ['A convex lens', 'A concave lens', 'A thin glass plate'], answer: 2, why: 'The beams pass straight through: a thin flat plate.' },
      { core: true, diagram: 'lens-concave', q: 'Name this lens.', options: ['Convex lens', 'Concave lens'], answer: 1, why: 'It is thicker at the edges than in the middle.' },
      { core: true, diagram: 'lens-convex', q: 'Name this lens.', options: ['Convex lens', 'Concave lens'], answer: 0, why: 'It is thicker in the middle than at the edges.' },
      { core: true, diagram: 'angle-40', q: 'The angle of incidence is 40°. What is the angle marked “?” between the reflected ray and the mirror?', options: ['40°', '45°', '50°', '60°'], answer: 2, why: 'The reflected ray makes 40° with the normal, so 90° − 40° = 50° with the mirror.' },
      { core: true, views: CAPS_MIRRORS, q: 'The same pen cap stands at the same small distance from three mirrors. What are mirrors 1, 2 and 3?', options: ['Convex, concave, plane', 'Concave, convex, plane', 'Plane, concave, convex', 'Convex, plane, concave'], answer: 0, why: 'The smallest cap is in the convex mirror. The biggest cap is in the concave mirror. The plane mirror does not change the size.' },
      { core: true, views: CAPS_GLASSES, q: 'The same pen cap is seen through three glasses, always at the same small distance. What are glasses 1, 2 and 3?', options: ['Convex lens, concave lens, flat glass', 'Concave lens, convex lens, flat glass', 'Flat glass, convex lens, concave lens', 'Convex lens, flat glass, concave lens'], answer: 0, why: 'Close up, a convex lens makes the cap look bigger. A concave lens makes it look smaller. Flat glass does not change the size.' },
      { core: true, views: GRIDS, q: 'A sheet of graph paper is held close to three mirrors. Which mirror is number 3?', options: ['Plane mirror', 'Concave mirror', 'Convex mirror'], answer: 1, why: 'The squares look bigger in it. Close up, only a concave mirror enlarges.' },
      { core: true, views: GRIDS, q: 'The same graph paper is held close to three mirrors. Which mirror is number 2?', options: ['Plane mirror', 'Concave mirror', 'Convex mirror'], answer: 2, why: 'The squares look smaller and we see more of them. That is a convex mirror.' },
      { core: true, views: [seen('In the mirror', 'mirror', 12, 60, 'toy')], q: 'This is the image of a toy in a mirror. The toy itself stands upright. Which mirror is it?', options: ['Plane mirror', 'Concave mirror', 'Convex mirror'], answer: 1, why: 'Only a concave mirror can show an upright object upside down.' },
      { core: true, views: [seen('Through the glass', 'lens', 12, 6, 'words')], q: 'Printed words are seen through a piece of glass held close to the page. The letters look bigger. What is the glass?', options: ['A convex lens', 'A concave lens', 'A flat glass plate'], answer: 0, why: 'Close up, only a convex lens enlarges. This is a magnifying glass.' },
      { core: true, diagram: 'omi-plane', q: 'O is the object, M is the mirror and I is the image. Compare the sizes and the distances. Which mirror is it?', options: ['Plane mirror', 'Concave mirror', 'Convex mirror'], answer: 0, why: 'The image is erect, the same size and as far behind the mirror as the object is in front.' },
      { core: true, diagram: 'omi-convex', q: 'O is the object, M is the mirror and I is the image. Compare the sizes. Which mirror is it?', options: ['Plane mirror', 'Concave mirror', 'Convex mirror'], answer: 2, why: 'The image is erect and smaller than the object.' },
      { core: true, diagram: 'omi-concave-near', q: 'O is the object, M is the mirror and I is the image. Compare the sizes. Which mirror is it?', options: ['Plane mirror', 'Concave mirror', 'Convex mirror'], answer: 1, why: 'The image is erect and bigger than the object. Only a concave mirror does this.' },
      { core: false, diagram: 'omi-concave-far', q: 'O is the object, M is the mirror and I is the image. What can we say about this image?', options: ['It is real, and the mirror is concave', 'It is virtual, and the mirror is concave', 'It is real, and the mirror is convex', 'It is virtual, and the mirror is plane'], answer: 0, why: 'The image is inverted and in front of the mirror. The rays really meet there. Only a concave mirror does this.' },
      { core: false, diagram: 'points-123', keep: true, q: 'Parallel rays come from the left. Which point is the focus of this concave mirror?', options: ['Point 1', 'Point 2', 'Point 3'], answer: 1, why: 'The focus F lies half-way between the pole P and the centre of curvature C.' },
      { core: false, diagram: 'points-123', keep: true, q: 'Which point is the centre of curvature of this concave mirror?', options: ['Point 1', 'Point 2', 'Point 3'], answer: 0, why: 'C is twice as far from the mirror as the focus F, because R = 2f.' }
    ],
    predict: [
      { core: true, sim: 'curved', state: { type: 'concave', d: 60, f: 15, h: 8, points: false }, q: 'The object is far away from a concave mirror. Predict the image.', options: NATURE, expect: { erect: false, size: 'diminished' }, why: 'Far from a concave mirror the image is inverted and smaller.' },
      { core: true, sim: 'curved', state: { type: 'concave', d: 6, f: 15, h: 8, points: false }, q: 'The object is very close to a concave mirror. Predict the image.', options: NATURE, expect: { erect: true, size: 'enlarged' }, why: 'Very close to a concave mirror the image is erect and enlarged. A dentist’s mirror works this way.' },
      { core: true, sim: 'curved', state: { type: 'concave', d: 20, f: 15, h: 8, points: false }, q: 'The object has moved a little away from a concave mirror. Its image has just turned upside down. Predict the image.', options: NATURE, expect: { erect: false, size: 'enlarged' }, why: 'Just after the flip the image is inverted and still enlarged. It gets smaller when the object moves farther away.' },
      { core: true, sim: 'curved', state: { type: 'convex', d: 20, f: 15, h: 8, points: false }, q: 'The object is in front of a convex mirror. Predict the image.', options: NATURE, expect: { erect: true, size: 'diminished' }, why: 'A convex mirror always gives an erect, diminished image.' },
      { core: true, sim: 'lens', state: { type: 'convex', d: 6, f: 15, h: 8, points: false }, q: 'The object is very close to a convex lens. We look at it through the lens. Predict the image.', options: NATURE, expect: { erect: true, size: 'enlarged' }, why: 'Close to a convex lens an object appears erect and enlarged. This is a magnifying glass.' },
      { core: true, sim: 'lens', state: { type: 'convex', d: 60, f: 15, h: 8, points: false }, q: 'The object is far away from a convex lens. We look at it through the lens. Predict the image.', options: NATURE, expect: { erect: false, size: 'diminished' }, why: 'Far from a convex lens an object appears inverted and smaller.' },
      { core: true, sim: 'lens', state: { type: 'concave', d: 30, f: 15, h: 8, points: false }, q: 'The object is seen through a concave lens. Predict the image.', options: NATURE, expect: { erect: true, size: 'diminished' }, why: 'A concave lens always gives an erect, diminished image.' },
      { core: false, sim: 'curved', state: { type: 'concave', d: 45, f: 15, h: 8 }, q: 'The object is beyond C of a concave mirror. Predict the image.', options: NATURE, expect: { erect: false, size: 'diminished' }, why: 'Beyond C: the image is between F and C, real, inverted and diminished.' },
      { core: false, sim: 'curved', state: { type: 'concave', d: 22, f: 15, h: 8 }, q: 'The object is between C and F of a concave mirror. Predict the image.', options: NATURE, expect: { erect: false, size: 'enlarged' }, why: 'Between C and F: the image is beyond C, real, inverted and enlarged.' },
      { core: false, sim: 'curved', state: { type: 'concave', d: 10, f: 15, h: 8 }, q: 'The object is between F and P of a concave mirror. Predict the image.', options: NATURE, expect: { erect: true, size: 'enlarged' }, why: 'Closer than F: the image is behind the mirror, virtual, erect and enlarged.' },
      { core: false, sim: 'lens', state: { type: 'convex', d: 22, f: 15, h: 8 }, q: 'The object is between F₁ and 2F₁ of a convex lens. Predict the image.', options: NATURE, expect: { erect: false, size: 'enlarged' }, why: 'Here a convex lens gives a real, inverted, enlarged image. A projector works this way.' },
      { core: false, sim: 'lens', state: { type: 'convex', d: 45, f: 15, h: 8 }, q: 'The object is beyond 2F₁ of a convex lens. Predict the image.', options: NATURE, expect: { erect: false, size: 'diminished' }, why: 'Here a convex lens gives a real, inverted, diminished image. A camera works this way.' }
    ],
    match: [
      { core: true, title: 'Match each mirror or lens with what it does', pairs: [
        ['Concave mirror', 'Spherical mirror whose reflecting surface curves inwards'],
        ['Convex mirror', 'Its image is always erect and diminished'],
        ['Convex lens', 'An object seen through it may appear inverted at some distance'],
        ['Concave lens', 'An object seen through it always appears diminished'],
        ['Plane mirror', 'Its image is always erect and the same size as the object']
      ] },
      { core: true, title: 'Match each device with the mirror or lens it uses', pairs: [
        ['Side-view mirror of a vehicle', 'Convex mirror'],
        ['Reflector of a torch', 'Concave mirror'],
        ['Magnifying glass', 'Convex lens'],
        ['Periscope', 'Two plane mirrors'],
        ['Dressing-table mirror', 'A single plane mirror']
      ] },
      { core: true, title: 'Parallel beams fall on each of these. Match them with what happens to the beams', pairs: [
        ['Plane mirror', 'The beams turn back and stay parallel'],
        ['Concave mirror', 'The beams turn back and come together'],
        ['Convex mirror', 'The beams turn back and spread out'],
        ['Convex lens', 'The beams pass through and come together'],
        ['Concave lens', 'The beams pass through and spread out']
      ] },
      { core: false, title: 'Match each word about spherical mirrors with its meaning', pairs: [
        ['Pole (P)', 'The centre of the reflecting surface'],
        ['Centre of curvature (C)', 'The centre of the sphere of which the mirror is a part'],
        ['Principal axis', 'The straight line through P and C'],
        ['Principal focus (F)', 'The point where rays parallel to the axis meet after a concave mirror'],
        ['Focal length (f)', 'The distance from P to F']
      ] }
    ],
    apply: [
      { core: true, q: 'A shopkeeper wants one mirror to watch a large part of the shop. Which mirror should be fixed near the ceiling?', options: ['Plane mirror', 'Concave mirror', 'Convex mirror'], answer: 2, why: 'A convex mirror gives an erect image of a wide area.' },
      { core: true, exit: false, q: 'The word AMBULANCE is written in mirror writing on the front of an ambulance so that:', options: ['it looks attractive', 'drivers ahead can read it correctly in their mirrors', 'it can be read from far away', 'it shines at night'], answer: 1, why: 'A mirror swaps left and right (lateral inversion), so the mirror writing reads correctly in the mirror.' },
      { core: true, q: 'A dentist holds a small mirror close to a tooth to see it bigger. The mirror is:', options: ['a plane mirror', 'a convex mirror', 'a concave mirror'], answer: 2, why: 'A concave mirror held close gives an enlarged, erect image.' },
      { core: true, q: 'Asha looks at a far-away tree in a mirror and sees it upside down. The mirror must be:', options: ['a plane mirror', 'a concave mirror', 'a convex mirror'], answer: 1, why: 'Only a concave mirror can form an inverted image.' },
      { core: true, q: 'A pen cap looks smaller than it is when seen through a piece of glass, at every distance. The glass is:', options: ['a convex lens', 'a concave lens', 'a flat glass plate'], answer: 1, why: 'A concave lens always gives an erect, diminished image.' },
      { core: true, q: 'Why should we never look at the Sun through a convex lens?', options: ['The Sun would look too small', 'The lens converges sunlight and can damage the eyes', 'The lens would break', 'Nothing would be seen'], answer: 1, why: 'A convex lens concentrates sunlight into a tiny, very hot spot.' },
      { core: true, q: 'A solar cooker uses mirrors to cook food. What do the mirrors do?', options: ['Spread the sunlight over a large area', 'Concentrate sunlight into a small area', 'Stop the sunlight'], answer: 1, why: 'Solar concentrators collect sunlight into a small area to produce heat.' },
      { core: true, q: 'In a museum a woman walks towards a large convex mirror. What does she see?', options: ['Her erect image grows, but stays smaller than she is', 'Her erect image gets smaller and smaller', 'Her inverted image grows and then becomes erect', 'Her inverted image gets smaller and smaller'], answer: 0, why: 'The image in a convex mirror is always erect and diminished. It grows a little when the object comes closer.' },
      { core: true, q: 'Choose the mirrors for a dentist, for a sharp road bend and for a torch, in this order.', options: ['Concave, convex, concave', 'Convex, concave, plane', 'Plane, convex, convex', 'Concave, plane, convex'], answer: 0, why: 'The dentist needs a bigger image. The road bend needs a wide view. The torch needs a strong beam.' },
      { core: true, q: 'A mirror is tilted by 20°. A ray of light falls along the normal of the tilted mirror. What is the angle of reflection?', options: ['0°', '20°', '40°', '70°'], answer: 0, why: 'The normal tilts with the mirror. Along the normal ∠i = 0°, so ∠r = 0°.' },
      { core: true, q: 'A ray falls on a tilted mirror at 20° from the normal of the mirror. What is the angle between the incident ray and the reflected ray?', options: ['0°', '20°', '40°', '70°'], answer: 2, why: '∠i = 20° and ∠r = 20°. Together they make 40°. The tilt does not matter.' },
      { core: true, keep: true, q: 'Statement: Drivers prefer convex mirrors to see the traffic behind them. Reason: A convex mirror shows a much larger area than a plane mirror of the same size.', options: REASON, answer: 0, why: 'A convex mirror shows a wide area, and its images are always erect. That is why drivers use it.' },
      { core: true, keep: true, q: 'Statement: A concave mirror brings parallel beams of light together. Reason: Light does not obey the laws of reflection on a curved mirror.', options: REASON, answer: 2, why: 'Every beam obeys the laws of reflection. The beams come together because the surface is curved.' },
      { core: true, q: 'A pencil stands behind a glass tumbler that is half full of water. The part behind the water looks much thicker. Why?', options: ['The water bends the pencil', 'The tumbler with water has a curved surface and acts like a lens', 'The pencil soaks up water and swells', 'The water works like a plane mirror'], answer: 1, why: 'The pencil has not changed. Light changes its direction on its way through the curved water and glass.' },
      { core: true, q: 'A small round drop of water on a clear plastic strip makes the letters under it look bigger. The drop acts like:', options: ['a convex lens', 'a concave lens', 'a plane mirror', 'a flat glass plate'], answer: 0, why: 'The top of the drop is curved outwards, so the drop is thicker in the middle.' },
      { core: true, q: 'You hold a magnifying glass close to a page and then move it farther and farther away. What do you see in the end?', options: ['The letters keep getting bigger', 'The letters turn upside down', 'The letters stay the same', 'The letters turn into mirror writing'], answer: 1, why: 'A magnifying glass is a convex lens. Far from the page it shows the letters upside down.' },
      { core: true, q: 'Some side mirrors say “Objects in mirror are closer than they appear”. Why?', options: ['The mirror makes vehicles look smaller, so they seem farther away', 'The mirror makes vehicles look bigger, so they seem nearer', 'The mirror shows vehicles upside down', 'The mirror shows only parked vehicles'], answer: 0, why: 'A side mirror is convex. Its images are diminished, and smaller things look farther away.' },
      { core: true, q: 'There is a curved line on some reading glasses. What does it show?', options: ['Two different lenses are joined there', 'The glass is broken', 'The place where light cannot pass', 'The middle of a mirror'], answer: 0, why: 'The upper lens is for seeing far things. The lower lens is for reading.' },
      { core: false, q: 'Riya stands 3 m in front of a plane mirror and walks 1 m towards it. How far is she now from her image?', options: ['2 m', '3 m', '4 m', '6 m'], answer: 2, why: 'She is 2 m from the mirror, and her image is 2 m behind it. 2 m + 2 m = 4 m.' },
      { core: false, q: 'The reflector of a torch is a concave mirror. Where should the bulb be, so that the beam is parallel?', options: ['At the focus F', 'At the pole P', 'Very far from the mirror', 'Behind the mirror'], answer: 0, why: 'Light that starts at F leaves the mirror parallel to the axis.' },
      { core: false, q: 'A shaving mirror has a focal length of 40 cm. Where should the face be to look erect and enlarged?', options: ['Closer than 40 cm', 'At 80 cm', 'Between 40 cm and 80 cm', 'Farther than 80 cm'], answer: 0, why: 'A concave mirror gives an erect, enlarged image only when the object is closer than F.' },
      { core: false, q: 'A convex side mirror has a focal length of 1.5 m. A car is 5 m away from it. How tall is the image, compared with the car?', options: ['About a quarter as tall', 'About half as tall', 'Just as tall', 'About twice as tall'], answer: 0, why: 'For a convex mirror f = +1.5 m, and here u = −5 m. This gives v ≈ 1.15 m and m ≈ 0.23.' },
      { core: false, q: 'A camera forms a small picture of a far-away tree on its sensor. What kind of image is it?', options: ['Real and inverted', 'Real and erect', 'Virtual and inverted', 'Virtual and erect'], answer: 0, why: 'The lens is convex and the tree is far away. The image is caught on the sensor, so it is real. It is inverted.' }
    ]
  };

  /* ------------------------------------------------------------------ tasks shown in "Explore" mode */
  var explore = {
    home: ['Read the goals. Which one do you already know something about?', 'Open any topic from the list and try its simulations.'],
    light: ['Strange mirrors: look at each face. Which mirror would you like to have at home? Why?', 'Line up the three holes so that the eye sees the flame.', 'Now move only the candle. What must you do to the cards to see it again?', 'Sort all eight objects without a mistake.'],
    reflection: ['Make the surface as smooth as a mirror. What do the reflected rays do?', 'Make it rough like a wall. How do the reflected rays change?'],
    rays: ['Use “Step by step” and say each new word aloud.', 'Drag the torch to the other side of the normal. What happens to the reflected ray?', 'Tilt the mirror. Is the normal still at 90° to it?'],
    laws: ['Build the diagram step by step and name every line.', 'Record four readings, one of them at 0°. Compare ∠i and ∠r.', 'Find the angle of incidence for which the reflected ray makes 30° with the mirror.', 'Bend the paper and explain to a friend why the beam leaves it.', 'Tilt the mirror by 20°. Send the light straight back along its own path.'],
    plane: ['Type your name and read it in the mirror.', 'Find all 11 letters that look the same in a mirror.', 'Find a word that reads the same in a mirror (try MOM, WOW, TOOT).'],
    planeimage: ['Put the candle 80 cm from the mirror. Where is the image?', 'Move the eye. Does the image move?', 'Move the mirror 20 cm towards the candle. How far does the image move?'],
    spherical: ['The spoon: find the distance at which the image flips on the inner side.', 'The outer side of the spoon: can you ever make the image upside down?', 'Name every mirror correctly from its side view.', 'Part of a sphere: make the inner side shiny, then the outer side. Which one is concave?'],
    curved: ['Side by side: move the toy away from both mirrors. In which mirror does the image flip?', 'Concave mirror: find the biggest erect image you can.', 'Concave mirror: find an upside-down image of the same size. How far away is the object?', 'Convex mirror: try to make the image bigger than the object. Can you?', 'Enrichment: open “Ray diagram”, show the mirror formula and check one answer with a calculator.'],
    beams: ['Send the beams to all three mirrors. Which one makes them meet?', 'Use the paper to find the smallest bright spot. How far is it from the mirror?', 'Put the convex mirror in place. Can you find a small spot now?', 'Enrichment: make the concave mirror more strongly curved. Where is the focus now?'],
    lenses: ['Look at the letters under the water drop and next to it. What is different?', 'Send the beams through all three glass pieces.', 'Find the smallest bright spot behind the convex lens.', 'Look at the pencil with and without water. What changes?', 'Enrichment: send the ray in along the normal. Does it bend? Which bends light more: water, glass or diamond?'],
    lensimage: ['Three glasses: name each glass from what you see.', 'Convex lens: make a magnifying glass, that is, an erect and enlarged image.', 'Convex lens: find an upside-down image of the same size. How far away is the object?', 'Concave lens: try to get an inverted image. Can you?'],
    realvirtual: ['Catch a sharp picture of the candle on the screen.', 'Move the candle to 30 cm. Where is the sharp picture, and how big is it?', 'Bring the candle very close. Can any screen position give a picture?', 'Sort all six images without a mistake.'],
    apps: ['Side mirror: how many cars does each mirror show?', 'Before you tap a card, say which mirror or lens it uses and why.', 'Enrichment: find the bulb position that gives a parallel beam.', 'Enrichment: at which tilt does the light in the periscope reach the eye?', 'Choose one project and plan it with a friend.'],
    labs: ['Finish all five experiments. Predict first each time.', 'Write one lab report in your notebook: aim, what you need, steps, observation, conclusion.'],
    quiz: ['Take the exit quiz.', 'Then try the full assessment and beat your own score.']
  };

  root.LessonContent = { plan: plan, sections: sections, labs: labs, quiz: quiz, explore: explore };
}(typeof window !== 'undefined' ? window : this));
