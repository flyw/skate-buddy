import type { Locale } from '../types/skating';
import {
  COOLDOWN_COACHING,
  COOLDOWN_TIMELINE_VOICE,
  L1_MODULE_COACHING,
  LESSON_COACHING,
  PREP_COACHING,
  REVIEW_COACHING,
  WARMUP_TIMELINE_VOICE,
  type DualCoachScript,
} from './coaching';

const PREP_COACHING_EN: DualCoachScript = {
  learnerCue:
    'Sit steady first! Put on knee pads, elbow pads, and skates, then wrist guards and helmet last. Make sure the cuff hugs your ankles tightly!',
  helperCue:
    'Tighten the laces and top buckle, wiggle the cuff to verify zero ankle wobble, and confirm the wrist-guard splints sit flat against the inner palms.',
  voiceStart:
    'Pre-skate prep! Child, sit steady and put on pads and skates. Parent, double-check the top cuff buckle and wrist-guard splints.',
};

const WARMUP_TIMELINE_VOICE_EN: Record<number, string> = {
  240: 'Minute 2: Circle both ankles 10 times each way; parent lightly steady shoulders.',
  180: 'Minute 3: Feet together, knees slightly bent, circle knees clockwise and counter-clockwise.',
  120: 'Minute 4: Hands on hips, make big smooth hip circles to loosen up.',
  60: 'Final minute! Do 10 half-squats to warm up thighs before stepping onto the grass!',
};

const L1_MODULE_COACHING_EN: Record<string, DualCoachScript> = {
  m1: {
    learnerCue:
      'Kneel on both knees on grass, plant your right foot, push both hands on your right thigh to stand, and immediately hold a bent-knee V-stance!',
    helperCue:
      'Stand slightly in front and to the side. Never pull the child up by the wrists — lightly support under the arms or waist only if needed.',
    voiceStart:
      'Module 1 Knight Stand-Up! Plant your right foot, press hands on thigh, and stand into a bent-knee V-stance. Parent spot from the side without pulling wrists.',
    voiceMid: [
      'Remember: one knee up, hands on thigh, lean forward and stand into bent knees!',
      'Parent, cheer them on as they complete 3 to 5 independent stand-ups.',
    ],
  },
  m2: {
    learnerCue:
      'Heels together in a V-shape, push knees forward to cover your toe tips, hold hands out like carrying a big box, and look 5 meters ahead!',
    helperCue:
      'Crouch to the side to check if knees cover toe tips, and hold your hand 3 meters ahead as a visual target so they keep their head up.',
    voiceStart:
      'Golden Stance time! V-feet, knees covering toes, hands up in front. Parent check from the side that knees stay bent.',
    voiceMid: [
      'Check your knees! Did they straighten up? Bend down so knees cover your toes!',
      'Eyes up on your parent’s hand ahead — no looking down at your skates!',
    ],
  },
  m3: {
    learnerCue:
      'When losing balance, drop low fast, tip forward onto your knee pads first, and slide forward on bent arms with wrist guards!',
    helperCue:
      'Call out "Falling!" as a playful cue and encourage forward knee falls on grass. Never yank the child backward by their shirt.',
    voiceStart:
      'Safe Falling practice! Drop low fast, land forward on knee pads first, and slide on bent arms with wrist guards.',
    voiceMid: [
      'Keep elbows slightly bent, tap wrist guards forward, then Knight Stand-Up right away!',
      'Parent, clap and celebrate every brave fall to erase fear!',
    ],
  },
  m4: {
    learnerCue:
      'Hold your bent-knee V-stance, shift all weight onto your left skate, and gently lift the right skate 2 to 3 cm for 1 second!',
    helperCue:
      'Stand one arm-length in front with hands ready to lightly spot, counting rhythm: "Press left, lift right, 1, 2, down!"',
    voiceStart:
      'Weight shift practice! Press full weight onto the left skate and lift the right skate 2 centimeters. Parent spot lightly from the front.',
    voiceMid: [
      'Take it slow — feel the support foot solid on the grass before lifting!',
      'Parent, count the rhythm: press left, lift right, one, two, down!',
    ],
  },
  m5: {
    learnerCue:
      'Take tiny V-shape penguin steps forward. Whenever you hear "Stop!", grab both knees and drop into a low squat!',
    helperCue:
      'Walk backward 2 meters ahead as a guide and call random "Stop!" cues to train the reflex knee-grab squat.',
    voiceStart:
      'Grass Penguin & Emergency Squat! Take tiny V-steps forward, and drop into a knee-grab squat whenever you hear Stop!',
    voiceMid: [
      'Tiny steps, plant each V-foot solidly before switching!',
      'Emergency stop! Stop! Grab your knees and squat low right now!',
      'Awesome! Stand back up and keep eyes on your parent ahead!',
    ],
    randomStop: true,
  },
};

const LESSON_COACHING_EN: Record<number, DualCoachScript> = {
  1: L1_MODULE_COACHING_EN.m1,
  2: {
    learnerCue: 'Welcome to smooth pavement! Keep a 45-degree V-stance, take tiny steps, and plant each skate solidly.',
    helperCue: 'Walk beside the child with hands hovering near the waist or shoulders — never drag them forward by both hands.',
    voiceStart: 'Hard-ground Penguin Walk! Keep your V-stance, tiny steps, eyes ahead. Parent spot beside them.',
    voiceMid: [
      'Keep toes turned out in a V, not parallel!',
      'Bend knees slightly and shift weight before lifting each foot.',
    ],
  },
  3: {
    learnerCue: 'Keep both skates on the ground! Turn toes out to push wide, then turn toes in and squeeze thighs together like lemons!',
    helperCue: 'Stand 3 meters ahead as the finish target and cue "Squeeze back together!" when skates go past shoulder width.',
    voiceStart: 'Lemon sculling! Keep wheels on the ground, push wide past shoulders, then turn toes in to close.',
    voiceMid: [
      'Don’t split too wide — turn toes inward right after shoulder width!',
      'Keep upper body steady while legs trace smooth circles.',
    ],
  },
  4: {
    learnerCue: 'Push sideways-back with your left skate, ride the glide on your right skate, then bring feet together before switching!',
    helperCue: 'Count seconds 5 meters ahead to encourage longer glides after each push.',
    voiceStart: 'Push & Glide! Push sideways-back, ride your gliding skate, and recover feet together!',
    voiceMid: [
      'Avoid choppy walking steps — commit weight onto the gliding skate!',
      'Bring the pushing foot back close to your gliding ankle.',
    ],
  },
  5: {
    learnerCue: 'Slide your right brake skate half a boot forward, sit 80% weight onto your bent left leg, and lift your right toes!',
    helperCue: 'Watch from the side to verify the rear knee is deeply bent; start slow before building speed.',
    voiceStart: 'Heel Brake! Sit weight onto your bent rear leg, advance right skate half a boot, and lift toes to brake.',
    voiceMid: [
      'Keep 80% weight on the rear leg! Hands forward, never lean back.',
      'Drop hips low first, then apply smooth, even heel pressure.',
    ],
  },
  6: {
    learnerCue: 'Alternate strides smoothly, then finish striding 3 meters before the line and drop into your heel brake!',
    helperCue: 'Stand near the target line as a signal caller, giving early reminders or random "Stop!" cues.',
    voiceStart: 'Alternating Glide & Random Stop! Eyes on the target line and react fast to stop cues!',
    voiceMid: [
      'Bring feet parallel before extending your brake skate!',
      'Random stop! Stop! Squat low and press the heel brake!',
      'Switch to a V-stance once stopped so you stay planted.',
    ],
    randomStop: true,
  },
  7: {
    learnerCue: 'Remember: lead with the foot on the turn side! Left turn means left foot forward in scissor stance, knees leaning left!',
    helperCue: 'Stand inside the curve to guide their gaze: "Look at me first, head leads the turn!"',
    voiceStart: 'Scissor Turns! Lead with the inside foot and lean both knees smoothly into the curve!',
    voiceMid: [
      'Look where you want to go — keep eyes off your skates!',
      'Lean knees and hips together into the turn, not just your shoulders.',
    ],
  },
  8: {
    learnerCue: 'Stack belly button, support knee, and skate in one vertical line, and lift the free foot just 1 cm!',
    helperCue: 'Check from the front or back that the support wheels stay vertical; tighten the cuff if the ankle collapses inward.',
    voiceStart: 'One-Foot Glide! Stack weight over the support skate and lift the other foot just 1 centimeter!',
    voiceMid: [
      'Keep the lifted skate close to your support ankle.',
      'Hold your support ankle upright — don’t let it cave inward!',
    ],
  },
  9: {
    learnerCue: 'Link wide S-turns to shed speed, then widen feet beyond shoulders, squat low, and angle toes in for a plow stop!',
    helperCue: 'Remind them to open feet wider than shoulders first so skate tips do not bump.',
    voiceStart: 'S-Turns & Plow Stop! Carve smooth S-turns, then widen feet and angle toes in low to brake!',
    voiceMid: [
      'Squat lower for stronger braking friction!',
      'Open wider than shoulders before turning toes inward.',
    ],
  },
  10: {
    learnerCue: 'Keep 90% weight on the bent front skate gliding straight, and lightly brush the rear skate perpendicular behind your heel!',
    helperCue: 'Check if they spin when braking — if so, tuck the rear skate closer behind the heel with lighter pressure.',
    voiceStart: 'T-Stop! Keep 90% weight on the front skate and lightly brush the rear wheels in a T!',
    voiceMid: [
      'Weight stays on the front skate! Rear foot only brushes the ground.',
      'Keep all four rear wheels touching evenly.',
    ],
  },
  11: {
    learnerCue: 'Look at the next cone while weaving; switch to a wide front-back scissor stance with soft knees over cracks!',
    helperCue: 'Space 4 bottles 2 meters apart and call out "Cracks ahead, scissor stance!" before rough patches.',
    voiceStart: 'Slalom & Cracks! Look ahead to the next cone, and stagger into scissor stance over seams!',
    voiceMid: [
      'Soften knees like shock absorbers over bumps and seams!',
      'Coast over cracks — never push off on uneven ground.',
    ],
  },
  12: {
    learnerCue: 'Flow smoothly through strides, scissor turns, S-turns, and brakes — relax your shoulders and enjoy the wind!',
    helperCue: 'Ride alongside in a safe park zone and remind them to scan early for pedestrians and bikes.',
    voiceStart: 'Graduation Free Skate! Relax your shoulders and link everything you learned!',
    voiceMid: [
      'Scan ahead for pedestrians and control speed before any slope!',
      'Parent, give a big cheer — almost graduated!',
    ],
  },
};

const COOLDOWN_COACHING_EN: DualCoachScript = {
  learnerCue: 'Take off your skates, walk 1 minute in sneakers, and stretch both calves and quads with your parent!',
  helperCue: 'Hold hands or steady shoulders while counting stretch seconds together, and praise their effort today.',
  voiceStart: 'Cooldown Stretch! Walk 1 minute in sneakers, then stretch calves and thighs together.',
};

const COOLDOWN_TIMELINE_VOICE_EN: Record<number, string> = {
  240: 'Minute 2: Hold a wall or parent and stretch your left calf for 30 seconds.',
  180: 'Minute 3: Switch legs and stretch your right calf with steady breaths.',
  120: 'Minute 4: Steady on your parent’s shoulder and pull your left foot back to stretch the quad.',
  60: 'Final minute: Switch to your right quad stretch — almost done for today!',
};

const REVIEW_COACHING_EN: DualCoachScript = {
  learnerCue: 'Think about your coolest move and what felt tricky, then check off your progress with your parent!',
  helperCue: 'Praise one specific win from today first, then write a short practice note together.',
  voiceStart: 'Review time! Parent, start by praising one specific win today, then review check-ins together.',
};

export function getCoachingData(locale: Locale) {
  if (locale === 'en') {
    return {
      PREP_COACHING: PREP_COACHING_EN,
      WARMUP_TIMELINE_VOICE: WARMUP_TIMELINE_VOICE_EN,
      L1_MODULE_COACHING: L1_MODULE_COACHING_EN,
      LESSON_COACHING: LESSON_COACHING_EN,
      COOLDOWN_COACHING: COOLDOWN_COACHING_EN,
      COOLDOWN_TIMELINE_VOICE: COOLDOWN_TIMELINE_VOICE_EN,
      REVIEW_COACHING: REVIEW_COACHING_EN,
    };
  }
  return {
    PREP_COACHING,
    WARMUP_TIMELINE_VOICE,
    L1_MODULE_COACHING,
    LESSON_COACHING,
    COOLDOWN_COACHING,
    COOLDOWN_TIMELINE_VOICE,
    REVIEW_COACHING,
  };
}
