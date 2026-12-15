import type { GearCheckItem, L1Module, Lesson, Locale, SafetyItem, TimerPhase } from '../types/skating';
import { L1_MODULES } from './l1Modules';
import { LESSONS, NO_BRAKE_L4_ZH } from './lessons';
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
    weekTitle: 'Stage 1: Zero Fear & Rolling Feel',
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
    dryLandDrill: {
      title: 'Off-Skates Mimic: Frog Squat & Forward Knee Touch',
      cue: 'Without skates, practice 5 reps of "drop into low squat → gentle forward kneel onto mat" to build safe-fall memory.',
      durationSec: 60,
    },
    gameDrill: {
      title: 'Simon Says on Grass',
      durationMin: 3,
      rules: 'Parent calls "Simon Says: touch knees / lift left foot / frog squat / forward knee fall!" Child reacts fast and holds for 2 seconds!',
      parentRole: 'Keep cues playful and mix in a few fake commands without "Simon Says" to build smiles and erase fear.',
    },
    requiredLessonIds: [],
  },
  {
    id: 2,
    week: 1,
    weekTitle: 'Stage 1: Zero Fear & Rolling Feel',
    title: 'Lesson 2: Hard Ground Penguin Walk & Ready Roll',
    subtitle: 'Step onto smooth pavement, shift weight cleanly, and transition into a short parallel roll',
    venue: 'Flat smooth pavement',
    animType: 'penguin',
    animCaption: 'Watch: Keep V-shape feet for steps; after 3 steps, bring feet parallel to roll 1–2s (Ready Roll), then V-lock.',
    videos: LESSONS[1].videos,
    drills: [
      { id: '2-1', title: 'Hard-Ground V-Lock vs Micro-Roll (2 × 10 reps)', detail: 'Compare locking wheels in a 45° V-stance against a tiny parallel roll to eliminate fear of rolling.' },
      { id: '2-2', title: 'Hard-Ground Penguin Walk (5 × 10m)', detail: 'Keep V-feet, shift weight left, take a tiny step with right skate, then alternate.' },
      { id: '2-3', title: '3-Step Ready Roll + Squat Lock (5 sets)', detail: 'Take 3 small V-steps to get gentle speed, bring skates parallel to roll 1–2s with bent knees, then V-lock stop.', animType: 'ready_roll' },
    ],
    cues: [
      'Keep steps tiny and plant each skate solidly before switching.',
      'During the parallel Ready Roll, keep knees bent over toes — never lock legs straight.',
      'Open toes back out to a 45°–60° V-angle anytime to lock wheels still.',
    ],
    mistakes: [
      { mistake: 'Stepping with parallel feet and slipping', fix: 'Keep toes pointed outward in a V-shape while stepping; only go parallel during the 1s roll.' },
      { mistake: 'Straightening legs during the Ready Roll', fix: 'Keep hands forward or lightly on knees so knees stay bent.' },
    ],
    passCriteria: [
      'Penguin-walk 10 meters on flat pavement without holding a wall or person',
      'Link 3 V-steps → 1–2s parallel bent-knee Ready Roll → clean V-lock stop',
    ],
    dryLandDrill: {
      title: 'Off-Skates Mimic: 3 V-Steps + Parallel Squat Freeze',
      cue: 'In sneakers, take 3 V-steps, snap feet parallel in a bent-knee Ready Roll freeze for 2s, then open into a V-lock.',
      durationSec: 60,
    },
    reviewDrill: {
      title: 'Quick Recall: 2 Forward Safe Falls + Knight Stand-Up',
      detail: 'Before rolling on pavement, do 2 calm forward knee falls and Knight Stand-Ups on grass to refresh safety reflexes.',
      fromLessonId: 1,
    },
    gameDrill: {
      title: 'Red Light Freeze (1-2-3 Statue)',
      durationMin: 3,
      rules: 'Parent faces away counting "1, 2, 3" while child penguin-walks or Ready Rolls forward; on "Freeze!", child drops low and V-locks still.',
      parentRole: 'Stand 5m ahead as the referee and praise the lowest, steadiest freeze pose each round.',
    },
    requiredLessonIds: [1],
  },
  {
    id: 3,
    week: 1,
    weekTitle: 'Stage 1: Zero Fear & Rolling Feel',
    title: 'Lesson 3: Lemon / Sculling',
    subtitle: 'Feel the wheels roll with both skates on the ground using inner edges',
    venue: 'Flat smooth pavement',
    animType: 'lemon',
    animCaption: 'Watch: Feet together & knees bent → Toes out & push wide → Toes in & squeeze back together like lemons.',
    videos: LESSONS[2].videos,
    drills: [
      { id: '3-1', title: 'Single Lemon Drill (10 reps)', detail: 'Bend knees, turn toes out to push skates slightly wider than shoulders, then turn toes in to close.' },
      { id: '3-2', title: 'Rhythm Control (Squat-Push, Rise-Close)', detail: 'Feel the bounce: sink into the squat as you push out, rise slightly as you close.' },
      { id: '3-3', title: 'Continuous Lemons (5 × 15m)', detail: 'Link lemons smoothly without lifting either skate off the pavement.' },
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
    dryLandDrill: {
      title: 'Off-Skates Mimic: Wide Squat & Inner-Thigh Squeeze',
      cue: 'Practice squatting wide past shoulders and rising slightly as you squeeze inner thighs to bring feet together.',
      durationSec: 60,
    },
    reviewDrill: {
      title: 'Quick Recall: 3-Step Penguin + Ready Roll (2 runs)',
      detail: 'Start with two easy 3-step walks into a 2-second parallel roll to wake up rolling balance.',
      fromLessonId: 2,
    },
    gameDrill: {
      title: 'Pizza Slice & Ice Cream Cone',
      durationMin: 3,
      rules: 'Imagine pushing out wide like slicing a giant pizza, then squeezing toes in like closing an ice cream cone. Count how many full lemons fit in 15m!',
      parentRole: 'Stand 5m ahead as the finish gate calling "Pizza out — Cone in!" to set a bouncy rhythm.',
    },
    requiredLessonIds: [1],
  },
  {
    id: 4,
    week: 2,
    weekTitle: 'Stage 2: Stop First, Then Stride',
    title: 'Lesson 4: Core Braking Safety (Heel Brake + Grass Stop)',
    subtitle: 'Learn to stop BEFORE striding fast! Master heel braking and emergency grass run-outs',
    venue: 'Flat smooth pavement (near grass edge)',
    animType: 'heel_brake',
    animCaption: 'Side view: Scissor right brake skate half a length forward, sit 80% weight onto bent left leg, lift right toes.',
    videos: LESSONS[3].videos,
    drills: [
      { id: '4-1', title: 'Static Brake Stance (15 reps)', detail: 'Parallel stance → slide right skate half a boot forward, squat on left leg, lift right toes.', animType: 'heel_brake' },
      { id: '4-2', title: 'Slow-Speed Light Brake (10 reps)', detail: 'Use gentle lemons to glide slowly, enter brake stance, and press heel brake until stopped.', animType: 'heel_brake' },
      { id: '4-3', title: 'Medium-Speed Stop + Grass Run-Out (8 reps)', detail: 'Drop hips first then apply steady heel pressure; also practice rolling onto grass with quick jogging steps if ever needed.', animType: 'grass_stop' },
    ],
    cues: [
      'Keep 80% of weight on the rear support leg with a deep knee bend.',
      'Advance the brake skate only half a boot length and lift toes clearly.',
      'Outdoors on a slope or tight spot, rolling smoothly onto grass and jogging to a stop is always a safe backup.',
    ],
    mistakes: [
      { mistake: 'Slamming the brake hard and tipping backward', fix: 'Squat low and lean slightly forward before pressing the heel down.' },
      { mistake: 'Reaching brake foot too far forward', fix: 'Half a boot ahead of the rear foot is plenty.' },
    ],
    passCriteria: [
      'Stop smoothly in a straight line from slow and medium speeds',
      'Stay balanced without leaning back, and know how to run out onto grass safely',
    ],
    dryLandDrill: {
      title: 'Off-Skates Mimic: Rear-Leg Squat + Front Toe Lift',
      cue: 'Sit 80% weight onto bent rear leg and lift front toes 10 times (or practice wide inverted-V plow squats for no-brake skates).',
      durationSec: 60,
    },
    reviewDrill: {
      title: 'Quick Recall: 3 Linked Lemons (2 runs)',
      detail: 'Use 3 calm lemons to build gentle rolling speed as your entry into braking practice.',
      fromLessonId: 3,
    },
    gameDrill: {
      title: 'Precision Parking Lot',
      durationMin: 3,
      rules: 'Mark a "parking box" 6m ahead with two water bottles or tile lines. Glide in and use your heel brake to park cleanly inside the box!',
      parentRole: 'Act as the parking attendant, cueing "Bend knees first, then lift toes!" and giving high-fives for clean stops.',
    },
    requiredLessonIds: [1],
  },
  {
    id: 5,
    week: 2,
    weekTitle: 'Stage 2: Stop First, Then Stride',
    title: 'Lesson 5: Push & Glide (Beginner)',
    subtitle: 'Now that you can stop, stride with confidence using side-backward pushes',
    venue: 'Flat smooth pavement',
    animType: 'push_glide',
    animCaption: 'Watch: Left skate pushes out and back on inner edge while weight glides on right skate, then recover feet together.',
    videos: LESSONS[4].videos,
    drills: [
      { id: '5-1', title: 'Single-Side Push & Glide (10 reps each side)', detail: 'Push sideways-back with left skate, glide 2–3m on right skate, then bring feet together.' },
      { id: '5-2', title: 'Push-and-Recover Loop (5 runs)', detail: 'After pushing, ride the glide for one beat, then pull the push skate right beside the gliding ankle.' },
      { id: '5-3', title: 'Slow Alternating Strides (5 × 20m)', detail: 'Left push → glide → recover → right push → glide. Count "1, 2" on each glide.' },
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
      'Alternate left and right strides smoothly and brake cleanly at the end',
    ],
    dryLandDrill: {
      title: 'Off-Skates Mimic: Side-Back Push & Ankle Recovery',
      cue: 'Bend support leg, extend other foot 45° sideways-back, then snap it right back beside the support ankle (8 reps/side).',
      durationSec: 60,
    },
    reviewDrill: {
      title: 'Quick Recall: 2 Smooth Slow-Speed Stops',
      detail: 'Before building stride speed, perform 2 calm straight-line stops to confirm your braking feel today.',
      fromLessonId: 4,
    },
    gameDrill: {
      title: 'Fewest-Pushes Glide Challenge',
      durationMin: 3,
      rules: 'Along a 15m lane, see how few pushes it takes to reach the finish line (longer glides = fewer pushes!), then brake cleanly at the end.',
      parentRole: 'Count "1, 2 — switch!" aloud beside them to encourage riding each glide longer.',
    },
    requiredLessonIds: [1, 4],
  },
  {
    id: 6,
    week: 2,
    weekTitle: 'Stage 2: Stop First, Then Stride',
    title: 'Lesson 6: Alternating Glide + Red-Light Stop',
    subtitle: 'Combine striding and braking for anticipation and distance control',
    venue: '20m straight flat pavement',
    animType: 'glide_stop',
    animCaption: 'Watch: Alternate strides, then initiate braking 3m before the target line to stop cleanly.',
    videos: LESSONS[5].videos,
    drills: [
      { id: '6-1', title: 'Target Line Braking (10 runs)', detail: 'Pick a tile line 20m away, glide toward it, and start braking 3m early to stop right before it.' },
      { id: '6-2', title: 'Random Stop Cue (8 runs)', detail: 'On a sudden "Stop!" cue, transition from stride to braking stance within 1 second.' },
      { id: '6-3', title: 'Speed vs. Stopping Distance Test', detail: 'Test slow vs. medium speeds to learn your required braking distance.' },
    ],
    cues: [
      'Finish striding and bring feet parallel before starting your brake.',
      'Keep eyes on the target line and start braking early.',
      'Switch to a V-stance once stopped so you do not roll.',
    ],
    mistakes: [
      { mistake: 'Waiting until the last second to brake', fix: 'Better to stop 1m early than panic at the line.' },
      { mistake: 'Twisting hips while braking', fix: 'Keep both knees pointing straight ahead.' },
    ],
    passCriteria: [
      'Glide 15–20m and stop cleanly before the target line',
      'React reflexively into braking stance on random stop cues',
    ],
    dryLandDrill: {
      title: 'Off-Skates Mimic: Quick March & Freeze Squat',
      cue: 'Jog in place in sneakers; on a sudden parent "Stop!" cue, drop into a low freeze squat within 1 second.',
      durationSec: 60,
    },
    reviewDrill: {
      title: 'Quick Recall: 10m Alternating Stride (2 runs)',
      detail: 'Do two relaxed 10m runs of left-right push & glide to lock in your stride rhythm.',
      fromLessonId: 5,
    },
    gameDrill: {
      title: 'Red Light, Green Light',
      durationMin: 3,
      rules: '"Green Light!" = stride forward; "Yellow Light!" = feet parallel & slow down; "Red Light!" = complete brake stop + V-lock within 1–2 seconds!',
      parentRole: 'Call out colors at random intervals ahead of the child to train audio reaction and braking control.',
    },
    requiredLessonIds: [1, 4],
  },
  {
    id: 7,
    week: 3,
    weekTitle: 'Stage 3: Stable Turns & One-Foot Control',
    title: 'Lesson 7: A-Frame Wide Turn & Clock Turn',
    subtitle: 'The safest beginner turn! Steer smoothly from a wide, stable stance while controlling speed',
    venue: 'Wide open plaza',
    animType: 'a_frame_turn',
    animCaption: 'Watch: Open skates wider than shoulders in a bent-knee A-frame; press the outer foot’s inside edge to arc smoothly.',
    videos: LESSONS[6].videos,
    drills: [
      { id: '7-1', title: 'In-Place Clock Stepping Turn (2 full circles each way)', detail: 'Hold a low V-stance and take small steps like clock hands to rotate 90°–180° left and right.', animType: 'penguin' },
      { id: '7-2', title: 'A-Frame Left Wide Arc (10 reps)', detail: 'Roll slowly with feet wider than shoulders and knees bent; look left and press onto your right inside edge to arc left.', animType: 'a_frame_turn' },
      { id: '7-3', title: 'A-Frame Right Wide Arc (10 reps)', detail: 'Keep the wide bent-knee base; look right and press onto your left inside edge to arc smoothly right.', animType: 'a_frame_turn' },
    ],
    cues: [
      'A wide stance gives four-wheel stability so skates never cross or trip.',
      'To turn left, press the inside edge of your right skate; to turn right, press the inside edge of your left skate.',
      'Lead with your eyes and head toward the exit — shoulders naturally follow.',
    ],
    mistakes: [
      { mistake: 'Feet too close together causing skate tips to bump', fix: 'Keep skates slightly wider than shoulder width in a low A-frame.' },
      { mistake: 'Standing too tall to steer', fix: 'Bend knees deeper so inside wheel edges grip the pavement.' },
    ],
    passCriteria: [
      'Rotate 180° cleanly left and right using small clock steps',
      'Carve smooth left and right arcs in a wide A-frame stance without tripping',
    ],
    dryLandDrill: {
      title: 'Off-Skates Mimic: Wide A-Frame Weight Shift',
      cue: 'Squat wider than shoulders; look left while pressing weight onto right inside edge, then look right and press left (8 reps).',
      durationSec: 60,
    },
    reviewDrill: {
      title: 'Quick Recall: Glide into Target Stop (2 runs)',
      detail: 'Before turning, glide 10m and execute 2 clean stops to confirm speed control.',
      fromLessonId: 6,
    },
    gameDrill: {
      title: 'Big Circle Treasure Loop',
      durationMin: 3,
      rules: 'Set 4 water bottles in a large circle. Skate around the outside using A-frame turns for 2 laps clockwise and 2 laps counter-clockwise!',
      parentRole: 'Stand in the center of the circle as the "steering tower", cueing "Eyes on the next bottle, bend knees!"',
    },
    requiredLessonIds: [1, 4],
  },
  {
    id: 8,
    week: 3,
    weekTitle: 'Stage 3: Stable Turns & One-Foot Control',
    title: 'Lesson 8: Scissor Stance & Parallel Turns',
    subtitle: 'Level up from A-frame! Use the super-stable scissor stance to carve smooth parallel arcs',
    venue: 'Wide open plaza',
    animType: 'scissor_turn',
    animCaption: 'Watch: To turn left, lead with left skate in scissor stance, lean knees & weight left, and look into the turn.',
    videos: [
      { tab: 'Parallel Scissor Turn', id: 'UlbyEYIq8Dk', title: 'Parallel Scissor Turn — Youzi Skating' },
      { tab: 'How to Turn (SIKANA)', id: 'ULE7U3I4LsI', title: 'How to Turn — SIKANA Inline Skating' },
    ],
    drills: [
      { id: '8-1', title: 'Straight Scissor Glide (5 runs each side)', detail: 'Stagger skates half a boot front-to-back while gliding to feel extra fore-aft stability.' },
      { id: '8-2', title: 'Left Scissor Wide Arc (10 reps)', detail: 'Left skate forward in scissor stance; lean knees and body smoothly to the left.' },
      { id: '8-3', title: 'Right Scissor Wide Arc (10 reps)', detail: 'Right skate forward in scissor stance; lean knees and body smoothly to the right.' },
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
      'Carve controlled wide parallel arcs to both left and right',
    ],
    dryLandDrill: {
      title: 'Off-Skates Mimic: Scissor Stance & Knee Lean',
      cue: 'Step left foot ahead in scissor stance and lean head + both knees left for 3s; switch right foot ahead and lean right.',
      durationSec: 60,
    },
    reviewDrill: {
      title: 'Quick Recall: A-Frame Left & Right Arcs (1 each)',
      detail: 'Carve one wide left and one wide right A-frame arc to warm up eye-lead steering.',
      fromLessonId: 7,
    },
    gameDrill: {
      title: 'Train Around the Bend',
      durationMin: 3,
      rules: 'Parent jogs ahead in big sweeping curves as the "locomotive" while the child follows 2m behind as the "train car", matching scissor turns!',
      parentRole: 'Call out "Left curve — left foot forward!" right before each turn.',
    },
    requiredLessonIds: [1, 4],
  },
  {
    id: 9,
    week: 3,
    weekTitle: 'Stage 3: Stable Turns & One-Foot Control',
    title: 'Lesson 9: One-Foot Balance Glide',
    subtitle: 'The key milestone for graceful skating and prerequisite for T-stop',
    venue: 'Flat smooth pavement',
    animType: 'single_foot',
    animCaption: 'Watch: Stack center of mass directly over the support skate, lift the other skate 1 cm, and glide straight.',
    videos: LESSONS[8].videos,
    drills: [
      { id: '9-1', title: 'Static One-Foot Balance (15s each side)', detail: 'Stack weight over one skate with wheels vertical to the ground (no inward collapse).' },
      { id: '9-2', title: '1-Second Micro-Lift Glide (10 reps each)', detail: 'Glide forward, lock weight on support leg, and lift the free skate 1 cm for 1 second.' },
      { id: '9-3', title: '2–3 Second Straight One-Foot Glide (10 reps each)', detail: 'Extend straight one-foot glide without curving or wobbling.' },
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
    dryLandDrill: {
      title: 'Off-Skates Mimic: Single-Leg Balance (15s/side)',
      cue: 'In sneakers, align belly button, knee, and ankle vertically on one leg while hovering the other foot for 15s per side.',
      durationSec: 60,
    },
    reviewDrill: {
      title: 'Quick Recall: Straight Scissor Lead Switches (2 runs)',
      detail: 'Glide straight switching left-lead and right-lead scissor stances smoothly twice.',
      fromLessonId: 8,
    },
    gameDrill: {
      title: 'Flamingo Count-Up Challenge',
      durationMin: 3,
      rules: 'Take two pushes, lift one skate 1 cm, and count aloud ("1, 2, 3...") to beat your personal best record on both left and right legs!',
      parentRole: 'Count aloud together and cheer whenever the support wheels stay straight and vertical.',
    },
    requiredLessonIds: [1, 4],
  },
  {
    id: 10,
    week: 4,
    weekTitle: 'Stage 4: Speed Control & Outdoor Street',
    title: 'Lesson 10: S-Turns, Plow Stop & Slope Lock',
    subtitle: 'Control speed with linked S-turns, plow braking, and safe hill-stop stances',
    venue: 'Wide open plaza',
    animType: 's_plow',
    animCaption: 'Watch: Link wide S-turns to shed speed, widen feet into an inverted-V plow stop, then V/T-lock on slopes.',
    videos: LESSONS[9].videos,
    drills: [
      { id: '10-1', title: 'Linked S-Turns (5 runs)', detail: 'Alternate left and right scissor turns smoothly to control downhill or cruise speed.' },
      { id: '10-2', title: 'Plow Stop Drill (10 reps)', detail: 'Widen feet beyond shoulder width, squat deep, and angle toes inward to scrub speed.' },
      { id: '10-3', title: 'S-Turns into Plow Stop + Slope Lock (8 runs)', detail: 'Link 2 S-turns to slow down, finish with a plow stop, then immediately V-lock or T-lock so you never roll on slopes.' },
    ],
    cues: [
      'Open feet wider than shoulders before turning toes in so tips do not collide.',
      'Sit hips back and press knees inward onto inner wheel edges for friction.',
      'On any gentle slope, lock skates in a wide V or perpendicular T as soon as you stop.',
    ],
    mistakes: [
      { mistake: 'Skates too close together causing tips to bump', fix: 'Widen stance past shoulders first, then angle toes inward.' },
      { mistake: 'Standing too tall to generate friction', fix: 'Bend knees deeper — lower squat means stronger braking.' },
    ],
    passCriteria: [
      'Link 4+ smooth alternating S-turns',
      'Slow down cleanly with plow stop and lock skates automatically after stopping',
    ],
    dryLandDrill: {
      title: 'Off-Skates Mimic: S-Sway into Wide Plow Squat',
      cue: 'Sway through 4 scissor leans, then jump feet wide past shoulders with toes angled in for a deep plow squat hold.',
      durationSec: 60,
    },
    reviewDrill: {
      title: 'Quick Recall: 2-Second Straight One-Foot Glides (2 each)',
      detail: 'Complete two 2-second straight one-foot glides per side to confirm edge alignment.',
      fromLessonId: 9,
    },
    gameDrill: {
      title: 'Ski Slalom Run',
      durationMin: 3,
      rules: 'Pretend you are skiing down a mountain! Carve 4 big S-turns, then shout "Plow Stop!" and squat low to stop inside the finish box.',
      parentRole: 'Stand at the finish box reminding "Turns first, wide plow second!"',
    },
    requiredLessonIds: [1, 4],
  },
  {
    id: 11,
    week: 4,
    weekTitle: 'Stage 4: Speed Control & Outdoor Street',
    title: 'Lesson 11: T-Stop Breakdown',
    subtitle: 'Essential braking skill even without a heel brake',
    venue: 'Flat smooth pavement',
    animType: 't_stop',
    animCaption: 'Watch: Keep 90% weight on the straight gliding front skate; drag rear skate perpendicular behind heel in a T.',
    videos: LESSONS[10].videos,
    drills: [
      { id: '11-1', title: 'Static T-Pose & Weight Feel (10 reps)', detail: 'Stand on bent front leg and place rear skate perpendicular behind heel; feel 90% weight in front.' },
      { id: '11-2', title: 'Feather-Light Drag Touch (10 reps)', detail: 'Glide on front skate and lightly brush the rear wheels on pavement for 1 second.' },
      { id: '11-3', title: 'Full T-Stop Deceleration (10 reps)', detail: 'Gradually increase rear-wheel friction while keeping front skate straight until stopped.' },
    ],
    cues: [
      '90% of weight stays on the front skate! The rear foot only brushes the ground.',
      'Keep rear skate close behind the front heel at a 90° T-angle.',
      'Keep all 4 rear wheels touching evenly to avoid flat-spotting one wheel.',
    ],
    mistakes: [
      { mistake: 'Spinning in circles during T-stop', fix: 'Rear foot is too far out or pressed too hard — tuck it behind the heel and lighten pressure.' },
      { mistake: 'Front skate wandering off line', fix: 'Revisit Lesson 9 one-foot straight glides for 5 minutes.' },
    ],
    passCriteria: [
      'Decelerate smoothly in a straight line using T-stop at slow/medium speed',
      'No unwanted spinning during the stop',
    ],
    dryLandDrill: {
      title: 'Off-Skates Mimic: 90% Front-Leg Load & Rear T-Tap',
      cue: 'Stand on bent front leg carrying 90% weight and lightly tap the rear foot perpendicular behind the heel.',
      durationSec: 60,
    },
    reviewDrill: {
      title: 'Quick Recall: 3-Second One-Foot Glide Check (2 each)',
      detail: 'Solid T-stops depend on a steady front leg — glide straight 3 seconds per side before starting.',
      fromLessonId: 9,
    },
    gameDrill: {
      title: 'Feather-Drag No-Spin Challenge',
      durationMin: 3,
      rules: 'Glide along a straight tile seam and brake gently with a T-stop. Stay on the line without spinning to earn a gold star!',
      parentRole: 'Watch from the side and cue "90% weight in front, feather-light drag in back!"',
    },
    requiredLessonIds: [1, 4, 9],
  },
  {
    id: 12,
    week: 4,
    weekTitle: 'Stage 4: Speed Control & Outdoor Street',
    title: 'Lesson 12: Slalom, Crack Crossing & Street Graduation',
    subtitle: 'Master real-world obstacles and enjoy a confident park greenway graduation glide!',
    venue: 'Plaza cones / park greenway',
    animType: 'free_skate',
    animCaption: 'Watch: Weave cones with small S-turns, cross cracks in wide scissor stance, and flow through a park graduation ride.',
    videos: LESSONS[11].videos,
    drills: [
      { id: '12-1', title: 'Water-Bottle Slalom (2m spacing, 5 runs)', detail: 'Set 4–5 bottles and weave smoothly around each using scissor weight shifts.', animType: 'slalom_crack' },
      { id: '12-2', title: 'Scissor Stance Over Cracks (10 reps)', detail: 'Before hitting a tile seam or tactile strip, stagger feet wide fore-to-back and soften knees.', animType: 'slalom_crack' },
      { id: '12-3', title: '15-Minute Park Graduation Cruise & Etiquette', detail: 'Link strides, turns, crack crossings, S-turns, and clean stops while scanning and yielding to pedestrians.', animType: 'free_skate' },
    ],
    cues: [
      'Always use a wide front-back scissor stance over seams, grates, or rough patches.',
      'Look ahead at the next cone, not down at the bottle under your feet.',
      'Control speed with S-turns or brakes before any slope, and always yield to pedestrians.',
    ],
    mistakes: [
      { mistake: 'Rolling over cracks with parallel feet and tripping forward', fix: 'Automatically stagger feet into scissor stance whenever surface changes.' },
      { mistake: 'Skating faster than your braking ability', fix: 'Never out-skate your stopping distance — safety keeps you skating longer.' },
    ],
    passCriteria: [
      'Weave through 4 cones cleanly and cross pavement seams in a low scissor stance',
      'Skate continuously for 15+ minutes linking turns and stops smoothly — graduated!',
    ],
    dryLandDrill: {
      title: 'Off-Skates Mimic: Wide Scissor Shock-Absorber Bounces',
      cue: 'Take a wide fore-and-aft scissor stance and do 10 gentle knee-absorbing bounces to mimic crossing pavement cracks.',
      durationSec: 60,
    },
    reviewDrill: {
      title: 'Quick Recall: 2 Clean Brake Checks (Heel/Plow + T-Stop)',
      detail: 'Before your graduation cruise, execute 2 controlled straight stops on flat ground.',
      fromLessonId: 11,
    },
    gameDrill: {
      title: 'Mini Skate Graduation Relay',
      durationMin: 4,
      rules: 'Build a mini graduation course: weave 4 cones → scissor-cross 2 seams → glide the greenway → finish with your best stop and a parent high-five!',
      parentRole: 'Film the graduation run on your phone and celebrate at the finish line!',
    },
    requiredLessonIds: [1, 4, 8, 9],
  },
];

const NO_BRAKE_L4_EN: Partial<Lesson> = {
  title: 'Lesson 4: Core Braking Safety (Plow Stop + Grass Run-Out)',
  subtitle: 'For skates without a heel brake: master wide inverted-V plow braking and grass run-outs before striding!',
  animType: 's_plow',
  animCaption: 'Watch: Widen skates past shoulders, squat low, and angle toes in (inverted V) to plow stop; run out onto grass if needed.',
  videos: [
    { tab: 'Plow Stop Tutorial', id: 'n41gEIe0oHc', title: 'Plow Stop — SIKANA Inline Skating' },
  ],
  drills: [
    { id: '4-1-nb', title: 'Static Wide Inverted-V Plow Pose (15 reps)', detail: 'Stand wider than shoulders, sit hips back, bend knees deep, and point toes inward to feel inner-edge grip.', animType: 's_plow' },
    { id: '4-2-nb', title: 'Slow-Speed Plow Deceleration (10 reps)', detail: 'Roll slowly, open wide into inverted-V plow stance, and press inner edges evenly until stopped.', animType: 's_plow' },
    { id: '4-3-nb', title: 'Grass Run-Out + V-Lock Stop (8 reps)', detail: 'Practice rolling calmly onto grass with quick jogging steps, plus V-locking wheels after stopping on pavement.', animType: 'grass_stop' },
  ],
  cues: [
    'Always widen feet past shoulder width BEFORE turning toes inward so skate tips do not bump.',
    'The lower you squat and sit hips back, the stronger your inner-edge braking friction.',
    'If ever going too fast outdoors, steer calmly onto grass and jog to a stop.',
  ],
  mistakes: [
    { mistake: 'Skates too close together causing tips to collide', fix: 'Push skates wide past shoulders first, then turn toes in.' },
    { mistake: 'Standing too tall to slow down', fix: 'Bend knees into a deep squat to double wheel friction.' },
  ],
  passCriteria: [
    'Slow down and stop cleanly at slow/medium speed using a wide plow stop',
    'Stay calm rolling onto grass for an emergency run-out and V-lock after stopping',
  ],
};

export function getLessons(locale: Locale, hasHeelBrake = true): Lesson[] {
  const base = locale === 'en' ? LESSONS_EN : LESSONS;
  if (hasHeelBrake) return base;
  const override = locale === 'en' ? NO_BRAKE_L4_EN : NO_BRAKE_L4_ZH;
  return base.map((lesson) => (lesson.id === 4 ? { ...lesson, ...override } : lesson));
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
