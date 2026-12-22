import type {
  CoachProfile,
  Difficulty,
  ExerciseAnimationId,
  ExerciseItem,
  FigureAppearance,
  FocusTarget,
  GearItem,
  GeneratedPlan,
  HairColorId,
  Language,
  Occupation,
  OutfitColorId,
  PhenotypeId,
  SkinToneId,
  UserProfile,
} from '../types/calisthenics';

export const ASSETS = {
  workbenchBg: '/src/assets/images/workbench_flatlay_bg_1796592210581.jpg',
  coachRik: '/src/assets/images/coach_rik_portrait_1796592209310.jpg',
  coachSanne: '/src/assets/images/coach_sanne_portrait_1796592210153.jpg',
  gearRings: '/src/assets/images/gear_wood_rings_1796592210801.jpg',
  gearBands: '/src/assets/images/gear_mobility_bands_1796592211374.jpg',
  gearWraps: '/src/assets/images/gear_wrist_wraps_1796592212050.jpg',
};

export const SKIN_TONES: Record<
  SkinToneId,
  {
    label: { nl: string; en: string };
    light: string;
    mid: string;
    shadow: string;
    back: string;
  }
> = {
  light: {
    label: { nl: 'Licht', en: 'Fair' },
    light: '#F4CEB4',
    mid: '#E6B99B',
    shadow: '#C69577',
    back: '#BC8C6E',
  },
  warm_light: {
    label: { nl: 'Warm licht', en: 'Light Warm' },
    light: '#E6B796',
    mid: '#D5A07D',
    shadow: '#B27C5A',
    back: '#A97454',
  },
  olive: {
    label: { nl: 'Olijf', en: 'Olive' },
    light: '#CFA07A',
    mid: '#BA8761',
    shadow: '#936442',
    back: '#8B5E3E',
  },
  brown: {
    label: { nl: 'Bruin', en: 'Brown' },
    light: '#A57250',
    mid: '#8B5A3C',
    shadow: '#684028',
    back: '#613B24',
  },
  deep: {
    label: { nl: 'Donker', en: 'Deep' },
    light: '#744D36',
    mid: '#5B3A27',
    shadow: '#3E2517',
    back: '#392114',
  },
};

export const HAIR_COLORS: Record<
  HairColorId,
  { label: { nl: string; en: string }; main: string; highlight: string }
> = {
  black: {
    label: { nl: 'Zwart', en: 'Black' },
    main: '#1B1918',
    highlight: '#34302E',
  },
  brown: {
    label: { nl: 'Bruin', en: 'Brown' },
    main: '#473021',
    highlight: '#6A4934',
  },
  blonde: {
    label: { nl: 'Blond', en: 'Blonde' },
    main: '#C29B5F',
    highlight: '#DFBE85',
  },
  auburn: {
    label: { nl: 'Rood', en: 'Auburn' },
    main: '#8C3F23',
    highlight: '#B35A39',
  },
  grey: {
    label: { nl: 'Grijs', en: 'Grey' },
    main: '#868B8A',
    highlight: '#AEB4B2',
  },
};

export const OUTFIT_COLORS: Record<
  OutfitColorId,
  {
    label: { nl: string; en: string };
    topLight: string;
    topMain: string;
    topDark: string;
    bottomMain: string;
    bottomBack: string;
  }
> = {
  olive: {
    label: { nl: 'Olijf', en: 'Olive' },
    topLight: '#698258',
    topMain: '#4B603F',
    topDark: '#33422A',
    bottomMain: '#232820',
    bottomBack: '#181C16',
  },
  black: {
    label: { nl: 'Mat Zwart', en: 'Matte Black' },
    topLight: '#454A43',
    topMain: '#2A2E28',
    topDark: '#1A1D19',
    bottomMain: '#1A1D19',
    bottomBack: '#121411',
  },
  orange: {
    label: { nl: 'Tactisch Oranje', en: 'Tactical Orange' },
    topLight: '#EA6B24',
    topMain: '#C74F12',
    topDark: '#92370A',
    bottomMain: '#212420',
    bottomBack: '#171916',
  },
  navy: {
    label: { nl: 'Marine', en: 'Navy' },
    topLight: '#4E6A88',
    topMain: '#31475E',
    topDark: '#203142',
    bottomMain: '#1E242B',
    bottomBack: '#15191F',
  },
  sand: {
    label: { nl: 'Zand', en: 'Coyote Sand' },
    topLight: '#AE9C7C',
    topMain: '#8C7B5C',
    topDark: '#695B42',
    bottomMain: '#282621',
    bottomBack: '#1D1B17',
  },
};

export const PHENOTYPES: Record<
  PhenotypeId,
  {
    label: { nl: string; en: string };
    defaultSkin: SkinToneId;
    defaultHair: HairColorId;
    malePortrait: string;
    femalePortrait: string;
    portraitPos: string;
  }
> = {
  europe: {
    label: { nl: 'Europa', en: 'Europe' },
    defaultSkin: 'warm_light',
    defaultHair: 'brown',
    malePortrait: '/src/assets/images/coach_rik_portrait_1796592209310.jpg',
    femalePortrait: '/src/assets/images/coach_sanne_portrait_1796592210153.jpg',
    portraitPos: 'object-[50%_20%]',
  },
  africa: {
    label: { nl: 'Afrika', en: 'Africa' },
    defaultSkin: 'deep',
    defaultHair: 'black',
    malePortrait: '/src/assets/images/avatar_africa_male_1796895608608.jpg',
    femalePortrait: '/src/assets/images/avatar_africa_female_1796895609696.jpg',
    portraitPos: 'object-top',
  },
  asia: {
    label: { nl: 'Azië', en: 'Asia' },
    defaultSkin: 'warm_light',
    defaultHair: 'black',
    malePortrait: '/src/assets/images/avatar_asia_male_1796895607411.jpg',
    femalePortrait: '/src/assets/images/avatar_asia_female_1796895609605.jpg',
    portraitPos: 'object-top',
  },
  latam: {
    label: { nl: 'Med. / Latijns', en: 'Med / Latin' },
    defaultSkin: 'olive',
    defaultHair: 'black',
    malePortrait: '/src/assets/images/avatar_latam_male_1796895613903.jpg',
    femalePortrait: '/src/assets/images/avatar_latam_female_1796895612330.jpg',
    portraitPos: 'object-top',
  },
};

export function getAvatarPortrait(appearance: FigureAppearance): {
  src: string;
  posClass: string;
} {
  const spec = PHENOTYPES[appearance.phenotype ?? 'europe'] ?? PHENOTYPES.europe;
  return {
    src:
      appearance.bodyType === 'female'
        ? spec.femalePortrait
        : spec.malePortrait,
    posClass: spec.portraitPos,
  };
}

export const DEFAULT_PROFILE: UserProfile = {
  appearance: {
    bodyType: 'male',
    phenotype: 'europe',
    skinTone: 'warm_light',
    hairColor: 'brown',
    outfitColor: 'olive',
    visualStyle: 'schema',
  },
  intensity: 4,
  duration: 20,
  difficulty: 'rookie',
  occupation: 'office',
  sitsAlot: true,
  equipment: 'bodyweight',
  targets: ['posture_back', 'mobility'],
};

export const UI_COPY = {
  nl: {
    brand: 'ATTAGO',
    topBar: {
      screenTabs: ['Training', 'Mijn Leven', 'Menu'],
      modeFlatlay: '3 Schermen',
      modeFocus: '1 Scherm',
    },
    screen1: {
      title: 'ATTAGO',
      exercisesBtn: 'Oefeningen',
      searchPlaceholder: 'Zoek oefening of spier',
      searchClear: 'Wis zoekopdracht',
      searchCount: (n: number) =>
        n === 0
          ? 'Niet gevonden. Probeer een andere naam of een spiergroep.'
          : n === 1
            ? '1 oefening gevonden'
            : `${n} oefeningen gevonden`,
      tapHint: 'Tik op een oefening voor volledig scherm',
      startBtn: 'GO',
      restartBtn: 'GO',
      figureNotifTitle: (visit: number) =>
        `Tip (${visit}/3): Pas je figuur & kleuren aan`,
      figureNotifCta: 'Aanpassen',
    },
    screen2: {
      title: 'KLOPT MIJN LEVEN NOG?',
      sections: {
        mine: 'Mijn oefeningen',
        training: 'Training',
        life: 'Werk & zitten',
        equipment: 'Materiaal',
        focus: 'Focus',
      },
      back: 'Terug',
      sitsShort: 'zit veel',
      customActive:
        'Je traint nu met je eigen lijst. Deze keuze geldt pas weer als je teruggaat naar het automatische plan.',
      mine: {
        summary: (n: number, custom: boolean, minutes: number) =>
          `${custom ? 'Eigen lijst' : 'Automatisch'} · ${n} ${n === 1 ? 'oefening' : 'oefeningen'} · ± ${minutes} min`,
        autoHint: 'Dit is je automatische plan. Pas iets aan en het wordt je eigen lijst.',
        customHint: 'Dit is je eigen lijst voor de training.',
        sets: 'Sets',
        amount: { reps: 'Herhalingen', seconds: 'Seconden', minutes: 'Minuten' },
        less: 'minder',
        more: 'meer',
        add: 'Oefening toevoegen',
        replace: 'Vervangen',
        replaceTitle: (name: string) => `Vervang ${name} door:`,
        up: 'Omhoog',
        down: 'Omlaag',
        remove: 'Verwijderen',
        noOptions: 'Niets gevonden dat nog niet in je lijst staat.',
        cancel: 'Annuleren',
        reset: 'Terug naar automatisch plan',
      },
      intensity: 'Intensiteit',
      duration: 'Duur',
      difficulty: 'Niveau',
      difficultyOptions: {
        rookie: 'Rookie',
        operator: 'Gevorderd',
        veteran: 'Veteraan',
      } as Record<Difficulty, string>,
      occupations: {
        office: 'Kantoor',
        standing: 'Staand',
        driver: 'Onderweg',
      } as Record<Occupation, string>,
      sitsQuestion: 'Zit je veel?',
      equipmentBodyweight: 'Lichaamsgewicht',
      equipmentKettlebell: '+ Kettlebell',
      targets: {
        posture_back: 'Houding & Rug',
        mobility: 'Mobiliteit',
        core_strength: 'Kracht & Core',
        conditioning: 'Conditie',
      } as Record<FocusTarget, string>,
      disclaimer: 'Geen medisch advies. Gebruik op eigen risico.',
    },
    screen3: {
      title: 'MENU & OPTIES',
      subtitle: 'Advies, spullen, oefeningen & instellingen',
      blocks: {
        pros: {
          title: 'Advies & Profs',
          sub: 'Risico-check & review via sportfysio',
        },
        gear: {
          title: 'Spullen',
          sub: 'Goedgekeurde ringen, banden & wraps',
        },
        library: {
          title: 'Alle 30 Oefeningen',
          sub: '10 spiergroepen × 3 · Incl. Kettlebell',
        },
        options: {
          title: 'App Opties',
          sub: 'Thema, taal, meldingen & feedback',
        },
      },
      notifOnShort: 'Meldingen aan',
      notifOffShort: 'Meldingen uit',
    },
    fullscreen: {
      cueLabel: 'Techniektip',
      prevExercise: 'Vorige',
      nextExercise: 'Volgende',
      exitFullscreen: 'Sluiten',
      customizeColors: 'Kleuren',
      sessionTitle: 'ACTIEVE WORKOUT',
      setLabel: 'Set',
      ofLabel: 'van',
      workLabel: 'Actief',
      restLabel: 'Rust',
      pause: 'Pauze',
      resume: 'Ga verder',
      nextSet: 'Volgende set',
      finishWorkout: 'Afronden',
      doneTitle: 'Missie geslaagd',
      doneBody: 'Alle oefeningen voor vandaag zitten erop. Morgen bouwen we rustig verder.',
      backToPlan: 'Terug naar plan',
    },
    access: {
      title: 'Volledige versie',
      web: 'Deze webdemo is helemaal open',
      daysLeft: 'Nog {n} dagen gratis',
      lastDay: 'Laatste gratis dag',
      expired: 'Je gratis dagen zijn voorbij',
      lifetime: 'Actief, voor altijd',
      webInfo:
        'In deze webdemo staat alles open. De Android-app komt op Google Play: 7 dagen gratis, daarna €1 eenmalig.',
      bullets: [
        'Elke dag je begeleide workout, afgestemd op jouw leven',
        'Eén keer betalen: geen abonnement, geen advertenties',
        'Je plan en alle oefeningen bekijken blijft altijd gratis',
      ],
      allOpen: 'Alles is open.',
      buy: 'KOOP DE VOLLEDIGE VERSIE',
      buyFor: 'KOOP VOOR {price}',
      busy: 'EVEN GEDULD…',
      restore: 'Aankoop herstellen',
      codeLabel: 'Al een code? Vul hem hier in',
      codeSubmit: 'Gebruik',
      thanks: 'Gelukt, bedankt! De volledige versie is open.',
      pending: 'Je betaling is nog onderweg. De app gaat open zodra Google Play hem bevestigt.',
      restored: 'Je aankoop is teruggevonden.',
      nothingToRestore: 'Geen aankoop gevonden bij dit Google-account.',
      codeThanks: 'De code klopt: de volledige versie is open. Dezelfde code werkt ook in Bazibo en Cortibo.',
      errors: {
        'no-store': 'Google Play is nu niet bereikbaar. Controleer je verbinding en probeer het opnieuw.',
        cancelled: 'Niet gekocht. Er is niets afgeschreven.',
        failed: 'Google Play kon dit niet afronden. Probeer het later opnieuw.',
      },
      codeErrors: {
        format: 'Dit is geen geldige code. Plak de hele code, die begint met BZB1.',
        signature: 'Deze code klopt niet. Plak hem precies zoals je hem kreeg.',
        revoked: 'Deze code is ingetrokken.',
        unsupported: 'Je telefoon kan de code nog niet controleren. Werk Android System WebView bij en probeer het opnieuw.',
      },
    },
    modals: {
      close: 'Sluiten',
      figureTitle: 'Pas jouw figuur aan',
      figureSub: 'Kies lichaamstype en kleuren zodat je jezelf direct herkent in elke oefening.',
      bodyType: 'Lichaamstype',
      male: 'Man',
      female: 'Vrouw',
      skinTone: 'Huidskleur',
      hairColor: 'Haarkleur',
      outfitColor: 'Kledingkleur',
      prosTitle: 'Jouw Risico’s & Profs (Gezocht)',
      prosSub: 'Gekoppeld aan jouw profiel op scherm 2. We zoeken nu trainers & sportfysio’s voor de lancering.',
      prosWantedTitle: 'Gezocht: Trainers, Sportfysio’s & Instagram Profielen',
      prosWantedBody:
        'Ben je calisthenics-coach, sportfysiotherapeut of personal trainer en wil je met jouw Instagram-profiel en persoonlijke reviews in Attago staan? Stuur een bericht naar:',
      gearTitle: 'Approved Gear (Gezocht)',
      gearSub: 'Alleen zelf geteste calisthenics- en kettlebell-spullen komen in deze shop.',
      gearWantedTitle: 'Gezocht: Goedgekeurde Spullen & Partner-merken',
      gearWantedBody:
        'We selecteren op dit moment onze eerste lijn geteste ringen, mobiliteitsbanden, polsbandages en kettlebells. Heb je een tip, merk of partnervoorstel? Stuur een bericht naar:',
      mailNowBtn: 'Stuur e-mail',
      copyEmailBtn: 'Kopieer e-mailadres',
      emailCopied: 'E-mail gekopieerd',
      plannedCategoriesLabel: 'Geplande categorieën',
      plannedCategories: [
        'Berkenhouten Gymnastiekringen',
        'Anti-Zitten Mobiliteit Bandset',
        'Polsbandages & Grip',
        'Gietijzeren Kettlebells (8–24 kg)',
      ],
      optionsTitle: 'App Opties & Feedback',
      optionsSub: 'Stel weergave en taal in of geef feedback voor onze lancering op Instagram.',
      themeLabel: 'Thema',
      darkLabel: 'Donker (Tactisch)',
      lightLabel: 'Licht (Daglicht)',
      languageLabel: 'Taal',
      notificationsLabel: 'Dagelijkse notificaties',
      notificationsOn: 'Aan',
      notificationsOff: 'Uit',
      reminderTimeLabel: 'Herinneringstijd',
      figureOptionLabel: 'Jouw figuur (Man/Vrouw & kleuren)',
      figureOptionBtn: 'Wijzig figuur',
      feedbackLabel: 'Geef prototype feedback',
      feedbackContactPh: 'E-mail of @instagram (optioneel)',
      feedbackNotePh: 'Wat kan nog beter voordat we live gaan?',
      submitFeedback: 'Verstuur feedback',
      feedbackDone: 'Bedankt! Je feedback is opgeslagen.',
      validationError: 'Vul een geldig e-mailadres of @instagram-naam in.',
    },
  },
  en: {
    brand: 'ATTAGO',
    topBar: {
      screenTabs: ['Workout', 'My Life', 'Menu'],
      modeFlatlay: '3 Screens',
      modeFocus: '1 Screen',
    },
    screen1: {
      title: 'ATTAGO',
      exercisesBtn: 'Exercises',
      searchPlaceholder: 'Search exercise or muscle',
      searchClear: 'Clear search',
      searchCount: (n: number) =>
        n === 0
          ? 'Not found. Try another name or a muscle group.'
          : n === 1
            ? '1 exercise found'
            : `${n} exercises found`,
      tapHint: 'Tap any exercise for full-screen demo',
      startBtn: 'GO',
      restartBtn: 'GO',
      figureNotifTitle: (visit: number) =>
        `Tip (${visit}/3): Customize your athlete & colors`,
      figureNotifCta: 'Customize',
    },
    screen2: {
      title: 'STILL FIT YOUR LIFE?',
      sections: {
        mine: 'My exercises',
        training: 'Training',
        life: 'Work & sitting',
        equipment: 'Equipment',
        focus: 'Focus',
      },
      back: 'Back',
      sitsShort: 'sits a lot',
      customActive:
        'You are training with your own list. This choice only counts again when you go back to the automatic plan.',
      mine: {
        summary: (n: number, custom: boolean, minutes: number) =>
          `${custom ? 'Own list' : 'Automatic'} · ${n} ${n === 1 ? 'exercise' : 'exercises'} · ± ${minutes} min`,
        autoHint: 'This is your automatic plan. Change something and it becomes your own list.',
        customHint: 'This is your own list for the workout.',
        sets: 'Sets',
        amount: { reps: 'Repetitions', seconds: 'Seconds', minutes: 'Minutes' },
        less: 'less',
        more: 'more',
        add: 'Add exercise',
        replace: 'Replace',
        replaceTitle: (name: string) => `Replace ${name} with:`,
        up: 'Move up',
        down: 'Move down',
        remove: 'Remove',
        noOptions: 'Nothing found that is not in your list yet.',
        cancel: 'Cancel',
        reset: 'Back to the automatic plan',
      },
      intensity: 'Intensity',
      duration: 'Duration',
      difficulty: 'Level',
      difficultyOptions: {
        rookie: 'Rookie',
        operator: 'Intermediate',
        veteran: 'Veteran',
      } as Record<Difficulty, string>,
      occupations: {
        office: 'Office',
        standing: 'Standing',
        driver: 'Driving',
      } as Record<Occupation, string>,
      sitsQuestion: 'Sit a lot?',
      equipmentBodyweight: 'Bodyweight',
      equipmentKettlebell: '+ Kettlebell',
      targets: {
        posture_back: 'Posture & Back',
        mobility: 'Mobility',
        core_strength: 'Strength & Core',
        conditioning: 'Conditioning',
      } as Record<FocusTarget, string>,
      disclaimer: 'Not medical advice. Use at your own risk.',
    },
    screen3: {
      title: 'MENU & OPTIONS',
      subtitle: 'Pro advice, gear, exercises & app settings',
      blocks: {
        pros: {
          title: 'Advice & Pros',
          sub: 'Risk check & sports physio review',
        },
        gear: {
          title: 'Approved Gear',
          sub: 'Founder-tested rings, bands & wraps',
        },
        library: {
          title: 'All 30 Exercises',
          sub: '10 muscle groups × 3 · Incl. Kettlebell',
        },
        options: {
          title: 'App Options',
          sub: 'Theme, language, notifications & feedback',
        },
      },
      notifOnShort: 'Alerts on',
      notifOffShort: 'Alerts off',
    },
    fullscreen: {
      cueLabel: 'Form cue',
      prevExercise: 'Prev',
      nextExercise: 'Next',
      exitFullscreen: 'Close',
      customizeColors: 'Colors',
      sessionTitle: 'ACTIVE WORKOUT',
      setLabel: 'Set',
      ofLabel: 'of',
      workLabel: 'Work',
      restLabel: 'Rest',
      pause: 'Pause',
      resume: 'Resume',
      nextSet: 'Next set',
      finishWorkout: 'Finish',
      doneTitle: 'Mission complete',
      doneBody: 'You finished every movement for today. Steady daily reps build lasting strength.',
      backToPlan: 'Back to plan',
    },
    access: {
      title: 'Full version',
      web: 'This web demo is fully open',
      daysLeft: '{n} free days left',
      lastDay: 'Last free day',
      expired: 'Your free days are over',
      lifetime: 'Active, for life',
      webInfo:
        'Everything is open in this web demo. The Android app is coming to Google Play: 7 days free, then €1 once.',
      bullets: [
        'Your guided workout every day, fitted to your life',
        'Pay once: no subscription, no ads',
        'Viewing your plan and every exercise always stays free',
      ],
      allOpen: 'Everything is open.',
      buy: 'BUY THE FULL VERSION',
      buyFor: 'BUY FOR {price}',
      busy: 'ONE MOMENT…',
      restore: 'Restore purchase',
      codeLabel: 'Already have a code? Enter it here',
      codeSubmit: 'Use',
      thanks: 'Done, thank you! The full version is open.',
      pending: 'Your payment is on its way. The app opens as soon as Google Play confirms it.',
      restored: 'Your purchase is back.',
      nothingToRestore: 'No purchase found for this Google account.',
      codeThanks: 'The code is right: the full version is open. The same code also works in Bazibo and Cortibo.',
      errors: {
        'no-store': 'Google Play cannot be reached now. Check your connection and try again.',
        cancelled: 'Not bought. You have not been charged.',
        failed: 'Google Play could not complete this. Try again later.',
      },
      codeErrors: {
        format: 'This is not a valid code. Paste the whole code, starting with BZB1.',
        signature: 'This code is not right. Paste it exactly as you received it.',
        revoked: 'This code has been withdrawn.',
        unsupported: 'Your phone cannot check the code yet. Update Android System WebView and try again.',
      },
    },
    modals: {
      close: 'Close',
      figureTitle: 'Customize your athlete',
      figureSub: 'Choose body type and colors so you immediately identify with every movement.',
      bodyType: 'Body type',
      male: 'Male',
      female: 'Female',
      skinTone: 'Skin tone',
      hairColor: 'Hair color',
      outfitColor: 'Kit color',
      prosTitle: 'Your Risks & Pros (Wanted)',
      prosSub: 'Matched to your lifestyle on Screen 2. Currently recruiting trainers & sports physios for launch.',
      prosWantedTitle: 'Wanted: Trainers, Sports Physios & Instagram Profiles',
      prosWantedBody:
        'Are you a calisthenics coach, sports physio, or personal trainer interested in featuring your Instagram profile and form reviews inside Attago? Send a message to:',
      gearTitle: 'Approved Gear (Wanted)',
      gearSub: 'Only personally tested calisthenics and kettlebell gear will be featured here.',
      gearWantedTitle: 'Wanted: Approved Gear & Partner Brands',
      gearWantedBody:
        'We are currently curating our first lineup of tested wood rings, mobility bands, wrist wraps, and kettlebells. Have a product tip or partnership inquiry? Send a message to:',
      mailNowBtn: 'Send email',
      copyEmailBtn: 'Copy email',
      emailCopied: 'Email copied',
      plannedCategoriesLabel: 'Planned categories',
      plannedCategories: [
        'Birch Wood Gymnastic Rings',
        'Anti-Sitting Mobility Band Kit',
        'Wrist Wraps & Outdoor Grip',
        'Cast-Iron Kettlebells (8–24 kg)',
      ],
      optionsTitle: 'App Options & Feedback',
      optionsSub: 'Adjust theme and language or share feedback for our Instagram launch.',
      themeLabel: 'Theme',
      darkLabel: 'Dark (Tactical)',
      lightLabel: 'Light (Daylight)',
      languageLabel: 'Language',
      notificationsLabel: 'Daily notifications',
      notificationsOn: 'On',
      notificationsOff: 'Off',
      reminderTimeLabel: 'Reminder time',
      figureOptionLabel: 'Your figure (Male/Female & colors)',
      figureOptionBtn: 'Edit figure',
      feedbackLabel: 'Share prototype feedback',
      feedbackContactPh: 'Email or @instagram (optional)',
      feedbackNotePh: 'What should we refine before launch?',
      submitFeedback: 'Send feedback',
      feedbackDone: 'Thanks! Your feedback has been saved.',
      validationError: 'Please enter a valid email address or @instagram handle.',
    },
  },
};

export const COACHES: CoachProfile[] = [
  {
    id: 'rik-van-dijk',
    name: 'Rik van Dijk',
    role: {
      nl: 'Ex-Mariniers Sportinstructeur',
      en: 'Former Marine PT Instructor',
    },
    specialty: {
      nl: 'Basis Calisthenics · Kracht & Core',
      en: 'Foundational Calisthenics · Strength & Core',
    },
    location: 'Rotterdam, NL',
    instagram: '@rik.combatfit',
    reviewFee: '€15 / video check',
    responseTime: { nl: 'Binnen 24u', en: 'Within 24h' },
    bio: {
      nl: '12 jaar ervaring in het duurzaam opbouwen van rekruten met focus op strakke techniek.',
      en: '12 years building durable bodyweight strength with strict focus on clean form.',
    },
    image: ASSETS.coachRik,
  },
  {
    id: 'sanne-vermeulen',
    name: 'Sanne Vermeulen',
    role: {
      nl: 'Sportfysiotherapeut & Mobiliteit',
      en: 'Sports Physio & Mobility Coach',
    },
    specialty: {
      nl: 'Anti-Zitten · Onderrug, Nek & Heupen',
      en: 'Anti-Sitting · Lower Back, Neck & Hips',
    },
    location: 'Utrecht, NL',
    instagram: '@sanne.moves',
    reviewFee: '€19 / houdingscheck',
    responseTime: { nl: 'Binnen 24u', en: 'Within 24h' },
    bio: {
      nl: 'Helpt kantoorwerkers pijnvrij starten met calisthenics en soepelere heupen.',
      en: 'Helps desk workers start calisthenics pain-free with mobile hips and resilient backs.',
    },
    image: ASSETS.coachSanne,
  },
];

export const APPROVED_GEAR: GearItem[] = [
  {
    id: 'wood-rings',
    name: {
      nl: 'Tactische Berkenhouten Ringen',
      en: 'Tactical Birch Wood Rings',
    },
    category: { nl: 'Trekkracht & Rug', en: 'Pull Strength & Back' },
    price: '€44,95',
    partner: 'Decathlon / Bol Partner',
    affiliateUrl: 'https://combatcalisthenics.example/partner/birch-rings?ref=cc-founder',
    image: ASSETS.gearRings,
    summary: {
      nl: '28mm berkenhout met genummerde olijfgroene banden. Hang je in 30 sec aan elke tak of rek.',
      en: '28mm birch wood with numbered olive straps. Sets up in 30s on any bar or park branch.',
    },
    founderNote: {
      nl: 'De beste enkele investering voor rugversterking op beginnersniveau.',
      en: 'Best single tool for beginner back strengthening and inverted rows.',
    },
    specs: {
      nl: ['28mm wedstrijddiameter', 'Draagkracht 300 kg'],
      en: ['28mm competition grip', 'Rated 300 kg'],
    },
  },
  {
    id: 'mobility-bands',
    name: {
      nl: 'Anti-Zitten Mobiliteit Bandset',
      en: 'Anti-Sitting Mobility Band Kit',
    },
    category: { nl: 'Mobiliteit & Schouders', en: 'Mobility & Shoulders' },
    price: '€29,90',
    partner: 'Gorilla Sports Partner',
    affiliateUrl: 'https://combatcalisthenics.example/partner/mobility-bands?ref=cc-founder',
    image: ASSETS.gearBands,
    summary: {
      nl: '3 weerstandsniveaus + triggerpoint-bal om heupen en schouders na werk los te maken.',
      en: '3 latex bands + trigger-point ball to open tight hips and shoulders after desk hours.',
    },
    founderNote: {
      nl: 'Past plat in elke rugzak of bureaula voor snelle pauze-mobiliteit.',
      en: 'Packs flat in any backpack or desk drawer for quick mobility breaks.',
    },
    specs: {
      nl: ['100% natuurrubber', 'Inclusief triggerpoint-bal'],
      en: ['100% natural latex', 'Includes trigger-point ball'],
    },
  },
  {
    id: 'wrist-wraps',
    name: {
      nl: 'Combat Polsbandages & Grip',
      en: 'Combat Wrist Wraps & Chalk',
    },
    category: { nl: 'Polssteun & Grip', en: 'Wrist Support & Grip' },
    price: '€24,50',
    partner: 'Calisthenics Gear Partner',
    affiliateUrl: 'https://combatcalisthenics.example/partner/wrist-wraps?ref=cc-founder',
    image: ASSETS.gearWraps,
    summary: {
      nl: 'Stevig katoenen polssteun voor push-ups en planks, met compact gripzakje.',
      en: 'Heavy woven cotton wrist support for push-ups and planks, with outdoor chalk pouch.',
    },
    founderNote: {
      nl: 'Ideaal bij stijve polsen in de eerste weken van push-ups.',
      en: 'Ideal for wrist comfort during early push-up progressions.',
    },
    specs: {
      nl: ['Ademend zwaar canvas', 'Snel verstelbaar'],
      en: ['Breathable heavy canvas', 'Quick twist tension'],
    },
  },
];

export function isDefaultOfficeRookiePlan(profile: UserProfile): boolean {
  return (
    profile.equipment === 'bodyweight' &&
    profile.difficulty === 'rookie' &&
    profile.occupation === 'office' &&
    profile.sitsAlot === true &&
    profile.duration === 20 &&
    profile.targets.includes('posture_back') &&
    profile.targets.includes('mobility') &&
    profile.targets.length === 2 &&
    profile.intensity <= 5
  );
}

export function generateWorkoutPlan(
  profile: UserProfile,
  lang: Language
): GeneratedPlan {
  const isNl = lang === 'nl';
  const defaultExact = isDefaultOfficeRookiePlan(profile);

  let riskHeadline = '';
  let riskBody = '';
  const riskTags: string[] = [];

  if (defaultExact) {
    riskHeadline = isNl
      ? 'Profiel (Kantoor/Zitten):'
      : 'Profile (Office/Sitting):';
    riskBody = isNl
      ? 'Verhoogd risico op onderrug- en nekklachten. Verkorte heupbuigers.'
      : 'Elevated risk of lower-back and neck tension. Shortened hip flexors.';
    riskTags.push(
      isNl ? 'Onderrug & nek' : 'Lower back & neck',
      isNl ? 'Verkorte heupbuigers' : 'Tight hip flexors'
    );
  } else if (profile.occupation === 'office' || profile.sitsAlot) {
    riskHeadline = isNl
      ? 'Profiel (Zittend/Kantoor):'
      : 'Profile (Sitting/Office):';
    riskBody = isNl
      ? 'Verhoogd risico op onderrug- en nekklachten. Verkorte heupbuigers en stijve bovenrug.'
      : 'Elevated risk of lower-back and neck strain. Tight hip flexors and stiff thoracic spine.';
    riskTags.push(
      isNl ? 'Onderrug & nek' : 'Lower back & neck',
      isNl ? 'Heupmobiliteit' : 'Hip mobility'
    );
  } else if (profile.occupation === 'standing') {
    riskHeadline = isNl
      ? 'Profiel (Staand/Fysiek):'
      : 'Profile (Standing/Physical):';
    riskBody = isNl
      ? 'Hogere belasting op enkels, onderrug en schouders. Rompspanning en herstel staan centraal.'
      : 'Higher load on ankles, lower back, and shoulders. Trunk stability and recovery are key.';
    riskTags.push(
      isNl ? 'Schoudercontrole' : 'Scapular control',
      isNl ? 'Gewrichtsherstel' : 'Joint recovery'
    );
  } else {
    riskHeadline = isNl
      ? 'Profiel (Onderweg/Chauffeur):'
      : 'Profile (Driving/On Road):';
    riskBody = isNl
      ? 'Langdurige stuurhouding geeft druk op de onderrug, vastzittende schouders en zwakkere bilspieren.'
      : 'Extended driving posture loads the lumbar spine, tightens shoulders, and weakens glutes.';
    riskTags.push(
      isNl ? 'Lumbar ontlasting' : 'Lumbar relief',
      isNl ? 'Bil- & schouderactivatie' : 'Glute & shoulder activation'
    );
  }

  const focusLabel = isNl ? 'AANBEVOLEN FOCUS' : 'RECOMMENDED FOCUS';
  const focusBody = defaultExact
    ? isNl
      ? 'Extra mobiliteit, core & rugversterking automatisch toegevoegd.'
      : 'Extra mobility, core & back strengthening automatically added.'
    : isNl
      ? 'Op maat afgestemd op jouw duur, belasting en herstelfocus.'
      : 'Automatically balanced for your duration, daily load, and focus goals.';

  if (defaultExact) {
    const exercises: ExerciseItem[] = isNl
      ? [
          {
            id: 'ex-1',
            order: 1,
            title: 'Heup- & rugmobiliteit (anti-zitten)',
            prescription: '5 min',
            durationSeconds: 300,
            restSeconds: 20,
            sets: 1,
            cue: 'Duw je achterste heup zacht naar voren, open je borst en strek beide armen rustig omhoog.',
            category: 'mobility',
            animationId: 'hip_back_mobility',
            muscles: ['Heupbuigers', 'Bovenrug', 'Onderrug'],
          },
          {
            id: 'ex-2',
            order: 2,
            title: 'Push-ups (aangepast)',
            prescription: '3 sets x 10',
            durationSeconds: 40,
            restSeconds: 45,
            sets: 3,
            cue: 'Handen verhoogd op een bankje of stevige rand. Houd ellebogen op 45° en één strakke lijn.',
            category: 'push',
            animationId: 'pushup_incline',
            muscles: ['Borst', 'Triceps', 'Core'],
          },
          {
            id: 'ex-3',
            order: 3,
            title: 'Plank & Core',
            prescription: '3 sets x 30 sec',
            durationSeconds: 30,
            restSeconds: 40,
            sets: 3,
            cue: 'Ellebogen onder je schouders, bekken licht kantelen (geen holle rug) en rustig doorademen.',
            category: 'core',
            animationId: 'plank_core',
            muscles: ['Diepe Core', 'Bilspieren', 'Schouders'],
          },
          {
            id: 'ex-4',
            order: 4,
            title: 'Rugversterking',
            prescription: '3 sets x 8',
            durationSeconds: 35,
            restSeconds: 45,
            sets: 3,
            cue: 'Prone Y-W-T lifts: til borst licht op, trek ellebogen naar achteren en knijp schouderbladen 2 sec samen.',
            category: 'pull_back',
            animationId: 'back_ywt',
            muscles: ['Bovenrug', 'Schouderbladen', 'Onderrug'],
          },
        ]
      : [
          {
            id: 'ex-1',
            order: 1,
            title: 'Hip & Back Mobility (Anti-Sitting)',
            prescription: '5 min',
            durationSeconds: 300,
            restSeconds: 20,
            sets: 1,
            cue: 'Drive back hip gently forward, lift your chest, and reach overhead smoothly.',
            category: 'mobility',
            animationId: 'hip_back_mobility',
            muscles: ['Hip Flexors', 'Thoracic Spine', 'Lower Back'],
          },
          {
            id: 'ex-2',
            order: 2,
            title: 'Push-ups (Modified)',
            prescription: '3 sets x 10',
            durationSeconds: 40,
            restSeconds: 45,
            sets: 3,
            cue: 'Hands elevated on a sturdy bench. Keep elbows at 45° with glutes and core braced.',
            category: 'push',
            animationId: 'pushup_incline',
            muscles: ['Chest', 'Triceps', 'Core'],
          },
          {
            id: 'ex-3',
            order: 3,
            title: 'Plank & Core',
            prescription: '3 sets x 30 sec',
            durationSeconds: 30,
            restSeconds: 40,
            sets: 3,
            cue: 'Elbows under shoulders, slight pelvic tuck to protect the lower back, steady breathing.',
            category: 'core',
            animationId: 'plank_core',
            muscles: ['Deep Core', 'Glutes', 'Shoulders'],
          },
          {
            id: 'ex-4',
            order: 4,
            title: 'Back Strengthening',
            prescription: '3 sets x 8',
            durationSeconds: 35,
            restSeconds: 45,
            sets: 3,
            cue: 'Prone Y-W-T lifts: lift chest slightly, pull elbows back, and squeeze shoulder blades 2s.',
            category: 'pull_back',
            animationId: 'back_ywt',
            muscles: ['Upper Back', 'Scapulae', 'Lower Back'],
          },
        ];

    return {
      riskHeadline,
      riskBody,
      riskTags,
      focusLabel,
      focusBody,
      planSubtitle: isNl
        ? 'WEEK 1 - DAG 1: Basis Calisthenics (+ Mobiliteit)'
        : 'WEEK 1 - DAY 1: Foundational Calisthenics (+ Mobility)',
      beginnerCaption: isNl ? 'Ontworpen voor beginners.' : 'Designed for beginners.',
      exercises,
      estimatedKcal: 135,
    };
  }

  const setsBase =
    profile.difficulty === 'rookie' ? 3 : profile.difficulty === 'operator' ? 4 : 5;
  const repScale =
    (profile.difficulty === 'rookie' ? 1 : profile.difficulty === 'operator' ? 1.35 : 1.75) *
    (0.85 + profile.intensity * 0.035);
  const restSec = profile.intensity >= 8 ? 35 : profile.intensity >= 5 ? 45 : 55;
  const mobMinutes = profile.sitsAlot || profile.targets.includes('mobility') ? 6 : 4;
  const pushReps = Math.max(8, Math.round(10 * repScale));
  const coreSec = Math.max(25, Math.round((30 + profile.intensity * 3) / 5) * 5);
  const backReps = Math.max(8, Math.round(9 * repScale));

  if (profile.equipment === 'kettlebell') {
    const kbReps = Math.max(10, Math.round(12 * repScale));
    const gobletReps = Math.max(8, Math.round(10 * repScale));
    const kbExercises: ExerciseItem[] = [
      {
        id: 'kb-1',
        order: 1,
        title: isNl
          ? 'Heup- & rugmobiliteit (anti-zitten)'
          : 'Hip & Back Mobility (Anti-Sitting)',
        prescription: `${mobMinutes} min`,
        durationSeconds: mobMinutes * 60,
        restSeconds: 20,
        sets: 1,
        cue: isNl
          ? 'Maak heupbuigers en bovenrug soepel voordat je met de kettlebell start.'
          : 'Open hip flexors and thoracic spine before touching the kettlebell.',
        category: 'mobility',
        animationId: 'hip_back_mobility',
        muscles: isNl
          ? ['Heupbuigers', 'Bovenrug', 'Onderrug']
          : ['Hip Flexors', 'Thoracic Spine', 'Lower Back'],
      },
      {
        id: 'kb-2',
        order: 2,
        title: isNl
          ? 'Kettlebell Swing (heupkracht & rug)'
          : 'Kettlebell Swing (Hips & Back)',
        prescription: `${setsBase} sets x ${kbReps}`,
        durationSeconds: 45,
        restSeconds: restSec,
        sets: setsBase,
        cue: isNl
          ? 'Scharnier vanuit je heupen met rechte rug. Duw explosief naar voren tot schouderhoogte.'
          : 'Hinge cleanly from the hips with a flat back. Snap hips forward to chest height.',
        category: 'pull_back',
        animationId: 'kettlebell_swing',
        muscles: isNl
          ? ['Bilspieren', 'Hamstrings', 'Onderrug']
          : ['Glutes', 'Hamstrings', 'Lower Back'],
      },
      {
        id: 'kb-3',
        order: 3,
        title: isNl
          ? 'Kettlebell Goblet Squat'
          : 'Kettlebell Goblet Squat',
        prescription: `${setsBase} sets x ${gobletReps}`,
        durationSeconds: 45,
        restSeconds: restSec,
        sets: setsBase,
        cue: isNl
          ? 'Houd de kettlebell dicht bij je borst, zak diep tussen je knieën met rechte romp.'
          : 'Hold kettlebell tight at your chest, drop deep between knees with an upright torso.',
        category: 'conditioning',
        animationId: 'kettlebell_goblet_squat',
        muscles: isNl
          ? ['Quadriceps', 'Bilspieren', 'Core']
          : ['Quads', 'Glutes', 'Core'],
      },
      {
        id: 'kb-4',
        order: 4,
        title: isNl
          ? profile.difficulty === 'rookie'
            ? 'Push-ups (aangepast) & Core'
            : 'Tactische Push-ups (vloer)'
          : profile.difficulty === 'rookie'
            ? 'Push-ups (Modified) & Core'
            : 'Tactical Push-ups (Floor)',
        prescription: `${setsBase} sets x ${pushReps}`,
        durationSeconds: 40,
        restSeconds: restSec,
        sets: setsBase,
        cue: isNl
          ? 'Combineer duwkracht met strakke rompspanning als tegenhanger van de kettlebell swings.'
          : 'Pair clean pushing mechanics with a braced trunk to balance your kettlebell swings.',
        category: 'push',
        animationId:
          profile.difficulty === 'rookie' ? 'pushup_incline' : 'pushup_floor',
        muscles: isNl ? ['Borst', 'Triceps', 'Core'] : ['Chest', 'Triceps', 'Core'],
      },
    ];

    return {
      riskHeadline,
      riskBody,
      riskTags,
      focusLabel,
      focusBody: isNl
        ? 'Kettlebell + Calisthenics: extra focus op sterke heupen, bilspieren en rug.'
        : 'Kettlebell + Calisthenics: extra focus on posterior chain, hips, and back strength.',
      planSubtitle: isNl
        ? `WEEK 1 - DAG 1: Kettlebell & Calisthenics (${profile.duration} min)`
        : `WEEK 1 - DAY 1: Kettlebell & Calisthenics (${profile.duration} min)`,
      beginnerCaption: isNl
        ? 'Kettlebell-plan · Techniek vóór gewicht.'
        : 'Kettlebell plan · Form before load.',
      exercises: kbExercises,
      estimatedKcal: Math.round(profile.duration * (6.8 + profile.intensity * 0.65)),
    };
  }

  const exercises: ExerciseItem[] = [
    {
      id: 'dyn-1',
      order: 1,
      title: isNl
        ? profile.sitsAlot
          ? 'Heup- & rugmobiliteit (anti-zitten)'
          : 'Dynamische gewrichtsmobiliteit'
        : profile.sitsAlot
          ? 'Hip & Back Mobility (Anti-Sitting)'
          : 'Dynamic Joint Mobility',
      prescription: `${mobMinutes} min`,
      durationSeconds: mobMinutes * 60,
      restSeconds: 20,
      sets: 1,
      cue: isNl
        ? 'Open de heupbuigers met diepe lunge-strekking en rustige schoudermobiliteit.'
        : 'Open hip flexors with deep lunge reaches and slow shoulder mobility.',
      category: 'mobility',
      animationId: 'hip_back_mobility',
      muscles: isNl
        ? ['Heupbuigers', 'Bovenrug', 'Onderrug']
        : ['Hip Flexors', 'Thoracic Spine', 'Lower Back'],
    },
    {
      id: 'dyn-2',
      order: 2,
      title: isNl
        ? profile.difficulty === 'rookie'
          ? 'Push-ups (aangepast)'
          : profile.difficulty === 'operator'
            ? 'Tactische Push-ups (tempo)'
            : 'Archer / Diamond Push-ups'
        : profile.difficulty === 'rookie'
          ? 'Push-ups (Modified)'
          : profile.difficulty === 'operator'
            ? 'Tactical Tempo Push-ups'
            : 'Archer / Diamond Push-ups',
      prescription: `${setsBase} sets x ${pushReps}`,
      durationSeconds: 45,
      restSeconds: restSec,
      sets: setsBase,
      cue: isNl
        ? 'Zak gecontroleerd in 2 seconden en druk explosief uit. Houd één strakke lijn.'
        : 'Lower under control for 2 seconds and press explosively. Keep one rigid line.',
      category: 'push',
      animationId:
        profile.difficulty === 'rookie' ? 'pushup_incline' : 'pushup_floor',
      muscles: isNl ? ['Borst', 'Triceps', 'Core'] : ['Chest', 'Triceps', 'Core'],
    },
    {
      id: 'dyn-3',
      order: 3,
      title: isNl
        ? profile.difficulty === 'veteran'
          ? 'Hollow Body Hold & Core'
          : 'Plank & Core Stabilisatie'
        : profile.difficulty === 'veteran'
          ? 'Hollow Body Hold & Core'
          : 'Plank & Core Stability',
      prescription: `${setsBase} sets x ${coreSec} sec`,
      durationSeconds: coreSec,
      restSeconds: restSec - 5,
      sets: setsBase,
      cue: isNl
        ? 'Ribben laag, buik strak en adem rustig door de neus.'
        : 'Keep ribs tucked, core braced, and breathe steadily through the nose.',
      category: 'core',
      animationId:
        profile.difficulty === 'veteran' ? 'hollow_hold' : 'plank_core',
      muscles: isNl
        ? ['Diepe Core', 'Heupbuigers', 'Romp']
        : ['Deep Core', 'Hip Flexors', 'Trunk'],
    },
    {
      id: 'dyn-4',
      order: 4,
      title: isNl
        ? profile.difficulty === 'rookie'
          ? 'Rugversterking (Y-W-T)'
          : profile.targets.includes('conditioning')
            ? 'Tactische Squat-Burpee'
            : 'Inverted Rows / Trekkracht'
        : profile.difficulty === 'rookie'
          ? 'Back Strengthening (Y-W-T)'
          : profile.targets.includes('conditioning')
            ? 'Tactical Squat-Burpee'
            : 'Inverted Rows / Pull Progression',
      prescription: `${setsBase} sets x ${backReps}`,
      durationSeconds: 40,
      restSeconds: restSec,
      sets: setsBase,
      cue: isNl
        ? 'Trek vanuit je ellebogen en houd 2 seconden spanning bovenin.'
        : 'Drive through your elbows and hold 2 seconds of tension at the top.',
      category: 'pull_back',
      animationId:
        profile.difficulty === 'rookie'
          ? 'back_ywt'
          : profile.targets.includes('conditioning')
            ? 'squat_burpee'
            : 'inverted_row',
      muscles: isNl
        ? ['Bovenrug', 'Lats', 'Core']
        : ['Upper Back', 'Lats', 'Core'],
    },
  ];

  const subtitleMap: Record<Difficulty, { nl: string; en: string }> = {
    rookie: {
      nl: `WEEK 1 - DAG 1: Basis Calisthenics (${profile.duration} min)`,
      en: `WEEK 1 - DAY 1: Foundational Calisthenics (${profile.duration} min)`,
    },
    operator: {
      nl: `WEEK 1 - DAG 1: Combat Opbouw (${profile.duration} min)`,
      en: `WEEK 1 - DAY 1: Combat Progression (${profile.duration} min)`,
    },
    veteran: {
      nl: `WEEK 1 - DAG 1: Spec-Ops Kracht (${profile.duration} min)`,
      en: `WEEK 1 - DAY 1: Spec-Ops Strength (${profile.duration} min)`,
    },
  };

  const captionMap: Record<Difficulty, { nl: string; en: string }> = {
    rookie: { nl: 'Ontworpen voor beginners.', en: 'Designed for beginners.' },
    operator: { nl: 'Gevorderde basis.', en: 'Intermediate progression.' },
    veteran: { nl: 'Hoge intensiteit · Techniek eerst.', en: 'High intensity · Form first.' },
  };

  return {
    riskHeadline,
    riskBody,
    riskTags,
    focusLabel,
    focusBody,
    planSubtitle: subtitleMap[profile.difficulty][lang],
    beginnerCaption: captionMap[profile.difficulty][lang],
    exercises,
    estimatedKcal: Math.round(profile.duration * (5.5 + profile.intensity * 0.6)),
  };
}

export interface LibraryExercise {
  animationId: ExerciseAnimationId;
  title: { nl: string; en: string };
  level: { nl: string; en: string };
  prescription: { nl: string; en: string };
  cue: { nl: string; en: string };
  muscles: { nl: string[]; en: string[] };
}

export const EXERCISE_LIBRARY: LibraryExercise[] = [
  {
    animationId: 'hip_back_mobility',
    title: {
      nl: 'Heup- & rugmobiliteit (anti-zitten)',
      en: 'Hip & Back Mobility (Anti-Sitting)',
    },
    level: { nl: 'Rookie · Mobiliteit', en: 'Rookie · Mobility' },
    prescription: { nl: '5 min', en: '5 min' },
    cue: {
      nl: 'Duw je achterste heup zacht naar voren terwijl je de borst opent en je armen recht omhoog strekt.',
      en: 'Drive the back hip gently forward while lifting your chest and reaching arms overhead.',
    },
    muscles: {
      nl: ['Heupbuigers', 'Bovenrug', 'Onderrug'],
      en: ['Hip Flexors', 'Thoracic Spine', 'Lower Back'],
    },
  },
  {
    animationId: 'pushup_incline',
    title: {
      nl: 'Push-ups (aangepast · verhoogd)',
      en: 'Push-ups (Modified · Incline)',
    },
    level: { nl: 'Rookie · Duwkracht', en: 'Rookie · Push' },
    prescription: { nl: '3 sets x 10', en: '3 sets x 10' },
    cue: {
      nl: 'Handen op een stevig bankje. Zak gecontroleerd in 2 seconden met ellebogen op 45°.',
      en: 'Plant hands on a sturdy bench. Lower under control for 2 seconds with elbows at 45°.',
    },
    muscles: {
      nl: ['Borst', 'Triceps', 'Core'],
      en: ['Chest', 'Triceps', 'Core'],
    },
  },
  {
    animationId: 'plank_core',
    title: { nl: 'Plank & Core Stabilisatie', en: 'Plank & Core Stability' },
    level: { nl: 'Rookie · Core', en: 'Rookie · Core' },
    prescription: { nl: '3 sets x 30 sec', en: '3 sets x 30 sec' },
    cue: {
      nl: 'Ellebogen onder je schouders, bekken licht kantelen en rustig doorademen.',
      en: 'Stack elbows under shoulders, tuck pelvis slightly, and breathe steadily.',
    },
    muscles: {
      nl: ['Diepe Core', 'Bilspieren', 'Schouders'],
      en: ['Deep Core', 'Glutes', 'Shoulders'],
    },
  },
  {
    animationId: 'back_ywt',
    title: {
      nl: 'Rugversterking (Prone Y-W-T)',
      en: 'Back Strengthening (Prone Y-W-T)',
    },
    level: { nl: 'Rookie · Houding & Rug', en: 'Rookie · Posture & Back' },
    prescription: { nl: '3 sets x 8', en: '3 sets x 8' },
    cue: {
      nl: 'Til borst en armen licht op, trek ellebogen naar achteren en knijp schouderbladen 2 sec samen.',
      en: 'Lift chest slightly, pull elbows back, and hold a 2-second shoulder-blade squeeze.',
    },
    muscles: {
      nl: ['Bovenrug', 'Schouderbladen', 'Onderrug'],
      en: ['Upper Back', 'Scapulae', 'Lower Back'],
    },
  },
  {
    animationId: 'pushup_floor',
    title: { nl: 'Tactische Push-ups (vloer)', en: 'Tactical Push-ups (Floor)' },
    level: { nl: 'Gevorderd · Duwkracht', en: 'Intermediate · Push' },
    prescription: { nl: '4 sets x 14', en: '4 sets x 14' },
    cue: {
      nl: 'Romp strak als één lijn. Zak tot vlak boven de mat en druk explosief uit.',
      en: 'Keep torso rigid as one unit. Lower just above the mat and press explosively.',
    },
    muscles: {
      nl: ['Borst', 'Schouders', 'Triceps'],
      en: ['Chest', 'Shoulders', 'Triceps'],
    },
  },
  {
    animationId: 'inverted_row',
    title: { nl: 'Inverted Rows / Trekkracht', en: 'Inverted Rows / Pull' },
    level: { nl: 'Gevorderd · Rug', en: 'Intermediate · Back' },
    prescription: { nl: '4 sets x 12', en: '4 sets x 12' },
    cue: {
      nl: 'Hang gestrekt onder lage stang of ringen. Trek borst naar de stang zonder doorhangen.',
      en: 'Hang straight beneath a low bar or rings. Pull chest to bar without dropping hips.',
    },
    muscles: {
      nl: ['Bovenrug', 'Lats', 'Biceps'],
      en: ['Upper Back', 'Lats', 'Biceps'],
    },
  },
  {
    animationId: 'hollow_hold',
    title: { nl: 'Hollow Body Hold', en: 'Hollow Body Hold' },
    level: { nl: 'Veteraan · Core', en: 'Veteran · Core' },
    prescription: { nl: '5 sets x 45 sec', en: '5 sets x 45 sec' },
    cue: {
      nl: 'Druk onderrug volledig plat in de mat met gestrekte armen en laag zwevende benen.',
      en: 'Press lower back flat into the mat with arms extended overhead and low hovering legs.',
    },
    muscles: {
      nl: ['Diepe Core', 'Buikspieren', 'Heupbuigers'],
      en: ['Deep Core', 'Abs', 'Hip Flexors'],
    },
  },
  {
    animationId: 'split_squat',
    title: {
      nl: 'Split Squats & Bil-activatie',
      en: 'Split Squats & Glute Activation',
    },
    level: { nl: 'Alle niveaus · Benen', en: 'All Levels · Legs' },
    prescription: { nl: '3 rondes x 40 sec', en: '3 rounds x 40 sec' },
    cue: {
      nl: 'Zak recht omlaag tot achterste knie net boven de mat zweeft en duw op via je voorste hak.',
      en: 'Drop vertically until back knee hovers above mat and drive up through front heel.',
    },
    muscles: {
      nl: ['Quadriceps', 'Bilspieren', 'Heupstabiliteit'],
      en: ['Quads', 'Glutes', 'Hip Stability'],
    },
  },
  {
    animationId: 'squat_burpee',
    title: { nl: 'Tactische Squat-Burpee', en: 'Tactical Squat-Burpee' },
    level: { nl: 'Conditie · Full Body', en: 'Conditioning · Full Body' },
    prescription: { nl: '4 rondes x 40 sec', en: '4 rounds x 40 sec' },
    cue: {
      nl: 'Squat omlaag, stap naar strakke plank, trek voeten terug en strek krachtig op.',
      en: 'Squat down, kick back to crisp plank, snap feet under hips, and extend tall.',
    },
    muscles: {
      nl: ['Benen', 'Core', 'Conditie'],
      en: ['Legs', 'Core', 'Conditioning'],
    },
  },
  {
    animationId: 'kettlebell_swing',
    title: {
      nl: 'Kettlebell Swing (Heupkracht)',
      en: 'Kettlebell Swing (Hip Hinge)',
    },
    level: { nl: 'Kettlebell · Rug & Heup', en: 'Kettlebell · Back & Hips' },
    prescription: { nl: '3 sets x 12', en: '3 sets x 12' },
    cue: {
      nl: 'Scharnier vanuit de heupen met rechte rug en zwaai krachtig tot borsthoogte.',
      en: 'Hinge cleanly from the hips with a neutral spine and snap powerfully to chest height.',
    },
    muscles: {
      nl: ['Bilspieren', 'Hamstrings', 'Onderrug'],
      en: ['Glutes', 'Hamstrings', 'Lower Back'],
    },
  },
  {
    animationId: 'kettlebell_goblet_squat',
    title: {
      nl: 'Kettlebell Goblet Squat',
      en: 'Kettlebell Goblet Squat',
    },
    level: { nl: 'Kettlebell · Benen & Core', en: 'Kettlebell · Legs & Core' },
    prescription: { nl: '3 sets x 10', en: '3 sets x 10' },
    cue: {
      nl: 'Houd de kettlebell stevig voor de borst, ellebogen laag, zak gecontroleerd diep.',
      en: 'Hold the kettlebell tight to your chest, elbows tucked, and descend with control.',
    },
    muscles: {
      nl: ['Quadriceps', 'Bilspieren', 'Core'],
      en: ['Quads', 'Glutes', 'Core'],
    },
  },
];
