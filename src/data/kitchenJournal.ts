import chaiFlaskImg from '../assets/images/blog_chai_vacuum_flask_1797228053803.webp';
import biryaniHotpotImg from '../assets/images/blog_biryani_hotpot_table_1797228054107.webp';
import mintCoolerImg from '../assets/images/blog_mint_lemonade_cooler_1797228056391.webp';
import careLinenImg from '../assets/images/blog_carafe_care_linen_1797228054706.webp';

export type JournalTopic = 'Recipe' | 'Care Tip';

export interface KitchenJournalEntry {
  id: string;
  topic: JournalTopic;
  categoryLabel: string;
  readMinutes: number;
  title: string;
  excerpt: string;
  image: string;
  imageAlt: string;
  featuredProductId: string;
  featuredProductBadge: string;
  highlights: string[];
  steps: {
    heading: string;
    detail: string;
  }[];
  proTip: string;
}

export const KITCHEN_JOURNAL_ENTRIES: KitchenJournalEntry[] = [
  {
    id: 'cardamom-doodh-patti-24h',
    topic: 'Recipe',
    categoryLabel: 'Kitchen Recipe',
    readMinutes: 4,
    title: 'Cardamom Doodh Patti & Saffron Kahwa Served Piping Hot All Day',
    excerpt:
      'Slow-simmered karak chai stays velvety without skinning or scorching when pre-tempered inside a double-wall glass refill Thermex vacuum flask.',
    image: chaiFlaskImg,
    imageAlt:
      'Copper and stainless vacuum flask pouring steaming Pakistani cardamom doodh patti chai into ceramic cups',
    featuredProductId: 'thermex-cs-t1',
    featuredProductBadge: 'Series CS 1 Ltr Vacuum Flask',
    highlights: [
      '4 cups full-cream milk · 3 crushed green cardamom pods',
      '1 cinnamon quill · 2 tbsp strong Assam CTC loose leaf',
      '30-second hot-water carafe pre-tempering before pouring',
    ],
    steps: [
      {
        heading: 'Pre-temper the glass vacuum liner',
        detail:
          'Swirl half a cup of boiling water inside your Thermex flask for 30 seconds, pour it out, and lock in warmth before brewing.',
      },
      {
        heading: 'Simmer & aerate cardamom doodh patti',
        detail:
          'Bring milk, crushed green cardamom, and cinnamon to a gentle roll, add tea leaves and sugar, then ladle-aerate for 2 minutes until rich caramel.',
      },
      {
        heading: 'Strain through fine mesh & seal immediately',
        detail:
          'Pour straight into the warmed flask and twist the silicone-gasket stopper shut to keep chai piping hot for up to 24 hours with zero stove reheating.',
      },
    ],
    proTip:
      'Keep milk-based chai dedicated to one carafe or rinse with warm baking soda solution after every brew so aromas stay crisp for delicate Peshawari kahwa.',
  },
  {
    id: 'biryani-roti-steam-lock',
    topic: 'Recipe',
    categoryLabel: 'Kitchen Recipe',
    readMinutes: 3,
    title: 'Keep Saffron Biryani Fluffy & Naan Soft Until Guests Arrive',
    excerpt:
      'How the 3-piece nested insulated hotpot routine replaces microwave reheating so basmati grains stay separate and chapatis never dry out.',
    image: biryaniHotpotImg,
    imageAlt:
      'Polished stainless steel insulated casserole hotpot filled with steaming saffron chicken biryani and linen-wrapped flatbread',
    featuredProductId: 'thermex-hp3-ss',
    featuredProductBadge: 'Series SS 3-Pcs Nested Hotpot Set',
    highlights: [
      'Small bowl: mint raita & chutney (chilled isolation)',
      'Medium casserole: crisp linen-wrapped rotis & garlic naan',
      'Large hotpot: dum-cooked Sindhi or Zafrani chicken biryani',
    ],
    steps: [
      {
        heading: 'Line the medium hotpot with breathable cotton',
        detail:
          'Place a clean folded muslin or linen cloth inside the medium Thermex stainless bowl so excess flatbread steam absorbs without making rotis soggy.',
      },
      {
        heading: 'Transfer dum biryani straight off the flame',
        detail:
          'Scoop fluffy aged basmati rice gently into the large insulated hotpot within 60 seconds of unsealing the handi, leaving 1 inch below the rim.',
      },
      {
        heading: 'Lock the clear-view lid cleanly',
        detail:
          'Wipe any rice grains from the rim before twisting the insulated lid closed so PU foam walls hold serving heat evenly for 4 to 6 hours.',
      },
    ],
    proTip:
      'Pre-warming the stainless inner bowl with hot tap water for 20 seconds and drying with a clean kitchen towel boosts heat retention at winter dinners.',
  },
  {
    id: 'iced-mint-shikanji-hosting',
    topic: 'Recipe',
    categoryLabel: 'Hosting Utility',
    readMinutes: 3,
    title: 'Fresh Mint-Lime Shikanji Dispenser Prep for 24-Hour Chill',
    excerpt:
      'Chill-charging an 11 Ltr or 9 Ltr copper water cooler keeps infused citrus water crisp for family gatherings without constant fridge refills.',
    image: mintCoolerImg,
    imageAlt:
      'Brushed copper insulated water cooler with brass tap beside crystal glasses of chilled mint lime lemonade',
    featuredProductId: 'thermex-tc001-cs',
    featuredProductBadge: 'Copper Water Cooler (11 Ltr)',
    highlights: [
      '20 fresh limes · 2 bunches crushed garden mint leaves',
      '1.5 tsp roasted cumin & kala namak · chilled filtered water',
      'Pre-chilled cooler chamber holds ice up to 24 hours',
    ],
    steps: [
      {
        heading: 'Pre-chill the insulated chamber first',
        detail:
          'Add 1 liter of cold tap water and a scoop of ice cubes for 5 minutes, swirl gently, and drain through the brass spigot before mixing your batch.',
      },
      {
        heading: 'Strain pulp & mint stems before filling',
        detail:
          'Dissolve sugar, kala namak, and lime juice separately, muddle mint gently without shredding, and strain into the cooler so the faucet never clogs.',
      },
      {
        heading: 'Use large clear ice blocks over crushed ice',
        detail:
          'Large ice cubes melt far slower inside heavy polyurethane-insulated Thermex walls, keeping shikanji vibrant and undiluted all day.',
      },
    ],
    proTip:
      'After serving sweet beverages or Rooh Afza coolers, flush warm clean water through the open tap valve for 15 seconds so seals stay spotless.',
  },
  {
    id: 'glass-refill-mirror-care',
    topic: 'Care Tip',
    categoryLabel: 'Thermex Care Tip',
    readMinutes: 5,
    title: '5-Minute Care Ritual for Glass Refills, Silicone Seals & Mirror Finishes',
    excerpt:
      'Prevent thermal shock, clear tea tannins effortlessly with baking soda, and preserve Mirror Chrome, Gold, and Copper exteriors for years.',
    image: careLinenImg,
    imageAlt:
      'Mirror-chrome thermal carafe and stainless hotpot on linen towel with soft wooden brush, lemon slices, and baking soda',
    featuredProductId: 'thermex-giftset-v2-sspg',
    featuredProductBadge: 'TGS002 Series SSPG Mirror Gold 5-Pc Set',
    highlights: [
      'Zero thermal shock: never drop ice directly into an empty glass flask',
      'Natural deodorize: 1 tbsp baking soda + warm water soak for 20 mins',
      'Microfiber buffing for Mirror Chrome, Gold & Copper shells',
    ],
    steps: [
      {
        heading: 'Protect the double-wall glass vacuum refill',
        detail:
          'Never drop hard ice cubes directly into an empty glass flask—add water first, then ice. Avoid harsh steel wool or boiling-hot to ice-cold swings.',
      },
      {
        heading: 'Remove chai tannins & odors naturally',
        detail:
          'Dissolve 1 tablespoon baking soda and a squeeze of fresh lemon in lukewarm water inside the flask, let rest for 20 minutes, and rinse clean.',
      },
      {
        heading: 'Preserve Mirror Gold, Chrome & Copper exteriors',
        detail:
          'Wipe outer shells with a damp soft microfiber cloth and dry immediately with linen. Never submerge the full body in soapy sink water or put in a dishwasher.',
      },
    ],
    proTip:
      'Store every vacuum flask and casserole hotpot with the stopper slightly unseated when empty so moisture evaporates and silicone gaskets stay fresh.',
  },
];
