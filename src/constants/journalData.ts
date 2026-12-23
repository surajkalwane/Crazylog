import type {
  ActivityCategory,
  ActivityTag,
  EmotionOption,
  JournalEntry,
  MoodCharacterMeta,
  MoodId,
  MoodMeta,
  MoodPackId,
  MoodPackMeta,
  ThemeMeta,
} from '../types/journal';

export const MAX_PHOTOS_PER_ENTRY = 4;

export const EMOTION_OPTIONS: EmotionOption[] = [
  { id: 'calm', label: 'Calm', tone: 'calm' },
  { id: 'grateful', label: 'Grateful', tone: 'bright' },
  { id: 'proud', label: 'Proud', tone: 'bright' },
  { id: 'energized', label: 'Energized', tone: 'bright' },
  { id: 'focused', label: 'Focused', tone: 'calm' },
  { id: 'inspired', label: 'Inspired', tone: 'bright' },
  { id: 'cozy', label: 'Cozy', tone: 'calm' },
  { id: 'tired', label: 'Tired', tone: 'heavy' },
  { id: 'anxious', label: 'Anxious', tone: 'heavy' },
  { id: 'stressed', label: 'Stressed', tone: 'heavy' },
  { id: 'lonely', label: 'Lonely', tone: 'heavy' },
  { id: 'overwhelmed', label: 'Overwhelmed', tone: 'heavy' },
];

export const EMOTION_MAP: Record<string, EmotionOption> = EMOTION_OPTIONS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<string, EmotionOption>
);

export const MOOD_PACKS: MoodPackMeta[] = [
  {
    id: 'your-mix',
    name: 'Your Mix',
    tagline: 'Attached Favorites',
    description: 'Your hand-picked aesthetic avatars across wholesome, chill, moody, and late-night vibes.',
    characters: {
      radiant: {
        name: 'Red Stripe',
        role: 'Bold Mood',
        artwork: '/assets/aistudio/ff5ecfdcf4e2dcfd3ef46d87256efb9c_7aa38a9b.jpg',
        zoom: 1.06,
        objectPosition: '50% 40%',
      },
      good: {
        name: 'Gamer Cat',
        role: 'Late Night',
        artwork: '/assets/aistudio/f0123e14114d3627042aec273549350a_f8e8b3a8.jpg',
        zoom: 1.32,
        objectPosition: '28% 60%',
      },
      okay: {
        name: 'Double OK',
        role: 'Good Vibes',
        artwork: '/assets/aistudio/05e131e9b310fb1af825cda4e6b33fec_09d82343.jpg',
        zoom: 1.05,
        objectPosition: '50% 34%',
      },
      low: {
        name: 'Daisy Dusk',
        role: 'Quiet Calm',
        artwork: '/assets/aistudio/fccf996f13c5752df6b32ae216471dd3_0a8aef9f.jpg',
        zoom: 1.02,
        objectPosition: '50% 35%',
      },
      rough: {
        name: 'Elevator',
        role: 'Quiet Focus',
        artwork: '/assets/aistudio/dc084951ea2679149a478934fddaae3f_8692a002.jpg',
        zoom: 1.38,
        objectPosition: '52% 24%',
      },
    },
  },
  {
    id: 'doodles',
    name: 'Crown Doodles',
    tagline: '3D Vinyl Squad',
    description: 'Minimalist glossy 3D sock-puppet moods inspired by your red-crown peace-sign avatar.',
    characters: {
      radiant: {
        name: 'Gold Star',
        role: 'Big Energy',
        artwork: '/src/assets/images/doodle_radiant_1797763126535.jpg',
        zoom: 1.06,
      },
      good: {
        name: 'Red Crown',
        role: 'Peace Out',
        artwork: '/assets/aistudio/06ca4e8991799574c6283311e3e5990e_0dac84fe.jpg',
        zoom: 1.06,
      },
      okay: {
        name: 'Mug Life',
        role: 'Unbothered',
        artwork: '/src/assets/images/doodle_okay_1797763126860.jpg',
        zoom: 1.06,
      },
      low: {
        name: 'Raincloud',
        role: 'Slow Day',
        artwork: '/src/assets/images/doodle_low_1797763125845.jpg',
        zoom: 1.06,
      },
      rough: {
        name: 'Steam Out',
        role: 'Done With It',
        artwork: '/src/assets/images/doodle_rough_1797763129231.jpg',
        zoom: 1.06,
      },
    },
  },
  {
    id: 'chill',
    name: 'After Hours',
    tagline: 'Cozy & Meme',
    description: 'Golden-hour iced coffee, sunglasses attitude, late-night playlists, and glowing dusk skies.',
    characters: {
      radiant: {
        name: 'Rooftop Bear',
        role: 'Golden Hour',
        artwork: '/src/assets/images/bear_radiant_1797763130133.jpg',
        zoom: 1.06,
      },
      good: {
        name: 'Shades Cat',
        role: 'Too Cool',
        artwork: '/src/assets/images/bw_shades_cat_1797763130900.jpg',
        zoom: 1.65,
        objectPosition: '50% 34%',
      },
      okay: {
        name: 'Elevator',
        role: 'Quiet Focus',
        artwork: '/assets/aistudio/dc084951ea2679149a478934fddaae3f_8692a002.jpg',
        zoom: 1.38,
        objectPosition: '52% 24%',
      },
      low: {
        name: 'Daisy Dusk',
        role: 'Quiet Calm',
        artwork: '/assets/aistudio/fccf996f13c5752df6b32ae216471dd3_0a8aef9f.jpg',
        zoom: 1.02,
        objectPosition: '50% 35%',
      },
      rough: {
        name: 'Gamer Cat',
        role: 'Late Night',
        artwork: '/assets/aistudio/f0123e14114d3627042aec273549350a_f8e8b3a8.jpg',
        zoom: 1.32,
        objectPosition: '28% 60%',
      },
    },
  },
];

export const MOOD_PACK_MAP: Record<MoodPackId, MoodPackMeta> = MOOD_PACKS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<MoodPackId, MoodPackMeta>
);

export const DEFAULT_MOOD_PACK: MoodPackId = 'your-mix';

export const MOOD_CHARACTERS: Record<MoodId, MoodCharacterMeta> =
  MOOD_PACK_MAP[DEFAULT_MOOD_PACK].characters;


export const MOODS: MoodMeta[] = [
  {
    id: 'radiant',
    label: 'Radiant',
    shortLabel: 'Radiant',
    score: 5,
    fill: '#F5C453',
    shade: '#E0A62C',
    cheek: '#F29A85',
    ink: '#3C2D12',
    softBg: '#FDF4DC',
    darkSoftBg: 'rgba(245, 196, 83, 0.16)',
  },
  {
    id: 'good',
    label: 'Good',
    shortLabel: 'Good',
    score: 4,
    fill: '#74C693',
    shade: '#4FA972',
    cheek: '#EF9F9C',
    ink: '#1A3425',
    softBg: '#E6F6EC',
    darkSoftBg: 'rgba(116, 198, 147, 0.16)',
  },
  {
    id: 'okay',
    label: 'Okay',
    shortLabel: 'Okay',
    score: 3,
    fill: '#86B8DC',
    shade: '#5C96C0',
    cheek: '#E6A8BA',
    ink: '#192E3F',
    softBg: '#E8F2FA',
    darkSoftBg: 'rgba(134, 184, 220, 0.16)',
  },
  {
    id: 'low',
    label: 'Low',
    shortLabel: 'Low',
    score: 2,
    fill: '#A999CF',
    shade: '#8674B2',
    cheek: '#DDA1B9',
    ink: '#261E38',
    softBg: '#EFEBF9',
    darkSoftBg: 'rgba(169, 153, 207, 0.16)',
  },
  {
    id: 'rough',
    label: 'Rough',
    shortLabel: 'Rough',
    score: 1,
    fill: '#DF8283',
    shade: '#C25F61',
    cheek: '#EFA39A',
    ink: '#3C1B1C',
    softBg: '#FAE8E8',
    darkSoftBg: 'rgba(223, 130, 131, 0.16)',
  },
];

export const MOOD_MAP: Record<MoodId, MoodMeta> = MOODS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<MoodId, MoodMeta>
);

export const THEMES: ThemeMeta[] = [
  {
    id: 'light',
    name: 'White Mode',
    description: 'Pure white canvas with crisp high-contrast ink and clean hairline surfaces.',
    isDark: false,
    swatches: ['#ffffff', '#f4f4f5', '#18181b', '#71717a'],
  },
  {
    id: 'dark',
    name: 'AMOLED Dark',
    description: 'True #000000 pitch-black canvas crafted for OLED screens and late-night writing.',
    isDark: true,
    swatches: ['#000000', '#0a0a0c', '#ffffff', '#848490'],
  },
];

export const ACTIVITY_CATEGORIES: ActivityCategory[] = [
  'Weather',
  'Social',
  'Self-Care',
  'Life',
];

export const DEFAULT_TAGS: ActivityTag[] = [
  // Weather
  { id: 'sunny', label: 'Sunny', category: 'Weather', iconName: 'Sun' },
  { id: 'cloudy', label: 'Cloudy', category: 'Weather', iconName: 'Cloud' },
  { id: 'rainy', label: 'Rainy', category: 'Weather', iconName: 'CloudRain' },
  { id: 'windy', label: 'Windy', category: 'Weather', iconName: 'Wind' },
  // Social
  { id: 'friends', label: 'Friends', category: 'Social', iconName: 'Users' },
  { id: 'family', label: 'Family', category: 'Social', iconName: 'Home' },
  { id: 'partner', label: 'Partner', category: 'Social', iconName: 'Heart' },
  { id: 'solo', label: 'Solo Time', category: 'Social', iconName: 'Coffee' },
  // Self-Care
  { id: 'exercise', label: 'Exercise', category: 'Self-Care', iconName: 'Dumbbell' },
  { id: 'walk', label: 'Walk', category: 'Self-Care', iconName: 'Footprints' },
  { id: 'reading', label: 'Reading', category: 'Self-Care', iconName: 'BookOpen' },
  { id: 'meditation', label: 'Mindful', category: 'Self-Care', iconName: 'Sparkles' },
  { id: 'nap', label: 'Good Rest', category: 'Self-Care', iconName: 'Moon' },
  // Life
  { id: 'work', label: 'Work', category: 'Life', iconName: 'Briefcase' },
  { id: 'study', label: 'Study', category: 'Life', iconName: 'GraduationCap' },
  { id: 'cooking', label: 'Cooking', category: 'Life', iconName: 'Utensils' },
  { id: 'music', label: 'Music', category: 'Life', iconName: 'Music' },
  { id: 'movie', label: 'Movie', category: 'Life', iconName: 'Film' },
  { id: 'cleaning', label: 'Tidy Up', category: 'Life', iconName: 'Feather' },
  { id: 'hobby', label: 'Creative', category: 'Life', iconName: 'Palette' },
];

export const REFLECTION_PROMPTS: string[] = [
  'What small moment today made you pause and smile?',
  'Which part of today took the most energy, and what gave it back?',
  'What is one thing you would gently let go of before tomorrow?',
  'Who crossed your mind today, and why?',
  'Describe the atmosphere of your morning in two sentences.',
  'What went slightly better than you expected today?',
  'What helped you feel grounded when things felt busy?',
  'If today had a soundtrack, what song would fit best?',
];

export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function shiftDateKey(baseKey: string, offsetDays: number): string {
  const [y, m, d] = baseKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + offsetDays);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

/**
 * Generates deterministic, warm sample entries ending yesterday (so "Log Today" is inviting on first visit).
 */
export function createSeedEntries(todayKey: string): JournalEntry[] {
  const samples: Array<{
    offset: number;
    mood: MoodId;
    emotions?: string[];
    isBestDay?: boolean;
    tagIds: string[];
    note: string;
    gratitude: string;
    energy: number;
    sleepHours: number;
    waterCups: number;
  }> = [
    {
      offset: -1,
      mood: 'radiant',
      emotions: ['grateful', 'energized', 'cozy'],
      isBestDay: true,
      tagIds: ['sunny', 'friends', 'walk', 'cooking'],
      note: 'Went for a crisp afternoon walk through the park and cooked pasta together while listening to old records. Felt genuinely present for the first time all week.',
      gratitude: 'Unrushed laughter around the dinner table.',
      energy: 5,
      sleepHours: 8,
      waterCups: 7,
    },
    {
      offset: -2,
      mood: 'good',
      emotions: ['focused', 'calm'],
      tagIds: ['cloudy', 'work', 'solo', 'reading'],
      note: 'Cleared out the tricky project backlog before lunch. Spent the evening curled up with a warm mug and forty pages of my novel.',
      gratitude: 'A quiet hour before sunset with no notifications.',
      energy: 4,
      sleepHours: 7.5,
      waterCups: 6,
    },
    {
      offset: -3,
      mood: 'okay',
      emotions: ['cozy', 'tired'],
      tagIds: ['rainy', 'work', 'music'],
      note: 'Rain tapped against the window all afternoon. Meetings ran long, so I put on ambient piano after five and took things slowly.',
      gratitude: 'Rain sounds making the room feel cozy.',
      energy: 3,
      sleepHours: 6.5,
      waterCups: 5,
    },
    {
      offset: -4,
      mood: 'good',
      emotions: ['proud', 'energized'],
      tagIds: ['sunny', 'exercise', 'cooking', 'solo'],
      note: 'Finally tried that morning stretch routine before starting work. Made roasted vegetable soup for dinner and packed leftovers for tomorrow.',
      gratitude: 'My body feeling strong after moving early.',
      energy: 4,
      sleepHours: 7.5,
      waterCups: 8,
    },
    {
      offset: -5,
      mood: 'low',
      emotions: ['tired', 'overwhelmed'],
      tagIds: ['cloudy', 'work', 'nap'],
      note: 'Woke up groggy after a late night and felt a bit scattered. Kept my to-do list short and took a twenty-minute rest after dinner.',
      gratitude: 'Giving myself permission to do just the essentials.',
      energy: 2,
      sleepHours: 5.5,
      waterCups: 4,
    },
    {
      offset: -6,
      mood: 'radiant',
      emotions: ['grateful', 'inspired', 'calm'],
      isBestDay: true,
      tagIds: ['sunny', 'family', 'walk', 'hobby'],
      note: 'Visited family for lunch and brought my sketchbook along. Long conversation on the porch felt like a reset button.',
      gratitude: 'Hearing familiar stories and feeling supported.',
      energy: 5,
      sleepHours: 8.5,
      waterCups: 7,
    },
    {
      offset: -7,
      mood: 'good',
      emotions: ['cozy', 'calm'],
      tagIds: ['windy', 'cleaning', 'music', 'movie'],
      note: 'Tidied the desk, washed fresh sheets, and watched a comforting classic film with popcorn. Home feels lighter now.',
      gratitude: 'Clean space and fresh cotton sheets.',
      energy: 4,
      sleepHours: 8,
      waterCups: 6,
    },
    {
      offset: -9,
      mood: 'okay',
      emotions: ['focused'],
      tagIds: ['cloudy', 'study', 'solo'],
      note: 'Steady study block in the morning, though focus dipped around mid-afternoon. Reviewed notes calmly instead of forcing extra hours.',
      gratitude: 'Small steady progress adding up quietly.',
      energy: 3,
      sleepHours: 7,
      waterCups: 5,
    },
    {
      offset: -10,
      mood: 'rough',
      emotions: ['stressed', 'anxious', 'tired'],
      tagIds: ['rainy', 'work'],
      note: 'Everything felt a little louder and tighter than usual today. Logged off early, drank chamomile tea, and promised to restart fresh tomorrow.',
      gratitude: 'Knowing tough days pass cleanly into new mornings.',
      energy: 2,
      sleepHours: 5,
      waterCups: 3,
    },
    {
      offset: -11,
      mood: 'good',
      emotions: ['energized', 'grateful'],
      tagIds: ['sunny', 'friends', 'exercise'],
      note: 'Met up for an easy jog followed by iced tea. Funny how thirty minutes outside changes the entire shape of a week.',
      gratitude: 'Friends who check in without needing a reason.',
      energy: 4,
      sleepHours: 7.5,
      waterCups: 8,
    },
    {
      offset: -12,
      mood: 'radiant',
      emotions: ['inspired', 'calm', 'cozy'],
      tagIds: ['sunny', 'hobby', 'reading', 'solo'],
      note: 'Slow morning sketching by the window and finishing a chapter I loved. Zero rush, bright light on the table, full heart.',
      gratitude: 'Creative time purely for joy.',
      energy: 5,
      sleepHours: 8,
      waterCups: 6,
    },
    {
      offset: -14,
      mood: 'okay',
      emotions: ['calm'],
      tagIds: ['windy', 'work', 'cooking'],
      note: 'Average weekday rhythm—groceries, emails, a quick stir-fry. Felt balanced even if nothing stood out.',
      gratitude: 'Fresh herbs brightening up a simple meal.',
      energy: 3,
      sleepHours: 7,
      waterCups: 5,
    },
    {
      offset: -16,
      mood: 'good',
      emotions: ['calm', 'focused'],
      tagIds: ['sunny', 'walk', 'music', 'meditation'],
      note: 'Started the morning with ten quiet breaths and a loop around the neighborhood. Kept that calm pace through the afternoon.',
      gratitude: 'Morning stillness before the city wakes up.',
      energy: 4,
      sleepHours: 7.5,
      waterCups: 7,
    },
    {
      offset: -18,
      mood: 'low',
      emotions: ['lonely', 'tired'],
      tagIds: ['rainy', 'study', 'solo'],
      note: 'Rainy gray skies made motivation drag. Still finished one solid task and shut the laptop before eight.',
      gratitude: 'Warm lamp light in the evening.',
      energy: 2,
      sleepHours: 6,
      waterCups: 4,
    },
    {
      offset: -21,
      mood: 'good',
      emotions: ['grateful', 'cozy'],
      tagIds: ['sunny', 'family', 'cooking', 'movie'],
      note: 'Slow Sunday lunch with everyone around the table, followed by a lazy evening movie. Batteries properly recharged.',
      gratitude: 'Easy silences with the people I love.',
      energy: 4,
      sleepHours: 8.5,
      waterCups: 6,
    },
    {
      offset: -25,
      mood: 'radiant',
      emotions: ['proud', 'inspired', 'energized'],
      isBestDay: true,
      tagIds: ['sunny', 'exercise', 'friends', 'hobby'],
      note: 'Crossed off a goal I have been chip-chipping away at for weeks. Celebrated with coffee and an afternoon sketchbook session.',
      gratitude: 'Seeing patience pay off in small milestones.',
      energy: 5,
      sleepHours: 8,
      waterCups: 8,
    },
  ];

  return samples.map((sample) => {
    const date = shiftDateKey(todayKey, sample.offset);
    return {
      date,
      mood: sample.mood,
      emotions: sample.emotions,
      isBestDay: sample.isBestDay,
      tagIds: sample.tagIds,
      note: sample.note,
      gratitude: sample.gratitude,
      energy: sample.energy,
      sleepHours: sample.sleepHours,
      waterCups: sample.waterCups,
      updatedAt: `${date}T21:15:00.000Z`,
    };
  });
}
