import type { Exercise, Muscle, Tempo } from './types'

const STD: Tempo = [3, 1, 1, 0.5]
const HOLD: Tempo = [2, 2, 2, 0]
const SLOW: Tempo = [3, 2, 3, 0]
const LIFT: [string, string, string] = ['Lift', 'Squeeze', 'Lower 3s']

type Extra = Partial<Pick<Exercise, 'mode' | 'tempo' | 'perSide' | 'phases' | 'safety'>>
const ex = (
  id: string, name: string, muscles: Muscle[], setup: string,
  cues: [string, string, string], extra: Extra = {},
): Exercise => ({ id, name, muscles, setup, cues, mode: 'reps', tempo: STD, ...extra })

const TABLE = 'Use a heavy table that cannot tip or slide. Never glass, folding or on wheels. Pull on it gently first.'
const CHAIR = 'Push the chair against a wall so it cannot slide.'
const HANDSTAND = 'Only when you are fresh. Clear the floor around you and stop well before your arms give out.'
// Pulling moves start with the lift, so the slow part comes last.
const PULL: Tempo = [1, 1, 3, 0.5]

export const EXERCISES: Exercise[] = [
  // Push-up
  ex('incline-pushup', 'Incline push-up', ['chest', 'triceps', 'delts'], 'Hands on a chair seat, body in one straight line.',
    ['Squeeze your glutes', 'Elbows about 45° from your body', 'Chest touches the edge'], { safety: CHAIR }),
  ex('pushup', 'Push-up', ['chest', 'triceps', 'delts'], 'Hands just wider than your shoulders.',
    ['Body stays in one line', 'Lower until your chest is a fist from the floor', 'Push the floor away at the top']),
  ex('diamond-pushup', 'Diamond push-up', ['triceps', 'chest', 'delts'], 'Thumbs and first fingers touching under your chest.',
    ['Elbows brush your ribs', 'Chest comes down to your hands', 'Lock out fully at the top']),
  ex('archer-pushup', 'Archer push-up', ['chest', 'triceps', 'delts'], 'Hands very wide, fingers turned slightly out.',
    ['Shift over the bending arm', 'Other arm stays straight', 'Hips level, no twisting'], { perSide: true }),
  ex('pseudo-planche-pushup', 'Pseudo-planche push-up', ['chest', 'delts', 'triceps'], 'Hands beside your lower ribs, fingers turned out.',
    ['Lean your shoulders past your hands', 'Keep the lean all the way down', 'Round your upper back at the top'], { safety: 'Stop if your wrists hurt. Turn your fingers further out or lean less.' }),
  ex('elevated-planche-pushup', 'Feet-elevated planche push-up', ['chest', 'delts', 'triceps'], 'Feet on a chair, hands beside your lower ribs.',
    ['Lean forward before you bend', 'Hips in line, no sagging', 'Slow and controlled'], { safety: CHAIR }),
  ex('one-arm-incline-pushup', 'One-arm incline push-up', ['chest', 'triceps', 'abs'], 'One hand on a chair seat, feet wide apart.',
    ['Hand under the middle of your chest', 'Keep your shoulders level', 'Brace your abs hard'], { perSide: true, safety: CHAIR }),

  // Row, table
  ex('doorframe-row', 'Doorframe row', ['lats', 'traps', 'biceps'], 'Hold a solid doorframe at chest height and lean back.',
    ['Pull your elbows to your ribs', 'Squeeze your shoulder blades', 'Lean back slowly'], { tempo: PULL, phases: ['Pull', 'Squeeze', 'Lower 3s'], safety: 'Hold solid wood trim on a fixed wall, not a loose strip.' }),
  ex('bent-knee-table-row', 'Bent-knee table row', ['lats', 'traps', 'biceps'], 'Lie under a sturdy table, hold the edge, knees bent.',
    ['Pull your chest to the edge', 'Lead with your elbows', 'Straighten your arms fully'], { tempo: PULL, phases: ['Pull', 'Squeeze', 'Lower 3s'], safety: TABLE }),
  ex('table-row', 'Straight-leg table row', ['lats', 'traps', 'biceps'], 'Same grip, legs straight, heels on the floor.',
    ['Body stiff like a plank', 'Chest to the edge', 'Three full seconds down'], { tempo: PULL, phases: ['Pull', 'Squeeze', 'Lower 3s'], safety: TABLE }),
  ex('elevated-table-row', 'Feet-elevated table row', ['lats', 'traps', 'biceps'], 'Heels on a chair, body level at the top.',
    ['Keep your hips up', 'Pull to your lower chest', 'Pause and squeeze'], { tempo: PULL, phases: ['Pull', 'Squeeze', 'Lower 3s'], safety: TABLE }),
  ex('archer-table-row', 'Archer table row', ['lats', 'biceps', 'traps'], 'Hands wide on the table edge.',
    ['Pull towards one hand', 'Other arm stays long', 'Keep your chest square'], { tempo: PULL, perSide: true, phases: ['Pull', 'Squeeze', 'Lower 3s'], safety: TABLE }),

  // Row, floor only
  ex('prone-w', 'Prone W pull', ['lats', 'rearDelts', 'traps'], 'Face down, arms overhead, chest just off the floor.',
    ['Pull your elbows down to a W', 'Squeeze for one second', 'Look at the floor'], { tempo: PULL, phases: ['Pull', 'Squeeze', 'Reach 3s'] }),
  ex('prone-lat-slide', 'Prone lat slide', ['lats', 'biceps', 'triceps'], 'Face down on a smooth floor, a towel under your chest and hips.',
    ['Press your palms down and pull', 'Your body slides to your hands', 'Slide back slowly'], { tempo: PULL, phases: ['Pull', 'Squeeze', 'Slide back 3s'] }),
  ex('supine-elbow-row', 'Supine elbow row', ['lats', 'traps', 'rearDelts'], 'On your back, elbows by your sides, knees bent.',
    ['Drive your elbows into the floor', 'Lift your chest and upper back', 'Keep your neck relaxed'], { tempo: PULL, phases: LIFT }),
  ex('one-arm-lat-slide', 'One-arm lat slide', ['lats', 'biceps', 'triceps'], 'Same slide, pulling with one arm.',
    ['Press through your whole palm', 'Keep your hips square', 'Slow on the way back'], { tempo: PULL, perSide: true, phases: ['Pull', 'Squeeze', 'Slide back 3s'] }),

  // Shoulders
  ex('pike-pushup', 'Pike push-up', ['delts', 'triceps', 'traps'], 'Hips high, body in an upside-down V.',
    ['Head goes in front of your hands', 'Elbows point back, not out', 'Hips stay high']),
  ex('elevated-pike-pushup', 'Feet-elevated pike push-up', ['delts', 'triceps', 'traps'], 'Feet on a chair, hips stacked high.',
    ['Head lowers in front of your hands', 'Keep your legs straight', 'Press up and back'], { safety: CHAIR }),
  ex('hip-height-pike', 'Hip-height pike push-up', ['delts', 'triceps', 'traps'], 'Feet on a surface at hip height, torso vertical.',
    ['Hips directly over your shoulders', 'Light touch at the bottom', 'Stay tall as you press'], { safety: 'Use a heavy, steady surface against a wall.' }),
  ex('wall-handstand-negative', 'Wall handstand lowering', ['delts', 'triceps', 'traps'], 'Handstand with your heels on the wall.',
    ['Lower for 4 to 5 seconds', 'Head touches softly', 'Step down, then kick up again'], { tempo: [5, 1, 2, 1], phases: ['Lower 5s', 'Touch', 'Reset'], safety: HANDSTAND }),
  ex('wall-handstand-pushup', 'Wall handstand push-up', ['delts', 'triceps', 'traps'], 'Handstand with your heels on the wall.',
    ['Ribs tucked, body tight', 'Head goes forward of your hands', 'Press to straight arms'], { safety: HANDSTAND }),

  // Rear delt
  ex('prone-yt', 'Prone Y-T raise', ['rearDelts', 'traps'], 'Face down, arms out, thumbs up.',
    ['Lift in a Y, then a T', 'Lead with your thumbs', 'Shoulders away from your ears'], { tempo: PULL, phases: LIFT }),
  ex('reverse-snow-angel', 'Reverse snow angel', ['rearDelts', 'traps', 'lats'], 'Face down, hands hovering by your hips.',
    ['Sweep your arms overhead', 'Hands never touch the floor', 'Keep your chest slightly up'], { phases: ['Sweep up 3s', 'Reach', 'Sweep back'] }),
  ex('rear-delt-lift', 'Rear-delt floor lift', ['rearDelts', 'traps'], 'On your back, elbows straight out to the sides, hands up.',
    ['Press your elbows into the floor', 'Lift your upper back', 'Squeeze between your shoulder blades'], { tempo: PULL, phases: LIFT }),

  // Triceps
  ex('wall-triceps', 'Wall triceps extension', ['triceps'], 'Hands on the wall at forehead height, lean in.',
    ['Bend only at the elbows', 'Elbows stay narrow', 'Press through your palms']),
  ex('chair-triceps', 'Chair-edge triceps extension', ['triceps'], 'Hands on a chair edge, body straight.',
    ['Head dips below your hands', 'Elbows point down', 'Hips stay in line'], { safety: CHAIR }),
  ex('kneeling-triceps', 'Kneeling floor extension', ['triceps', 'abs'], 'On your knees, hands ahead of your shoulders.',
    ['Lower your forearms to the floor', 'Both elbows land together', 'Push up without sagging']),
  ex('floor-triceps', 'Full floor extension', ['triceps', 'abs'], 'Plank with your hands ahead of your shoulders.',
    ['Forearms down together', 'Body stays rigid', 'Press evenly through both palms']),

  // Biceps
  ex('towel-curl', 'Towel leg curl', ['biceps', 'forearms'], 'Back against a wall, towel under one foot, palms up.',
    ['Your leg pushes down against the curl', 'Make every inch hard', 'Elbows stay at your sides'], { tempo: PULL, phases: ['Curl', 'Squeeze', 'Resist 3s'] }),
  ex('doorframe-curl', 'Doorframe lean curl', ['biceps', 'forearms'], 'Hold a solid doorframe with one hand, palm up, and lean back.',
    ['Elbow stays high and still', 'Curl your body to your hand', 'Step closer to make it harder'], { tempo: PULL, perSide: true, phases: ['Curl', 'Squeeze', 'Lower 3s'], safety: 'Hold solid wood trim on a fixed wall, not a loose strip.' }),
  ex('table-curl', 'Under-table curl', ['biceps', 'forearms', 'lats'], 'Under a sturdy table, palms facing you, knees bent.',
    ['Bring your forehead to your hands', 'Bend only at the elbows', 'Squeeze hard at the top'], { tempo: PULL, phases: ['Curl', 'Squeeze', 'Lower 3s'], safety: TABLE }),
  ex('one-arm-table-curl', 'One-arm-biased table curl', ['biceps', 'forearms', 'lats'], 'Same position, one arm does most of the work.',
    ['Shift towards the working arm', 'Other hand only assists', 'Three full seconds down'], { tempo: PULL, perSide: true, phases: ['Curl', 'Squeeze', 'Lower 3s'], safety: TABLE }),
  ex('backpack-curl', 'Backpack curl', ['biceps', 'forearms'], 'Backpack loaded with books or water bottles, palms up.',
    ['Elbows pinned to your ribs', 'No swinging', 'At 15 reps on every set, add weight'], { tempo: PULL, phases: ['Curl', 'Squeeze', 'Lower 3s'] }),

  // Quads
  ex('split-squat', 'Split squat', ['quads', 'glutes'], 'Long stance, back heel up.',
    ['Drop straight down', 'Front heel stays flat', 'Back knee stops just above the floor'], { perSide: true }),
  ex('rear-foot-split-squat', 'Rear-foot-elevated split squat', ['quads', 'glutes'], 'Back foot on a chair, hop your front foot forward.',
    ['Most weight on your front leg', 'Slight forward lean', 'Drive through your whole foot'], { perSide: true, safety: CHAIR }),
  ex('one-half-split-squat', '1½-rep split squat', ['quads', 'glutes'], 'Back foot on a chair.',
    ['Down, halfway up, down again', 'Then stand all the way up', 'That counts as one rep'], { perSide: true, tempo: [3, 1.5, 1.5, 0.5], phases: ['Down 3s', 'Half rep', 'Stand up'], safety: CHAIR }),
  ex('assisted-shrimp', 'Assisted shrimp squat', ['quads', 'glutes'], 'Hold a chair back, bend one leg behind you.',
    ['Back knee taps the floor softly', 'Use your hand as little as you can', 'Front heel stays down'], { perSide: true }),
  ex('shrimp-squat', 'Shrimp squat', ['quads', 'glutes'], 'Stand on one leg, other knee bent behind you.',
    ['Reach both arms forward to balance', 'Lower with control', 'Drive up through your heel'], { perSide: true }),

  // Reverse Nordic
  ex('assisted-reverse-nordic', 'Assisted reverse Nordic', ['quads', 'abs'], 'Kneel on something soft, one hand on a chair.',
    ['Lean back from the knees', 'Hips stay straight', 'Pull yourself up with your thighs']),
  ex('partial-reverse-nordic', 'Partial reverse Nordic', ['quads', 'abs'], 'Kneel tall on something soft.',
    ['Go halfway back', 'Squeeze your glutes', 'Do not bend at the hips']),
  ex('reverse-nordic', 'Full reverse Nordic', ['quads', 'abs'], 'Kneel tall on something soft.',
    ['Lean back as far as you can control', 'Straight line from knee to shoulder', 'Drive your shins down to rise']),

  // Hamstrings
  ex('long-bridge', 'One-leg long bridge', ['hams', 'glutes'], 'On your back, one heel far from your hips.',
    ['Dig your heel in', 'Hips up in one line', 'Lower slowly'], { tempo: PULL, perSide: true, phases: LIFT }),
  ex('slider-lowering', 'Hamstring slider lowering', ['hams', 'glutes'], 'Hips up, heels on a towel on a smooth floor.',
    ['Slide your heels out slowly', 'Hips stay high as long as possible', 'Sit down and reset'], { tempo: [4, 0.5, 1.5, 0.5], phases: ['Slide 4s', 'Hips down', 'Reset'] }),
  ex('slider-curl', 'Hamstring slider curl', ['hams', 'glutes'], 'Hips up, heels on a towel on a smooth floor.',
    ['Slide out slowly', 'Pull your heels back in', 'Hips never touch down'], { phases: ['Slide 3s', 'Hold', 'Pull in'] }),
  ex('one-leg-slider-curl', 'One-leg slider curl', ['hams', 'glutes'], 'One heel on a towel, other leg up.',
    ['Keep your hips level', 'Slide out slowly', 'Pull in hard'], { perSide: true, phases: ['Slide 3s', 'Hold', 'Pull in'] }),

  // Hip thrust
  ex('one-leg-bridge', 'One-leg hip thrust', ['glutes', 'hams'], 'Shoulders on the floor, one foot close to your hips.',
    ['Push through your heel', 'Squeeze at the top', 'Keep your ribs down'], { tempo: PULL, perSide: true, phases: LIFT }),
  ex('chair-hip-thrust', 'Chair one-leg hip thrust', ['glutes', 'hams'], 'Upper back on a chair edge, one foot flat.',
    ['Chin tucked, eyes forward', 'Hips level with your shoulders', 'Lower slowly'], { tempo: PULL, perSide: true, phases: LIFT, safety: CHAIR }),

  // Calves
  ex('calf-raise', 'Two-leg calf raise', ['calves'], 'Balls of your feet on a step, hand on the wall.',
    ['Drop into a deep stretch', 'Rise as high as you can', 'No bouncing'], { phases: ['Down 3s', 'Stretch', 'Rise'] }),
  ex('one-leg-calf-raise', 'One-leg calf raise', ['calves'], 'One foot on a step, hand on the wall.',
    ['Full stretch at the bottom', 'Push through your big toe', 'Knee stays straight'], { perSide: true, phases: ['Down 3s', 'Stretch', 'Rise'] }),
  ex('paused-calf-raise', 'One-leg calf raise, 3s stretch', ['calves'], 'One foot on a step, hand on the wall.',
    ['Hold the stretch for 3 seconds', 'Rise without bouncing', 'Squeeze at the top'], { perSide: true, tempo: [2, 3, 1, 0.5], phases: ['Down', 'Stretch 3s', 'Rise'] }),

  // Front core
  ex('dead-bug', 'Dead bug', ['abs'], 'On your back, arms up, knees over your hips.',
    ['Press your lower back down', 'Opposite arm and leg reach out', 'Breathe out as you reach'], { tempo: [2, 1, 2, 0], phases: ['Reach', 'Hold', 'Return'] }),
  ex('hollow-hold', 'Hollow hold', ['abs'], 'On your back, shoulders and legs just off the floor.',
    ['Lower back glued to the floor', 'Bend your knees if it lifts', 'Keep breathing'], { mode: 'hold', tempo: HOLD }),
  ex('long-lever-plank', 'Long-lever plank', ['abs', 'delts'], 'Forearm plank with your elbows ahead of your eyes.',
    ['Tuck your hips under', 'Squeeze your glutes hard', 'Pull your elbows towards your toes'], { mode: 'hold', tempo: HOLD }),
  ex('slider-rollout', 'Slider rollout', ['abs', 'lats'], 'On your knees, hands on a towel on a smooth floor.',
    ['Hips and arms move together', 'Stop before your back arches', 'Pull back with your abs'], { phases: ['Out 3s', 'Hold', 'Pull back'] }),

  // Side core
  ex('side-plank', 'Side plank', ['obliques', 'abs'], 'Elbow under your shoulder, feet stacked.',
    ['Hips high', 'Straight line from head to feet', 'Push the floor away'], { mode: 'hold', perSide: true, tempo: HOLD }),
  ex('side-plank-dip', 'Side plank hip dip', ['obliques', 'abs'], 'Side plank on your elbow.',
    ['Lower your hip slowly', 'Drive it higher than level', 'Chest stays open'], { perSide: true }),
  ex('star-side-plank', 'Side plank, top leg raised', ['obliques', 'abs', 'glutes'], 'Side plank with your top leg up.',
    ['Lift the leg from your hip', 'Do not let your waist sink', 'Keep breathing'], { mode: 'hold', perSide: true, tempo: HOLD }),

  // Leg raise
  ex('bent-knee-raise', 'Bent-knee leg raise', ['abs'], 'On your back, knees bent, hands by your hips.',
    ['Curl your hips off the floor', 'Lower slowly', 'No swinging'], { tempo: PULL, phases: LIFT }),
  ex('straight-leg-raise', 'Straight-leg raise', ['abs'], 'On your back, legs straight.',
    ['Lift your hips at the top', 'Lower until your back wants to arch', 'Heels never rest'], { tempo: PULL, phases: LIFT }),

  // Warm-up and mobility
  ...([
    ex('cat-cow', 'Cat-cow', ['lowerBack', 'abs'], 'Hands and knees.', ['Round up as you breathe out', 'Drop your belly as you breathe in', 'Move slowly'], { phases: ['Round', 'Hold', 'Arch'] }),
    ex('scap-pushup', 'Shoulder-blade push-up', ['traps', 'chest'], 'Top of a push-up, arms straight.', ['Let your chest sink', 'Push your upper back up', 'Elbows stay locked'], { phases: ['Sink', 'Hold', 'Push'] }),
    ex('arm-circles', 'Arm circles', ['delts'], 'Stand tall, arms out.', ['Start small, get bigger', 'Shoulders down', 'Change direction halfway'], { phases: ['Circle', 'Circle', 'Circle'] }),
    ex('worlds-greatest', 'Lunge and rotate', ['quads', 'glutes', 'obliques'], 'Deep lunge, one hand on the floor.', ['Open your chest to the ceiling', 'Eyes follow your hand', 'Change sides halfway'], { perSide: true, phases: ['Rotate', 'Hold', 'Return'] }),
    ex('wrist-rocks', 'Wrist rocks', ['forearms'], 'Hands and knees, palms flat.', ['Rock your shoulders past your hands', 'Stay gentle', 'Turn your fingers out halfway'], { phases: ['Forward', 'Hold', 'Back'] }),
    ex('hip-9090', '90/90 hip switch', ['glutes'], 'Sit with both knees bent, hands behind you.', ['Rotate your knees side to side', 'Heels stay down', 'Sit tall'], { phases: ['Switch', 'Hold', 'Switch'] }),
    ex('childs-pose', "Child's pose lat reach", ['lats'], 'Hips back on your heels, arms long.', ['Reach your fingers forward', 'Sink your chest', 'Breathe into your sides'], { phases: ['Reach', 'Breathe', 'Ease off'] }),
    ex('couch-stretch', 'Kneeling hip-flexor stretch', ['quads'], 'One knee down, other foot in front.', ['Squeeze the back-leg glute', 'Shift gently forward', 'Change sides halfway'], { perSide: true, phases: ['Shift', 'Breathe', 'Ease off'] }),
    ex('calf-stretch', 'Wall calf stretch', ['calves'], 'Hands on the wall, one leg back.', ['Back heel stays down', 'Lean in slowly', 'Change sides halfway'], { perSide: true, phases: ['Lean', 'Breathe', 'Ease off'] }),
    ex('figure-four', 'Figure-four stretch', ['glutes'], 'On your back, ankle over the other knee.', ['Pull your thigh towards you', 'Head stays down', 'Change sides halfway'], { perSide: true, phases: ['Pull in', 'Breathe', 'Ease off'] }),
    ex('open-book', 'Open book', ['obliques', 'chest'], 'On your side, knees bent, arms in front.', ['Open your top arm behind you', 'Knees stay together', 'Change sides halfway'], { perSide: true, phases: ['Open', 'Breathe', 'Close'] }),
    ex('legs-up-wall', 'Legs-up-the-wall breathing', ['calves', 'hams'], 'On your back, legs resting up a wall.', ['In through your nose for 4', 'Out slowly for 6', 'Let your legs go heavy'], { phases: ['Breathe in', 'Pause', 'Breathe out'] }),
    ex('deep-squat', 'Deep squat hold', ['glutes', 'quads'], 'Feet flat, elbows inside your knees.', ['Press your knees out', 'Chest tall', 'Hold a chair if you need to'], { phases: ['Sink', 'Breathe', 'Ease off'] }),
    ex('doorway-stretch', 'Doorway chest stretch', ['chest'], 'Forearms on a doorframe, one foot forward.', ['Lean gently through', 'Ribs down', 'No pinching in your shoulders'], { phases: ['Lean', 'Breathe', 'Ease off'] }),
  ].map((e): Exercise => ({ ...e, mode: 'timed', tempo: SLOW }))),
]

export const EX: Record<string, Exercise> = Object.fromEntries(EXERCISES.map((e) => [e.id, e]))
