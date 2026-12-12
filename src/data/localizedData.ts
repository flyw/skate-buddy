import type { GearCheckItem, L1Module, Lesson, Locale, SafetyItem, TimerPhase } from '../types/skating';
import { L1_MODULES } from './l1Modules';
import { LESSONS } from './lessons';
import { L1_GEAR_CHECKS, SAFETY_ITEMS, WARMUP_VIDEOS } from './safety';

const SAFETY_ITEMS_EN: SafetyItem[] = [
  { id: 'helmet', label: 'Helmet fitted & chin strap buckled', desc: 'Protects the back of the head and skull' },
  { id: 'wrist', label: 'Wrist guards snug (most critical)', desc: 'Hard splint against inner palm to prevent wrist sprains' },
  { id: 'knee', label: 'Knee pads centered on kneecaps', desc: 'Core cushion when practicing forward knee falls' },
  { id: 'elbow', label: 'Elbow pads comfortable & secure', desc: 'Prevents scrapes during side falls' },
  { id: 'buckle', label: 'Laces & ankle cuff buckle tightened', desc: 'Prevents ankle wobble and inward pronation' },
  { id: 'ground', label: 'Flat, dry surface free of pebbles & slopes', desc: 'Avoid puddles and gravel that jam wheels' },
];

const L1_GEAR_CHECKS_EN: GearCheckItem[] = [
  {
    id: 'g1',
    title: '1. Gear Wearing Order',
    desc: 'Knee & elbow pads first → Put on skates → Wrist guards & helmet last (wrist guards block lacing). Hard splint must sit against the inner palm.',
  },
  {
    id: 'g2',
    title: '2. Ankle Lock Test',
    desc: 'After lacing and fastening the strap and top buckle, wiggle the cuff: ankles must not wobble inside, while toes can still wiggle comfortably.',
  },
  {
    id: 'g3',
    title: '3. Wheel & Brake Check',
    desc: 'Spin all 8 wheels to ensure smooth, quiet rolling, and check that the heel brake screw is tight.',
  },
];

const L1_MODULES_EN: L1Module[] = [
  {
    id: 'm1',
    shortTitle: 'Knight Stand',
    title: 'Module 1: Knight Stand-Up',
    duration: '3 min',
    animType: 'l1_knight',
    caption: 'Side view: Kneel on both knees → Plant right foot → Hands on right thigh & lean forward → Pull left foot into a bent-knee V-stance.',
    steps: [
      'Kneel on both knees on grass with hands resting lightly on the ground for balance.',
      'Lift your right foot and plant it firmly on the grass into a half-kneeling knight pose.',
      'Place both hands above the right knee on your thigh and shift weight forward.',
      'Push off your thigh to stand up, bring the left foot in, and immediately hold a bent-knee V-stance.',
    ],
  },
  {
    id: 'm2',
    shortTitle: 'Golden Stance',
    title: 'Module 2: Golden Stance & 4 Checks',
    duration: '5 min',
    animType: 'l1_posture',
    caption: 'Tap the 4 checkpoints below to highlight each posture cue, then practice the 30-second hold.',
    hotspots: [
      { id: 'feet', label: '① V-Shape Feet', detail: 'Heels close together, toes turned out 45°–60° in a V-shape to lock wheels from rolling.' },
      { id: 'knees', label: '② Knees Cover Toes', detail: 'Bend knees forward. Self-check: when looking down, knees cover your toe tips.' },
      { id: 'torso', label: '③ Slight Forward Lean', detail: 'Lean torso slightly forward with a straight back; feel weight over the balls of your feet.' },
      { id: 'hands', label: '④ Hands & Eyes Up', detail: 'Hold hands out in front like carrying a big box; look 3–5 meters ahead, never at your feet.' },
    ],
  },
  {
    id: 'm3',
    shortTitle: 'Safe Fall',
    title: 'Module 3: Active Forward Safe Fall',
    duration: '7 min',
    animType: 'l1_fall',
    caption: 'Side view: Squat low on imbalance → Lean forward → Knee pads touch first → Bent arms slide forward on wrist guards → Knight Stand-Up.',
    steps: [
      'From Golden Stance, pretend to lose balance and immediately drop into a deep squat.',
      'Tip forward so your knee pads touch the grass first to absorb impact.',
      'Reach hands forward with slightly bent elbows (never lock arms!) and slide forward on wrist-guard splints.',
      'Immediately use the Knight Stand-Up to get back up. Repeat slowly 10 times for muscle memory.',
    ],
  },
  {
    id: 'm4',
    shortTitle: 'Weight Shift',
    title: 'Module 4: In-Place Weight Shift & Lift',
    duration: '5 min',
    animType: 'l1_weight_shift',
    caption: 'Front view: Shift 100% weight onto one leg, lift the other skate 2–3 cm for 1 second, alternating 20 reps per set.',
    steps: [
      'Hold V-stance with bent knees and slowly shift full weight onto your left skate until the right feels light.',
      'Lift the right skate straight up 2–3 cm off the grass, hold 1 second, and set it down gently.',
      'Shift weight to the right skate and lift the left. Complete 2 sets of 20 alternating lifts.',
    ],
  },
  {
    id: 'm5',
    shortTitle: 'Penguin Stop',
    title: 'Module 5: Grass Penguin & Emergency Squat',
    duration: '5 min',
    animType: 'l1_penguin_squat',
    caption: 'Top view: Take small V-shape penguin steps forward; every 3 steps shout "Stop!" and grab knees in a quick squat.',
    steps: [
      'Keep V-shape feet, shift weight left and step right skate half a step forward; then alternate.',
      'Every 3 steps, shout "Stop!" and immediately grab both knees in a low squat to freeze.',
      'Builds the emergency save reflex for hard ground. Repeat for 5 sets.',
    ],
  },
];

const LESSONS_EN: Lesson[] = [
  {
    id: 1,
    week: 1,
    weekTitle: 'Week 1: Overcome Fear & Find Balance',
    title: 'Lesson 1: Standing, Low Stance & Safe Falling',
    subtitle: 'From gear fitting and Knight Stand-Up to safe falling and weight shifting with zero fear',
    venue: 'Dry flat grass / thick carpet',
    animType: 'l1_knight',
    animCaption: '',
    videos: LESSONS[0].videos,
    drills: [
      { id: '1-1', title: 'Module 1: Knight Stand-Up (3–5 reps)', detail: 'Kneel → Plant one foot → Push thigh to stand → Hold low V-stance.' },
      { id: '1-2', title: 'Module 2: Golden Stance (3 × 30s)', detail: '4 checkpoints: V-feet, knees over toes, slight forward lean, hands forward & eyes up.' },
      { id: '1-3', title: 'Module 3: Forward Safe Fall + Stand-Up (10 reps)', detail: 'Squat low → Knee pads first → Bent-arm wrist slide → Knight Stand-Up.' },
      { id: '1-4', title: 'Module 4: Weight Shift & Micro-Lift (2 × 20 reps)', detail: 'Shift full weight, lift skate 2–3 cm for 1 second, alternating.' },
      { id: '1-5', title: 'Module 5: Grass Penguin + 3-Step Squat Stop (5 sets)', detail: 'Small V-steps for 3 counts, then grab knees in a quick low squat.' },
    ],
    cues: [
      'Looking down, your knees should cover your toe tips — slight thigh burn means low stance is right.',
      'Keep eyes 3–5 meters ahead on a landmark; never stare at your skates.',
      'When losing balance, always drop and grab knees instead of straightening up.',
    ],
    mistakes: [
      { mistake: 'Straight locked knees', consequence: 'High center of gravity leads to backward falls', fix: 'Keep knees bent over toes until thighs feel engaged.' },
      { mistake: 'Staring down at skates', consequence: 'Head weight pulls posture off-balance', fix: 'Pick a tree or cone 5m ahead and keep eyes on it.' },
      { mistake: 'Ankles collapsing inward (pronation)', consequence: 'Sore ankles and inability to glide straight', fix: 'Tighten top cuff buckle and press slightly toward outer edges.' },
      { mistake: 'Reaching straight arms backward on falls', consequence: 'High risk of wrist or tailbone injury', fix: 'Drop knees fast and fall forward onto knee pads.' },
    ],
    passCriteria: [
      'Stand up 3 times unassisted using Knight Stand-Up',
      'Perform 5 calm, voluntary forward knee falls on grass',
      'March in place 20 steps in V-stance without wobbling',
    ],
  },
  {
    id: 2,
    week: 1,
    weekTitle: 'Week 1: Overcome Fear & Find Balance',
    title: 'Lesson 2: Hard Ground & Penguin Walk',
    subtitle: 'Step onto smooth pavement, shift weight cleanly, and walk steadily',
    venue: 'Flat smooth pavement',
    animType: 'penguin',
    animCaption: 'Watch: Keep V-shape feet, shift weight fully onto the support skate before stepping the other forward.',
    videos: LESSONS[1].videos,
    drills: [
      { id: '2-1', title: 'Hard-Ground V-Lock vs Micro-Roll (2 × 10 reps)', detail: 'Compare locking wheels in a 45° V-stance against a tiny parallel roll to eliminate fear of rolling.' },
      { id: '2-2', title: 'Hard-Ground Penguin Walk (5 × 10m)', detail: 'Keep V-feet, shift weight left, take a tiny step with right skate, then alternate.' },
      { id: '2-3', title: 'Hard-Ground 3-Step Stop & Lock (5 sets)', detail: 'Take 3 small penguin steps, then drop into a knee-grab squat and V-lock the wheels.' },
    ],
    cues: [
      'Keep steps tiny and plant each skate solidly before switching.',
      'Maintain a 45°–60° V-angle to prevent accidental rolling.',
      'Stay in a gentle knee bend, ready to squat at any moment.',
    ],
    mistakes: [
      { mistake: 'Stepping with parallel feet and slipping', fix: 'Keep toes pointed outward in a V-shape.' },
      { mistake: 'Taking huge steps before shifting weight', fix: 'Shorten strides and shift weight first.' },
    ],
    passCriteria: [
      'Penguin-walk 10 meters on flat pavement without holding a wall or person',
      'Stay upright without leaning backward or panicking',
    ],
  },
  {
    id: 3,
    week: 1,
    weekTitle: 'Week 1: Overcome Fear & Find Balance',
    title: 'Lesson 3: Lemon / Sculling',
    subtitle: 'Feel the wheels roll with both skates on the ground using inner edges',
    venue: 'Flat smooth pavement',
    animType: 'lemon',
    animCaption: 'Watch: Feet together & knees bent → Toes out & push wide → Toes in & squeeze back together like lemons.',
    videos: LESSONS[2].videos,
    drills: [
      { id: '3-1', title: 'Single Lemon Drill (10 reps)', detail: 'Bend knees, turn toes out to push skates slightly wider than shoulders, then turn toes in to close.' },
      { id: '3-2', title: 'Continuous Lemons (5 × 15m)', detail: 'Link lemons smoothly without lifting either skate off the pavement.' },
      { id: '3-3', title: 'Rhythm Control', detail: 'Feel the bounce: sink into the squat as you push out, rise slightly as you close.' },
    ],
    cues: [
      'Both skates stay on the ground the entire time.',
      'Push just slightly wider than shoulder width so you can close smoothly.',
      'Squeeze inner thighs and turn toes inward to bring skates back together.',
    ],
    mistakes: [
      { mistake: 'Feet drifting too wide to pull back', fix: 'Turn toes inward right after passing shoulder width.' },
      { mistake: 'Upper body swaying side to side', fix: 'Keep hips and shoulders facing straight ahead.' },
    ],
    passCriteria: [
      'Link 5+ smooth lemons without lifting skates',
      'Bring toes together cleanly without clicking skate tips',
    ],
  },
  {
    id: 4,
    week: 2,
    weekTitle: 'Week 2: Stride Power & Heel Braking',
    title: 'Lesson 4: Push & Glide (Beginner)',
    subtitle: 'Transition from walking to true gliding with side-backward pushes',
    venue: 'Flat smooth pavement',
    animType: 'push_glide',
    animCaption: 'Watch: Left skate pushes out and back on inner edge while weight glides on right skate, then recover feet together.',
    videos: LESSONS[3].videos,
    drills: [
      { id: '4-1', title: 'Single-Side Push & Glide (10 reps each side)', detail: 'Push sideways-back with left skate, glide 2–3m on right skate, then bring feet together.' },
      { id: '4-2', title: 'Slow Alternating Strides (5 × 20m)', detail: 'Left push → glide → recover → right push → glide. Count "1, 2" on each glide.' },
      { id: '4-3', title: 'Low-Stance Glide Focus', detail: 'Extend pushing leg fully while keeping the gliding knee deeply bent.' },
    ],
    cues: [
      'Push sideways and back (like a V), not straight behind like running.',
      'Mantra: push, recover, and ride the gliding foot.',
      'Hold each glide longer instead of rushing the next step.',
    ],
    mistakes: [
      { mistake: 'Leaving feet splayed wide after pushing', fix: 'Always bring the pushing skate back next to the gliding ankle.' },
      { mistake: 'Tiny choppy steps without gliding', fix: 'Commit full weight onto the gliding skate.' },
    ],
    passCriteria: [
      'Glide smoothly 2–3 meters on a single push',
      'Alternate left and right strides smoothly',
    ],
  },
  {
    id: 5,
    week: 2,
    weekTitle: 'Week 2: Stride Power & Heel Braking',
    title: 'Lesson 5: Heel Brake (Core Safety Skill)',
    subtitle: 'Master smooth deceleration and stopping before heading to streets',
    venue: 'Flat smooth pavement',
    animType: 'heel_brake',
    animCaption: 'Side view: Scissor right brake skate half a length forward, sit 80% weight onto bent left leg, lift right toes.',
    videos: LESSONS[4].videos,
    drills: [
      { id: '5-1', title: 'Static Brake Stance (15 reps)', detail: 'Parallel stance → slide right skate half a boot forward, squat on left leg, lift right toes.' },
      { id: '5-2', title: 'Slow-Speed Light Brake (10 reps)', detail: 'Glide slowly, enter brake stance, and gently press heel brake until stopped.' },
      { id: '5-3', title: 'Medium-Speed Smooth Stop (10 reps)', detail: 'Build moderate speed and brake smoothly: drop hips first, then apply steady heel pressure.' },
    ],
    cues: [
      'Keep 80% of weight on the rear support leg with a deep knee bend.',
      'Advance the brake skate only half a boot length and lift toes clearly.',
      'Keep hands forward for balance; never lean torso backward.',
    ],
    mistakes: [
      { mistake: 'Slamming the brake hard and tipping backward', fix: 'Squat low and lean slightly forward before pressing the heel down.' },
      { mistake: 'Reaching brake foot too far forward', fix: 'Half a boot ahead of the rear foot is plenty.' },
    ],
    passCriteria: [
      'Stop smoothly in a straight line from slow and medium speeds',
      'Stay balanced without leaning back or veering sideways',
    ],
  },
  {
    id: 6,
    week: 2,
    weekTitle: 'Week 2: Stride Power & Heel Braking',
    title: 'Lesson 6: Alternating Glide + Random Stop',
    subtitle: 'Combine striding and braking for anticipation and distance control',
    venue: '20m straight flat pavement',
    animType: 'glide_stop',
    animCaption: 'Watch: Alternate strides, then initiate heel brake 3m before the target line to stop cleanly.',
    videos: LESSONS[5].videos,
    drills: [
      { id: '6-1', title: 'Target Line Braking (10 runs)', detail: 'Pick a tile line 20m away, glide toward it, and start braking 3m early to stop right before it.' },
      { id: '6-2', title: 'Random Stop Cue (8 runs)', detail: 'On a sudden "Stop!" cue, transition from stride to heel brake within 1 second.' },
      { id: '6-3', title: 'Speed vs. Stopping Distance Test', detail: 'Test slow vs. medium speeds to learn your required braking distance.' },
    ],
    cues: [
      'Finish striding and bring feet parallel before extending the brake foot.',
      'Keep eyes on the target line and start braking early.',
      'Switch to a V-stance once stopped so you do not roll.',
    ],
    mistakes: [
      { mistake: 'Waiting until the last second to brake', fix: 'Better to stop 1m early than panic at the line.' },
      { mistake: 'Twisting hips while braking', fix: 'Keep both knees pointing straight ahead.' },
    ],
    passCriteria: [
      'Glide 15–20m and stop cleanly before the target line',
      'React reflexively into heel-brake stance on random stop cues',
    ],
  },
  {
    id: 7,
    week: 3,
    weekTitle: 'Week 3: Turning & One-Foot Control',
    title: 'Lesson 7: Scissor Stance & Basic Turns',
    subtitle: 'Use the most stable stance to carve smooth turns with body lean',
    venue: 'Wide open plaza',
    animType: 'scissor_turn',
    animCaption: 'Watch: To turn left, lead with left skate in scissor stance, lean knees & weight left, and look into the turn.',
    videos: LESSONS[6].videos,
    drills: [
      { id: '7-1', title: 'Straight Scissor Glide (5 runs each side)', detail: 'Stagger skates half a boot front-to-back while gliding to feel extra stability.' },
      { id: '7-2', title: 'Left Wide Arc Turns (10 reps)', detail: 'Left skate forward in scissor stance; lean knees and body smoothly to the left.' },
      { id: '7-3', title: 'Right Wide Arc Turns (10 reps)', detail: 'Right skate forward in scissor stance; lean knees and body smoothly to the right.' },
    ],
    cues: [
      'Rule: lead with the inside foot (left turn → left foot forward).',
      'Turn by leaning knees and center of mass inward, not twisting ankles.',
      'Turn your head and eyes toward the exit first; the body follows.',
    ],
    mistakes: [
      { mistake: 'Trying to turn with feet side-by-side and stiff legs', fix: 'Set scissor stance first, then bend and lean knees inward.' },
      { mistake: 'Leaning only the upper body', fix: 'Press both knees into the turn to edge the wheels.' },
    ],
    passCriteria: [
      'Switch smoothly between left and right scissor stances',
      'Carve controlled wide arcs to both left and right',
    ],
  },
  {
    id: 8,
    week: 3,
    weekTitle: 'Week 3: Turning & One-Foot Control',
    title: 'Lesson 8: One-Foot Balance Glide',
    subtitle: 'The key milestone for graceful skating and prerequisite for T-stop',
    venue: 'Flat smooth pavement',
    animType: 'single_foot',
    animCaption: 'Watch: Stack center of mass directly over the support skate, lift the other skate 1 cm, and glide straight.',
    videos: LESSONS[7].videos,
    drills: [
      { id: '8-1', title: 'Static One-Foot Balance (15s each side)', detail: 'Stack weight over one skate with wheels vertical to the ground (no inward collapse).' },
      { id: '8-2', title: '1-Second Micro-Lift Glide (10 reps each)', detail: 'Glide forward, lock weight on support leg, and lift the free skate 1 cm for 1 second.' },
      { id: '8-3', title: '2–3 Second Straight One-Foot Glide (10 reps each)', detail: 'Extend straight one-foot glide without curving or wobbling.' },
    ],
    cues: [
      'Keep the lifted skate just 1–2 cm off the ground, close to the support ankle.',
      'Align belly button, support knee, and support skate in one vertical line.',
      'If you curve inward, your ankle is collapsing — press gently upright.',
    ],
    mistakes: [
      { mistake: 'Lifting the foot before shifting weight', fix: 'Feel 100% weight on the support skate first.' },
      { mistake: 'Support ankle collapsing inward', fix: 'Tighten cuff buckle and ride the center of the wheels.' },
    ],
    passCriteria: [
      'Glide straight on one foot for 2–3 seconds on both left and right legs',
      'Keep support ankle upright without inward collapse',
    ],
  },
  {
    id: 9,
    week: 3,
    weekTitle: 'Week 3: Turning & One-Foot Control',
    title: 'Lesson 9: S-Turns & Plow Stop',
    subtitle: 'Control speed with linked S-turns and master the universal plow stop',
    venue: 'Wide open plaza',
    animType: 's_plow',
    animCaption: 'Watch: Link wide S-turns to shed speed, then widen feet beyond shoulders and point toes in (inverted V) to plow stop.',
    videos: LESSONS[8].videos,
    drills: [
      { id: '9-1', title: 'Linked S-Turns (5 runs)', detail: 'Alternate left and right scissor turns smoothly to control downhill or cruise speed.' },
      { id: '9-2', title: 'Plow Stop Drill (10 reps)', detail: 'Widen feet beyond shoulder width, squat deep, and angle toes inward to scrub speed.' },
      { id: '9-3', title: 'S-Turns into Plow Stop (8 runs)', detail: 'Link 2 S-turns to slow down, then finish with a clean plow stop.' },
    ],
    cues: [
      'Open feet wider than shoulders before turning toes in so tips do not collide.',
      'Sit hips back and press knees inward onto inner wheel edges for friction.',
      'S-turns are the safest way to control speed on gentle slopes.',
    ],
    mistakes: [
      { mistake: 'Skates too close together causing tips to bump', fix: 'Widen stance past shoulders first, then angle toes inward.' },
      { mistake: 'Standing too tall to generate friction', fix: 'Bend knees deeper — lower squat means stronger braking.' },
    ],
    passCriteria: [
      'Link 4+ smooth alternating S-turns',
      'Visibly slow down and stop cleanly using the plow stop',
    ],
  },
  {
    id: 10,
    week: 4,
    weekTitle: 'Week 4: Advanced Braking & Street',
    title: 'Lesson 10: T-Stop Breakdown',
    subtitle: 'Essential braking skill even after removing your heel brake',
    venue: 'Flat smooth pavement',
    animType: 't_stop',
    animCaption: 'Watch: Keep 90% weight on the straight gliding front skate; drag rear skate perpendicular behind heel in a T.',
    videos: LESSONS[9].videos,
    drills: [
      { id: '10-1', title: 'Static T-Pose & Weight Feel (10 reps)', detail: 'Stand on bent front leg and place rear skate perpendicular behind heel; feel 90% weight in front.' },
      { id: '10-2', title: 'Feather-Light Drag Touch (10 reps)', detail: 'Glide on front skate and lightly brush the rear wheels on pavement for 1 second.' },
      { id: '10-3', title: 'Full T-Stop Deceleration (10 reps)', detail: 'Gradually increase rear-wheel friction while keeping front skate straight until stopped.' },
    ],
    cues: [
      '90% of weight stays on the front skate! The rear foot only brushes the ground.',
      'Keep rear skate close behind the front heel at a 90° T-angle.',
      'Keep all 4 rear wheels touching evenly to avoid flat-spotting one wheel.',
    ],
    mistakes: [
      { mistake: 'Spinning in circles during T-stop', fix: 'Rear foot is too far out or pressed too hard — tuck it behind the heel and lighten pressure.' },
      { mistake: 'Front skate wandering off line', fix: 'Revisit Lesson 8 one-foot straight glides for 5 minutes.' },
    ],
    passCriteria: [
      'Decelerate smoothly in a straight line using T-stop at slow/medium speed',
      'No unwanted spinning during the stop',
    ],
  },
  {
    id: 11,
    week: 4,
    weekTitle: 'Week 4: Advanced Braking & Street',
    title: 'Lesson 11: Slalom & Crossing Cracks',
    subtitle: 'Real-world outdoor skills for dodging obstacles and rough pavement',
    venue: 'Plaza / 4 water-bottle cones',
    animType: 'slalom_crack',
    animCaption: 'Watch: Weave smoothly around cones with small S-turns, then switch to wide scissor stance to roll over cracks.',
    videos: LESSONS[10].videos,
    drills: [
      { id: '11-1', title: 'Water-Bottle Slalom (2m spacing, 5 runs)', detail: 'Set 4–5 bottles and weave smoothly around each using scissor weight shifts.' },
      { id: '11-2', title: 'Scissor Stance Over Cracks (10 reps)', detail: 'Before hitting a tile seam or tactile strip, stagger feet wide front-to-back and soften knees.' },
      { id: '11-3', title: 'Slalom into Target Stop (5 runs)', detail: 'Clear the last cone and brake cleanly at a marked spot.' },
    ],
    cues: [
      'Always use a wide front-back scissor stance over seams, grates, or rough patches.',
      'Coast over cracks with momentum — do not push off on uneven ground.',
      'Look ahead at the next cone, not down at the bottle under your feet.',
    ],
    mistakes: [
      { mistake: 'Rolling over cracks with parallel feet and tripping forward', fix: 'Automatically stagger feet into scissor stance whenever surface changes.' },
      { mistake: 'Stiffening legs over bumps', fix: 'Keep knees soft like shock absorbers.' },
    ],
    passCriteria: [
      'Weave smoothly through 4 cones without knocking them over',
      'Cross pavement seams stably in a low scissor stance',
    ],
  },
  {
    id: 12,
    week: 4,
    weekTitle: 'Week 4: Advanced Braking & Street',
    title: 'Lesson 12: Free Skate Graduation',
    subtitle: 'Put everything together on a park path and enjoy the glide!',
    venue: 'Park greenway / wide plaza',
    animType: 'free_skate',
    animCaption: 'Watch: Flow smoothly through alternating strides, scissor turns, crack crossings, and heel/T-stops.',
    videos: LESSONS[11].videos,
    drills: [
      { id: '12-1', title: '15-Minute Continuous Free Skate', detail: 'Maintain a relaxed, rhythmic stride along a flat park path or plaza.' },
      { id: '12-2', title: 'All-Skills Flow Check', detail: 'Mix in left/right scissor turns, 2s one-foot glides, S-turns, and clean stops.' },
      { id: '12-3', title: 'Outdoor Etiquette & Scanning', detail: 'Scan ahead for pedestrians, kids, and bikes, keeping safe passing distance.' },
    ],
    cues: [
      'Relax shoulders, breathe steadily, and enjoy the rhythm.',
      'Alternate braking techniques on longer rides to wear wheels evenly.',
      'Control speed with S-turns or T-stop before any downhill slope.',
    ],
    mistakes: [
      { mistake: 'Skating faster than your braking ability', fix: 'Never out-skate your stopping distance — safety keeps you skating longer.' },
    ],
    passCriteria: [
      'Skate continuously and comfortably for 15+ minutes',
      'Link strides, turns, crack crossings, and brakes smoothly — graduated!',
    ],
  },
];

export function getLessons(locale: Locale): Lesson[] {
  return locale === 'en' ? LESSONS_EN : LESSONS;
}

export function getL1Modules(locale: Locale): L1Module[] {
  return locale === 'en' ? L1_MODULES_EN : L1_MODULES;
}

export function getSafetyItems(locale: Locale): SafetyItem[] {
  return locale === 'en' ? SAFETY_ITEMS_EN : SAFETY_ITEMS;
}

export function getL1GearChecks(locale: Locale): GearCheckItem[] {
  return locale === 'en' ? L1_GEAR_CHECKS_EN : L1_GEAR_CHECKS;
}

export function getWarmupVideos(locale: Locale) {
  if (locale === 'en') {
    return {
      warmup: {
        id: WARMUP_VIDEOS.warmup.id,
        tab: '🔥 Warmup (5 min)',
        caption: '5-Min Pre-Skate Warmup Routine',
      },
      stretch: {
        id: WARMUP_VIDEOS.stretch.id,
        tab: '🧘 Stretch (5 min)',
        caption: '5-Min Post-Skate Cooldown Stretch',
      },
    };
  }
  return WARMUP_VIDEOS;
}

export function getTimerPhases(locale: Locale): Record<
  TimerPhase,
  { label: string; shortLabel: string; seconds: number; tip: string }
> {
  if (locale === 'en') {
    return {
      warmup: {
        label: 'Warmup 5:00',
        shortLabel: 'Warmup',
        seconds: 5 * 60,
        tip: 'Circle ankles, knees, hips & wrists; tighten laces and cuff buckles',
      },
      core: {
        label: 'Core 25:00',
        shortLabel: 'Core',
        seconds: 25 * 60,
        tip: 'Focus on today’s drills; rest and hydrate whenever needed',
      },
      cooldown: {
        label: 'Stretch 5:00',
        shortLabel: 'Stretch',
        seconds: 5 * 60,
        tip: 'Take off skates and stretch calves, quads & feet',
      },
    };
  }
  return {
    warmup: {
      label: '热身 5:00',
      shortLabel: '热身',
      seconds: 5 * 60,
      tip: '活动脚踝、膝盖、髋关节和手腕，拉紧鞋带芭扣',
    },
    core: {
      label: '核心 25:00',
      shortLabel: '核心',
      seconds: 25 * 60,
      tip: '专注练习本课核心动作，累了随时停下喝水休息',
    },
    cooldown: {
      label: '放松 5:00',
      shortLabel: '放松',
      seconds: 5 * 60,
      tip: '复习上一课动作，脱鞋后拉伸小腿肌肉与足底',
    },
  };
}
