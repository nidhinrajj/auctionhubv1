// Player roles and styles for each sport.
// A tournament's sport (or the sport the admin picks on Configuration) chooses the profile.
//   categories: the player roles; they are also the groups the wheel can spin within.
//   fields:     the style questions asked when adding a player. `for` limits a field to some roles,
//               and `options` can be a list or a { role: list } map when the choices depend on the role.
// Cricket keeps the battingStyle / bowlingStyle keys that existing auctions already store.
export const SPORTS = {
  cricket: {
    name: 'Cricket',
    categories: ['Batsman', 'Bowler', 'All-Rounder', 'Wicketkeeper'],
    fields: [
      { key: 'battingStyle', label: 'Batting style', options: ['Right-hand', 'Left-hand'] },
      { key: 'bowlingStyle', label: 'Bowling style', for: ['Bowler', 'All-Rounder'],
        options: ['Right-arm pace', 'Left-arm pace', 'Right-arm medium', 'Left-arm medium', 'Right-arm spin', 'Left-arm spin'] },
    ],
  },
  football: {
    name: 'Football',
    categories: ['Goalkeeper', 'Defender', 'Midfielder', 'Forward'],
    fields: [
      { key: 'position', label: 'Position', options: {
        Goalkeeper: ['Goalkeeper', 'Sweeper keeper'],
        Defender: ['Centre-back', 'Left-back', 'Right-back', 'Wing-back'],
        Midfielder: ['Defensive midfield', 'Central midfield', 'Attacking midfield', 'Left wing', 'Right wing'],
        Forward: ['Striker', 'Centre-forward', 'Left winger', 'Right winger', 'Second striker'],
      } },
      { key: 'preferredFoot', label: 'Preferred foot', options: ['Right', 'Left', 'Both'] },
    ],
  },
  basketball: {
    name: 'Basketball',
    categories: ['Point Guard', 'Shooting Guard', 'Small Forward', 'Power Forward', 'Center'],
    fields: [
      { key: 'playStyle', label: 'Play style', options: ['Playmaker', 'Scorer', 'Three-point shooter', 'Lockdown defender', 'Rebounder', 'Rim protector'] },
      { key: 'shootingHand', label: 'Shooting hand', options: ['Right', 'Left'] },
    ],
  },
  volleyball: {
    name: 'Volleyball',
    categories: ['Setter', 'Outside Hitter', 'Opposite Hitter', 'Middle Blocker', 'Libero'],
    fields: [
      { key: 'hand', label: 'Hitting hand', for: ['Setter', 'Outside Hitter', 'Opposite Hitter', 'Middle Blocker'], options: ['Right', 'Left'] },
      { key: 'serve', label: 'Serve', for: ['Setter', 'Outside Hitter', 'Opposite Hitter', 'Middle Blocker'], options: ['Float', 'Jump float', 'Jump topspin', 'Underhand'] },
    ],
  },
  kabaddi: {
    name: 'Kabaddi',
    categories: ['Raider', 'Defender', 'All-Rounder'],
    fields: [
      { key: 'raidSide', label: 'Raiding side', for: ['Raider', 'All-Rounder'], options: ['Right raider', 'Left raider'] },
      { key: 'defencePosition', label: 'Defence position', for: ['Defender', 'All-Rounder'], options: ['Left corner', 'Right corner', 'Left cover', 'Right cover', 'Left in', 'Right in'] },
    ],
  },
  hockey: {
    name: 'Hockey',
    categories: ['Goalkeeper', 'Defender', 'Midfielder', 'Forward'],
    fields: [
      { key: 'position', label: 'Position', options: {
        Goalkeeper: ['Goalkeeper'],
        Defender: ['Centre-back', 'Left-back', 'Right-back', 'Sweeper'],
        Midfielder: ['Defensive midfield', 'Central midfield', 'Left half', 'Right half'],
        Forward: ['Centre-forward', 'Left wing', 'Right wing', 'Inside forward'],
      } },
      { key: 'preferredSide', label: 'Preferred side', for: ['Defender', 'Midfielder', 'Forward'], options: ['Left', 'Right', 'Either'] },
    ],
  },
  badminton: {
    name: 'Badminton',
    categories: ['Singles', 'Doubles', 'Mixed Doubles'],
    fields: [
      { key: 'hand', label: 'Playing hand', options: ['Right', 'Left'] },
      { key: 'playStyle', label: 'Play style', options: ['Attacking', 'Defensive', 'All-round', 'Net player'] },
    ],
  },
  tennis: {
    name: 'Tennis',
    categories: ['Singles', 'Doubles'],
    fields: [
      { key: 'hand', label: 'Playing hand', options: ['Right', 'Left'] },
      { key: 'backhand', label: 'Backhand', options: ['One-handed', 'Two-handed'] },
    ],
  },
  other: {
    name: 'Other sport',
    categories: ['Attack', 'Defence', 'All-Round'],
    fields: [
      { key: 'hand', label: 'Preferred hand / side', options: ['Right', 'Left', 'Both'] },
    ],
  },
};

// The profile for a free-text sport name, e.g. a tournament's "Sunday Football League" sport → football.
export const sportKeyFor = text => {
  const t = String(text || '').toLowerCase();
  if (!t.trim()) return null;
  if (t.includes('cricket')) return 'cricket';
  if (/football|soccer|futsal/.test(t)) return 'football';
  if (t.includes('basket')) return 'basketball';
  if (t.includes('volley')) return 'volleyball';
  if (t.includes('kabad')) return 'kabaddi';
  if (t.includes('hockey')) return 'hockey';
  if (t.includes('badminton')) return 'badminton';
  if (t.includes('tennis')) return 'tennis';
  return 'other';
};

// The sport always comes from the tournament (it can't be changed on Configuration).
// A tournament with no sport stays cricket, as auctions were before sports existed.
export const sportProfile = (settings = {}, tournamentSport = '') => {
  const key = sportKeyFor(tournamentSport) || 'cricket';
  const base = SPORTS[key];
  let categories = base.categories;
  if (key === 'other') {
    const custom = String(settings.customCategories || '').split(',').map(c => c.trim()).filter(Boolean);
    if (custom.length) categories = [...new Set(custom)];
  }
  return { key, ...base, categories };
};

// The style fields that apply to a role, with the options for that role.
export const fieldsFor = (profile, role) => profile.fields
  .filter(f => !f.for || f.for.includes(role))
  .map(f => ({ ...f, options: Array.isArray(f.options) ? f.options : (f.options[role] || []) }))
  .filter(f => f.options.length);

// Changing a player's role clears styles that no longer fit it.
export const rolePatch = (profile, player, role) => {
  const fit = new Map(fieldsFor(profile, role).map(f => [f.key, f]));
  const patch = { role };
  profile.fields.forEach(f => {
    const now = fit.get(f.key);
    if (!now || !now.options.includes(player[f.key])) patch[f.key] = now && now.options.length === 1 ? now.options[0] : '';
  });
  return patch;
};

// Which category a player belongs to: their role matched to the sport's categories, else "Other".
export const categoryOf = (profile, p) => {
  const r = String(p?.role || '').trim().toLowerCase();
  return profile.categories.find(c => c.toLowerCase() === r) || 'Other';
};

// Category groups with how many of `players` are in each; "Other" only when someone needs it.
export const categoryGroups = (profile, players) => {
  const groups = profile.categories.map(name => ({ name, count: players.filter(p => categoryOf(profile, p) === name).length }));
  const other = players.filter(p => categoryOf(profile, p) === 'Other').length;
  return other ? [...groups, { name: 'Other', count: other }] : groups;
};
