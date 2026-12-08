import type { Axis, Measure } from '../../shared/types.ts';

/** Server-only answer catalog. Never import this from client or shared code. */
export interface ObjectRecord {
  id: string;
  name: string;
  /** Key into the client silhouette set. */
  assetId: string;
  axis: Axis;
  /** Word for the measurement shown to players. */
  measure: Measure;
  /** Keep the name's capitalization mid-sentence (proper nouns). */
  keepCase: boolean;
  /** Representative (typical) dimension along `axis`, in meters. */
  dimensionM: number;
  sourceUrl: string;
  sourceNote: string;
  license: string;
  attribution: string;
}

const W = 'https://en.wikipedia.org/wiki/';
const ORIGINAL = 'Original ScaleIt artwork (see ASSET_LICENSES.md)';

function o(
  id: string,
  name: string,
  axis: Axis,
  dimensionM: number,
  page: string,
  sourceNote: string,
  extra: { measure?: Measure; keepCase?: boolean } = {}
): ObjectRecord {
  return {
    id,
    name,
    assetId: id,
    axis,
    measure: extra.measure ?? axis,
    keepCase: extra.keepCase ?? false,
    dimensionM,
    sourceUrl: W + page,
    sourceNote,
    license: ORIGINAL,
    attribution: 'ScaleIt',
  };
}

export const OBJECTS: readonly ObjectRecord[] = [
  o(
    'human',
    'Adult human',
    'height',
    1.8,
    'Human_height',
    'Typical adult height; varies by person and region.'
  ),
  o(
    'giraffe',
    'Giraffe',
    'height',
    5.5,
    'Giraffe',
    'Representative adult male height; adults range roughly 4.3-5.7 m.'
  ),
  o(
    'elephant',
    'African elephant',
    'height',
    3.3,
    'African_bush_elephant',
    'Typical adult male shoulder height.',
    { keepCase: true }
  ),
  o(
    'door',
    'Interior door',
    'height',
    2.03,
    'Door',
    'Standard 80-inch door height.'
  ),
  o(
    'doubledecker',
    'London double-decker bus',
    'height',
    4.4,
    'AEC_Routemaster',
    'Routemaster height is about 4.4 m.',
    { keepCase: true }
  ),
  o(
    'liberty',
    'Statue of Liberty',
    'height',
    93,
    'Statue_of_Liberty',
    'Ground to torch tip, about 93 m.',
    { keepCase: true }
  ),
  o(
    'eiffel',
    'Eiffel Tower',
    'height',
    330,
    'Eiffel_Tower',
    'Current total height including antennas, about 330 m.',
    { keepCase: true }
  ),
  o(
    'empire',
    'Empire State Building',
    'height',
    381,
    'Empire_State_Building',
    'Roof height, 381 m (443 m with antenna).',
    { keepCase: true }
  ),
  o(
    'burj',
    'Burj Khalifa',
    'height',
    828,
    'Burj_Khalifa',
    'Architectural height, 828 m.',
    { keepCase: true }
  ),
  o(
    'bigben',
    'Elizabeth Tower (Big Ben)',
    'height',
    96,
    'Big_Ben',
    'Tower height, about 96 m.',
    { keepCase: true }
  ),
  o(
    'pyramid',
    'Great Pyramid of Giza',
    'height',
    138.5,
    'Great_Pyramid_of_Giza',
    'Current height, about 138.5 m (originally about 146.6 m).',
    { keepCase: true }
  ),
  o(
    'plane747',
    'Boeing 747-400',
    'height',
    19.4,
    'Boeing_747-400',
    'Overall height, about 19.4 m.',
    { keepCase: true }
  ),
  o(
    'whale',
    'Blue whale',
    'width',
    25,
    'Blue_whale',
    'Representative adult length; large adults reach about 30 m.',
    { measure: 'length' }
  ),
  o(
    'goal',
    'Soccer goal',
    'height',
    2.44,
    'Football_pitch',
    'Goal height is 8 ft (2.44 m).'
  ),
  o(
    'tennisnet',
    'Tennis net',
    'height',
    0.914,
    'Tennis_court',
    'Net height at the center is 0.914 m.'
  ),
  o(
    'bottle',
    'Wine bottle',
    'height',
    0.3,
    'Wine_bottle',
    'Typical 750 ml bottle, about 30 cm.'
  ),
  o(
    'can',
    'Soda can',
    'height',
    0.122,
    'Beverage_can',
    'Standard US 12 fl oz can, about 12.2 cm.'
  ),
  o(
    'basketball',
    'Basketball',
    'width',
    0.24,
    'Basketball_(ball)',
    'Official size 7 diameter, about 24 cm.',
    { measure: 'diameter' }
  ),
  o(
    'soccerball',
    'Soccer ball',
    'width',
    0.22,
    'Association_football',
    'Size 5 ball diameter, about 22 cm.',
    { measure: 'diameter' }
  ),
  o(
    'bowlingpin',
    'Bowling pin',
    'height',
    0.381,
    'Bowling_pin',
    'Ten-pin bowling pin height is 15 in (38.1 cm).'
  ),
  o(
    'pencil',
    'Pencil',
    'width',
    0.19,
    'Pencil',
    'Typical new pencil length, about 19 cm.',
    { measure: 'length' }
  ),
  o(
    'washington',
    'Washington Monument',
    'height',
    169,
    'Washington_Monument',
    'Height is 555 ft (169 m).',
    { keepCase: true }
  ),
  o(
    'opera',
    'Sydney Opera House',
    'height',
    65,
    'Sydney_Opera_House',
    'Highest roof shell is about 65 m above sea level.',
    { keepCase: true }
  ),
];

const BY_ID = new Map(OBJECTS.map((x) => [x.id, x]));

export function getObject(id: string): ObjectRecord {
  const found = BY_ID.get(id);
  if (!found) throw new Error(`Unknown object: ${id}`);
  return found;
}
