(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.ClueClinic = root.ClueClinic || {};
    Object.assign(root.ClueClinic, factory());
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var BODY_SYSTEMS = [
    'Respiratory',
    'Digestive',
    'Skin & Eyes',
    'Ears, Nose & Mouth',
    'Brain & Nerves',
    'Immune & Blood',
    'Bones & Muscles'
  ];

  var CAUSE_TYPES = [
    'Viral',
    'Bacterial',
    'Allergy / Immune',
    'Nutrition / Lifestyle',
    'Physical / Environmental',
    'Internal / Body Process'
  ];

  var SYMPTOM_TAGS = [
    'Runny Nose',
    'Sneezing',
    'Stuffy Nose',
    'Scratchy Throat',
    'Sore Throat',
    'Cough',
    'Wheezing',
    'Shortness of Breath',
    'Fever',
    'Headache',
    'Tiredness',
    'Tummy Pain',
    'Nausea',
    'Vomiting',
    'Diarrhea',
    'Itchy Skin',
    'Skin Rash',
    'Red Eyes',
    'Itchy Eyes',
    'Ear Pain',
    'Dizziness',
    'Muscle Ache',
    'Joint Pain',
    'Swelling',
    'Stiffness',
    'Tooth Pain',
    'Loss of Appetite',
    'Thirst',
    'Heartburn',
    'Nosebleed',
    'Chest Tightness',
    'Chills',
    'Light Sensitivity'
  ];

  var CONDITIONS = [
    // ========================
    // RESPIRATORY (6)
    // ========================
    {
      id: 'common-cold',
      name: 'Common Cold',
      aliases: ['cold', 'head cold', 'sniffles', 'rhinovirus'],
      bodySystem: 'Respiratory',
      causeType: 'Viral',
      contagious: true,
      symptomTags: ['Runny Nose', 'Sneezing', 'Stuffy Nose', 'Scratchy Throat', 'Cough'],
      patientContext: 'A 10-year-old comes home from school sniffling after several classmates caught a mild bug.',
      clues: [
        'Starts with a tickly or scratchy throat and a clear runny nose.',
        'Sneezing and a stuffy nose show up over the next day or two, sometimes with a mild cough.',
        'Symptoms build gradually over 1 to 3 days and usually fade within about a week.',
        'A doctor looking inside sees a mildly red nose and throat, but clear lungs and no high fever.',
        'Antibiotics will not clear this illness because a mild respiratory virus—not bacteria—causes it.'
      ],
      explanation: 'A common cold happens when one of over 200 mild viruses irritates the lining of your nose and throat. Your body makes extra mucus to trap and wash the virus away.',
      takeawayFact: 'Washing your hands with soap and water is one of the best ways to stop cold viruses from spreading from doorknobs and desks to your nose.',
      careNote: 'Rest, warm drinks, and tissues help most colds pass on their own; tell an adult or doctor if breathing feels hard or a fever lasts more than a few days.'
    },
    {
      id: 'flu',
      name: 'Flu (Influenza)',
      aliases: ['flu', 'influenza', 'seasonal flu'],
      bodySystem: 'Respiratory',
      causeType: 'Viral',
      contagious: true,
      symptomTags: ['Fever', 'Muscle Ache', 'Chills', 'Cough', 'Tiredness'],
      patientContext: 'A middle-schooler wakes up on a winter morning feeling suddenly wiped out after sitting near a sick teammate.',
      clues: [
        'Hits all at once with a high fever, chills, and heavy tiredness.',
        'Arms, legs, and back ache deeply, often along with a dry cough and headache.',
        'Unlike mild sniffles that creep up slowly, this illness knocks down your energy within hours.',
        'A doctor can check for it using a quick nose swab during winter outbreak season.',
        'Caused by a contagious seasonal respiratory virus that a yearly vaccine helps protect against.'
      ],
      explanation: 'Influenza (the flu) is a respiratory virus that infects the nose, throat, and lungs. Because your immune system fights back hard, you get a fever and body aches all over.',
      takeawayFact: 'Getting a yearly shot before winter helps train your immune system to recognize the virus faster so you stay healthier.',
      careNote: 'Rest at home, sip plenty of water or broth, and ask an adult or doctor about fever relief—especially if breathing becomes fast or difficult.'
    },
    {
      id: 'strep-throat',
      name: 'Strep Throat',
      aliases: ['strep', 'streptococcal pharyngitis', 'throat infection'],
      bodySystem: 'Respiratory',
      causeType: 'Bacterial',
      contagious: true,
      symptomTags: ['Sore Throat', 'Fever', 'Swelling', 'Loss of Appetite'],
      patientContext: 'A 9-year-old refuses breakfast because swallowing hurts, even though they have no cough or runny nose.',
      clues: [
        'Starts suddenly with a very painful throat that makes swallowing food or water hurt.',
        'Comes with a fever and tender, swollen bumps under the jaw, but usually NO cough or runny nose.',
        'Looking inside the mouth shows bright red tonsils (the small tissue pads at the back of the throat), sometimes with white spots.',
        'A doctor diagnoses this with a quick cotton-swab test across the back of the throat.',
        'Because specific bacteria cause this contagious infection, doctors treat it with antibiotic medicine.'
      ],
      explanation: 'Strep throat is an infection of the throat and tonsils caused by Streptococcus bacteria. Unlike a viral cold, it rarely brings sneezing or a cough.',
      takeawayFact: 'Finishing the full course of antibiotics prescribed by a doctor clears the bacteria completely and helps you stop being contagious after about 24 hours.',
      careNote: 'Cool drinks, soft foods, and a doctor visit for a throat swab are important so bacterial throat infections are treated properly.'
    },
    {
      id: 'asthma',
      name: 'Asthma',
      aliases: ['reactive airways', 'wheezing airways', 'bronchial asthma'],
      bodySystem: 'Respiratory',
      causeType: 'Allergy / Immune',
      contagious: false,
      symptomTags: ['Wheezing', 'Shortness of Breath', 'Chest Tightness', 'Cough'],
      patientContext: 'A young runner starts coughing and breathing hard halfway through soccer practice on a chilly afternoon.',
      clues: [
        'Causes a tight feeling in the chest and shortness of breath, often during exercise or at night.',
        'Breathing out can make a soft whistling sound called wheezing, along with a nagging cough.',
        'Flare-ups are often triggered by dust, pollen, pet dander, chilly air, or a recent cold.',
        'During an episode, the tiny breathing tubes inside the lungs swell and squeeze narrower.',
        'This is a long-term airway sensitivity—not a contagious germ—and a quick-relief inhaler helps relax the airways.'
      ],
      explanation: 'Asthma makes the airways (the breathing tubes carrying air into your lungs) extra sensitive. When triggered, the muscles around those tubes tighten and make extra mucus, narrowing the path for air.',
      takeawayFact: 'Many Olympic athletes and professional runners have this condition and manage it smoothly by knowing their triggers and keeping an inhaler nearby.',
      careNote: 'Follow an asthma action plan with a parent or doctor, and get help right away if breathing stays tight or speaking full sentences is hard.'
    },
    {
      id: 'whooping-cough',
      name: 'Whooping Cough',
      aliases: ['pertussis', '100-day cough', 'whoop cough'],
      bodySystem: 'Respiratory',
      causeType: 'Bacterial',
      contagious: true,
      symptomTags: ['Cough', 'Runny Nose', 'Sneezing', 'Tiredness'],
      patientContext: 'A student starts with mild cold-like sniffles, then two weeks later develops intense coughing fits that leave them out of breath.',
      clues: [
        'Begins looking just like a mild runny nose and occasional sneeze for the first week.',
        'Later turns into rapid bursts of back-to-back coughs with barely a pause to catch a breath.',
        'At the end of a coughing fit, taking a deep breath in can make a loud, high-pitched gasping sound.',
        'The lingering cough can last for weeks, leaving the person tired after each spell.',
        'Caused by contagious airway bacteria that routine childhood vaccines help prevent and antibiotics treat early on.'
      ],
      explanation: 'Whooping cough (pertussis) is caused by bacteria that attach to the tiny hair-like sweepers lining your airways. Those irritated airways trigger long bursts of coughing followed by a sharp gasp for air.',
      takeawayFact: 'Babies are especially protected when everyone around them is up to date on their routine childhood vaccines.',
      careNote: 'See a doctor if coughing comes in intense fits or makes breathing hard; staying home while contagious protects younger kids.'
    },
    {
      id: 'croup',
      name: 'Croup',
      aliases: ['barking cough', 'laryngotracheobronchitis', 'seal cough'],
      bodySystem: 'Respiratory',
      causeType: 'Viral',
      contagious: true,
      symptomTags: ['Cough', 'Shortness of Breath', 'Fever', 'Runny Nose'],
      patientContext: 'A 4-year-old had a mild runny nose during the day, then wakes up at midnight with a strange noisy cough.',
      clues: [
        'Often starts like a mild sniffle with a low fever before suddenly getting louder at night.',
        'Produces a very distinct, harsh cough that sounds remarkably like a barking seal.',
        'Breathing in can sound squeaky and raspy, and the child’s voice sounds hoarse.',
        'The noisy breathing happens because tissue right around the voice box (larynx) swells up.',
        'Caused by a common contagious virus; cool night air or sitting in a steamy bathroom often helps calm the swelling.'
      ],
      explanation: 'Croup happens when a common virus causes swelling in the upper airway right around the vocal cords (voice box). Because young children have small airways, that swelling turns a normal cough into a seal-like bark.',
      takeawayFact: 'Calm comfort matters: crying makes swelling tighten even more, so soothing a child while breathing cool or moist air helps quickly.',
      careNote: 'Let an adult or doctor evaluate noisy breathing right away if the child struggles to catch their breath even while resting calmly.'
    },

    // ========================
    // DIGESTIVE (6)
    // ========================
    {
      id: 'stomach-flu',
      name: 'Stomach Flu (Gastroenteritis)',
      aliases: ['stomach flu', 'stomach bug', 'gastroenteritis', 'viral gastroenteritis'],
      bodySystem: 'Digestive',
      causeType: 'Viral',
      contagious: true,
      symptomTags: ['Vomiting', 'Diarrhea', 'Tummy Pain', 'Nausea', 'Fever'],
      patientContext: 'Two days after sharing snacks at camp, a kid wakes up with an upset tummy and cannot keep breakfast down.',
      clues: [
        'Starts suddenly with wave after wave of queasiness and cramping in the belly.',
        'Brings frequent vomiting and watery diarrhea, sometimes with a mild fever.',
        'People often nickname it after a winter respiratory bug, even though it affects the gut instead of the lungs.',
        'Usually lasts 1 to 3 days, with the biggest risk being losing too much water (dehydration).',
        'Caused by an easily spread digestive virus—soap and water handwashing stops it better than hand sanitizer.'
      ],
      explanation: 'Viral gastroenteritis (often called a stomach bug) happens when a virus inflames the lining of your stomach and intestines. Your body pushes food and water out quickly to clear the germ.',
      takeawayFact: 'Regular soap and water physically rinse away tough stomach viruses like norovirus much better than alcohol hand gel alone.',
      careNote: 'Take tiny, frequent sips of water or an electrolyte drink after vomiting stops, and ask a doctor for help if a person cannot keep liquids down or feels very dizzy.'
    },
    {
      id: 'food-poisoning',
      name: 'Food Poisoning',
      aliases: ['foodborne illness', 'spoiled food', 'bad food'],
      bodySystem: 'Digestive',
      causeType: 'Bacterial',
      contagious: false,
      symptomTags: ['Nausea', 'Vomiting', 'Diarrhea', 'Tummy Pain', 'Fever'],
      patientContext: 'Several people who ate potato salad that sat out in the warm sun at a picnic feel sick to their stomachs hours later.',
      clues: [
        'Hits quickly—sometimes just a few hours after eating a particular meal.',
        'Causes sharp belly cramps, queasiness, vomiting, and diarrhea.',
        'Only the people who ate the same spoiled or undercooked dish get sick, not others nearby.',
        'Symptoms usually peak within a day and fade as the digestive tract clears everything out.',
        'Triggered by bacteria (or toxins they made) growing in food that was not kept cold or cooked thoroughly—not spread by coughing.'
      ],
      explanation: 'When food sits out too warm or is undercooked, bacteria can multiply quickly inside it. Eating that food irritates the stomach and intestines until your body flushes the germs out.',
      takeawayFact: 'Keeping cold foods chilled and washing cutting boards after raw meat are simple kitchen habits that keep bacteria from multiplying.',
      careNote: 'Sip clear fluids slowly to stay hydrated; tell an adult or doctor if symptoms include a high fever or last longer than two days.'
    },
    {
      id: 'appendicitis',
      name: 'Appendicitis',
      aliases: ['appendix inflammation', 'burst appendix', 'swollen appendix'],
      bodySystem: 'Digestive',
      causeType: 'Internal / Body Process',
      contagious: false,
      symptomTags: ['Tummy Pain', 'Nausea', 'Vomiting', 'Loss of Appetite', 'Fever'],
      patientContext: 'A 12-year-old has a dull tummy ache near the belly button in the morning that slowly becomes sharper on the lower right side by dinner.',
      clues: [
        'Often starts as a dull ache right around the belly button.',
        'Over several hours, the pain moves down to the lower right side of the belly and feels worse when walking or jumping.',
        'Usually comes with zero appetite, mild fever, and an upset stomach.',
        'A doctor presses gently on the lower right belly and may use a painless ultrasound scan to look inside.',
        'Happens when a tiny finger-shaped pouch attached to the large intestine gets blocked and swollen—not from catching a germ.'
      ],
      explanation: 'Appendicitis occurs when the appendix—a small, finger-shaped pouch tucked off the lower right side of the large intestine—gets blocked and inflamed. Doctors treat it calmly and safely by removing the swollen pouch in a routine procedure.',
      takeawayFact: 'Doctors can use sound-wave pictures (ultrasound) to see inside the belly without X-rays and spot this swelling early.',
      careNote: 'Belly pain that moves to the lower right side and gets steadily worse over hours should always be checked by a doctor right away.'
    },
    {
      id: 'lactose-intolerance',
      name: 'Lactose Intolerance',
      aliases: ['milk sensitivity', 'dairy intolerance', 'lactase deficiency'],
      bodySystem: 'Digestive',
      causeType: 'Internal / Body Process',
      contagious: false,
      symptomTags: ['Tummy Pain', 'Nausea', 'Diarrhea'],
      patientContext: 'Every time a teenager enjoys a big ice cream sundae or cheesy pizza, their belly rumbles and cramps about an hour later.',
      clues: [
        'Causes belly cramps, bloating, gas, and sometimes loose stools shortly after certain meals.',
        'Shows up reliably 30 minutes to 2 hours after eating dairy foods like milk, ice cream, or soft cheese.',
        'Non-dairy foods never trigger it, and there is no fever or skin rash.',
        'It is NOT a food allergy—the immune system is not attacking anything.',
        'Happens because the small intestine makes too little of the natural digestive helper (enzyme) needed to break down milk sugar.'
      ],
      explanation: 'Dairy milk contains a natural sugar called lactose. Normally, a digestive helper (enzyme) called lactase breaks that sugar into smaller pieces. When your body makes less lactase, gut bacteria ferment the leftover sugar, causing gas and cramps.',
      takeawayFact: 'Many people can still enjoy dairy comfortably by choosing milk-sugar-free products, yogurt, or taking a lactase enzyme tablet before eating.',
      careNote: 'Talk with a parent or doctor before cutting out dairy completely so you still get plenty of calcium and vitamin D for growing bones.'
    },
    {
      id: 'celiac-disease',
      name: 'Celiac Disease',
      aliases: ['gluten intolerance', 'gluten sensitivity', 'celiac'],
      bodySystem: 'Digestive',
      causeType: 'Allergy / Immune',
      contagious: false,
      symptomTags: ['Tummy Pain', 'Diarrhea', 'Tiredness', 'Loss of Appetite'],
      patientContext: 'An 11-year-old has had lingering tummy aches, loose stools, and low energy for months, especially after eating sandwiches or pasta.',
      clues: [
        'Causes ongoing tummy pain, bloating, and loose stools over weeks or months rather than a single day.',
        'Also leads to tiredness and poor energy because the gut struggles to absorb nutrients from food.',
        'Doctors check for it with a blood test and sometimes a tiny look at the small intestine.',
        'Symptoms calm down when foods made with wheat, barley, and rye—like regular bread and pasta—are avoided.',
        'Triggered when the body’s immune system reacts to gluten (a protein in wheat) and irritates the lining of the small intestine.'
      ],
      explanation: 'In this condition, eating gluten—a chewy protein found in wheat, barley, and rye—signals the immune system to inflame the tiny finger-like bumps inside the small intestine that absorb nutrients.',
      takeawayFact: 'Rice, corn, potatoes, fruits, vegetables, and plain meats are naturally gluten-free, and avoiding gluten lets the intestine heal completely.',
      careNote: 'Do not switch to a strict gluten-free diet before seeing a doctor, because medical tests work best while gluten is still being eaten.'
    },
    {
      id: 'acid-reflux',
      name: 'Acid Reflux (Heartburn)',
      aliases: ['heartburn', 'gerd', 'acid indigestion', 'reflux'],
      bodySystem: 'Digestive',
      causeType: 'Internal / Body Process',
      contagious: false,
      symptomTags: ['Heartburn', 'Nausea', 'Sore Throat'],
      patientContext: 'After eating two slices of spicy pepperoni pizza right before bedtime, a person lies flat and feels an uncomfortable warm burn in their chest.',
      clues: [
        'Creates a warm, burning feeling behind the breastbone that can rise toward the throat.',
        'Often leaves a sour taste in the mouth or mildly irritates the throat.',
        'Gets noticeably worse right after a large, spicy, or tomato-rich meal—or when lying down flat.',
        'Even though the discomfort sits behind the chest, the heart itself is completely healthy.',
        'Happens when the muscular ring at the top of the stomach relaxes too soon, letting stomach acid splash upward into the food pipe.'
      ],
      explanation: 'Your stomach makes strong acid to digest food, and a sturdy lining protects your stomach from it. When the trapdoor muscle between your food pipe (esophagus) and stomach opens slightly, a splash of acid irritates the food pipe, causing that burning feeling.',
      takeawayFact: 'Staying upright for a couple of hours after dinner and eating smaller portions helps gravity keep stomach acid right where it belongs.',
      careNote: 'Occasional burning after big meals is common, but tell a doctor if it happens often or makes swallowing uncomfortable.'
    },

    // ========================
    // SKIN & EYES (6)
    // ========================
    {
      id: 'chickenpox',
      name: 'Chickenpox',
      aliases: ['varicella', 'itchy blisters', 'pox'],
      bodySystem: 'Skin & Eyes',
      causeType: 'Viral',
      contagious: true,
      symptomTags: ['Skin Rash', 'Itchy Skin', 'Fever', 'Tiredness'],
      patientContext: 'An unvaccinated child develops a mild fever and then spots a few itchy red bumps on their chest and back that soon multiply.',
      clues: [
        'Starts with tiredness and a mild fever, followed quickly by small red spots on the chest, back, and face.',
        'Within hours, the red spots turn into tiny, fluid-filled blisters that look like little dewdrops.',
        'New spots keep popping up in waves over several days, so fresh blisters sit next to older dried scabs.',
        'The rash is famously itchy, and scratching can leave small marks.',
        'Caused by a very contagious skin-blister virus that most kids today never catch thanks to a routine vaccine.'
      ],
      explanation: 'Chickenpox is caused by the varicella virus, which spreads easily through the air or by touching blister fluid. It causes waves of itchy blisters across the skin before they crust over and heal.',
      takeawayFact: 'Even after the spots heal, the immune system remembers this virus for life—and the modern vaccine teaches the body that same protection safely.',
      careNote: 'Oatmeal baths and soothing lotion help stop the itch; stay home until every blister has crusted over so others stay safe.'
    },
    {
      id: 'pink-eye',
      name: 'Pink Eye (Conjunctivitis)',
      aliases: ['pink eye', 'conjunctivitis', 'sticky eye'],
      bodySystem: 'Skin & Eyes',
      causeType: 'Viral',
      contagious: true,
      symptomTags: ['Red Eyes', 'Itchy Eyes', 'Swelling'],
      patientContext: 'A third-grader wakes up with one eyelid crusted shut and the white part of the eye looking bright rosy-red.',
      clues: [
        'Makes the white part of one or both eyes look noticeably red or rosy.',
        'The eye feels gritty—like a speck of sand is stuck under the eyelid—and waters or feels itchy.',
        'Eyelids can look slightly puffy, with dried crust along the lashes after sleeping.',
        'Usually spreads easily in classrooms when kids rub their eyes and touch shared pencils or towels.',
        'Most contagious school cases are caused by a common cold-like virus irritating the thin clear covering of the eyeball.'
      ],
      explanation: 'Conjunctivitis happens when the thin, clear membrane covering the white of your eye gets inflamed, making tiny blood vessels swell so the eye looks pink or red. Viruses are a very common contagious cause (though bacteria or allergies can also irritate eyes).',
      takeawayFact: 'Using a fresh washcloth for each eye and washing hands right after touching your face keeps the other eye—and your friends—from catching it.',
      careNote: 'Do not share pillowcases or eye drops, and check with a doctor if vision gets blurry, light hurts your eyes, or thick yellow pus keeps returning.'
    },
    {
      id: 'eczema',
      name: 'Eczema',
      aliases: ['atopic dermatitis', 'dry itchy skin', 'eczema rash'],
      bodySystem: 'Skin & Eyes',
      causeType: 'Allergy / Immune',
      contagious: false,
      symptomTags: ['Itchy Skin', 'Skin Rash'],
      patientContext: 'Every winter, a 10-year-old gets rough, dry, itchy patches tucked inside the bends of their elbows and behind their knees.',
      clues: [
        'Shows up as dry, rough, scaly patches of skin that itch intensely, especially at night.',
        'In kids and teens, the patches love hiding in skin creases like the insides of elbows and backs of knees.',
        'Flares up in dry winter air or after using scented bubble baths and harsh soaps.',
        'Cannot be passed to friends or family—you cannot catch it by holding hands.',
        'Happens when a sensitive skin barrier loses moisture easily and the immune system overreacts with inflammation.'
      ],
      explanation: 'Eczema makes the outer shield of your skin drier and leakier than usual. When moisture escapes and irritants sneak in, the immune system sparks redness and itching.',
      takeawayFact: 'Slathering on a thick, fragrance-free cream or ointment right after a warm (not hot) bath locks water into the skin like a cozy raincoat.',
      careNote: 'Keep fingernails trimmed short to protect itchy skin, and ask a doctor if patches look crusty or oozing.'
    },
    {
      id: 'hives',
      name: 'Hives',
      aliases: ['urticaria', 'welts', 'allergic welts'],
      bodySystem: 'Skin & Eyes',
      causeType: 'Allergy / Immune',
      contagious: false,
      symptomTags: ['Itchy Skin', 'Skin Rash', 'Swelling'],
      patientContext: 'Twenty minutes after trying a new snack with peanuts or getting a bug bite, a kid notices raised itchy bumps spreading across their arms.',
      clues: [
        'Appears suddenly as raised, smooth, swollen skin bumps that look a lot like oversized mosquito bites.',
        'The itchy bumps come in different shapes and can fade from one spot while popping up somewhere else hours later.',
        'Pressing the center of a raised bump briefly turns it pale before it springs back.',
        'Often follows a trigger such as a new food, medicine, insect sting, or sudden cold temperature.',
        'Caused by the immune system releasing histamine (an alarm chemical) into the skin—completely non-contagious.'
      ],
      explanation: 'Hives (urticaria) form when immune cells in the skin release a natural chemical called histamine. Histamine makes tiny blood vessels leak a bit of fluid under the surface, creating soft, raised, itchy welts.',
      takeawayFact: 'Because histamine is the culprit, doctors often calm mild skin welts using medicines called antihistamines.',
      careNote: 'Get urgent medical help right away if raised skin welts appear together with swollen lips, trouble swallowing, or wheezing.'
    },
    {
      id: 'poison-ivy-rash',
      name: 'Poison Ivy Rash',
      aliases: ['poison ivy', 'plant rash', 'contact dermatitis', 'poison oak'],
      bodySystem: 'Skin & Eyes',
      causeType: 'Allergy / Immune',
      contagious: false,
      symptomTags: ['Skin Rash', 'Itchy Skin', 'Swelling'],
      patientContext: 'Two days after hiking through brushy woods in shorts, a camper wakes up with super itchy red lines along both ankles.',
      clues: [
        'Appears 1 to 3 days after spending time outdoors near wooded trails, fences, or tall weeds.',
        'Forms very itchy red streaks, patches, or lines of small blisters right where bare skin brushed past leaves.',
        'Despite old myths, the fluid inside the blisters does NOT spread the rash to other people.',
        'Washing skin, shoes, and clothes with soap right after a hike removes the invisible sticky trigger.',
        'Caused by an allergic immune reaction to a sticky plant oil (called urushiol) found on certain three-leaved plants.'
      ],
      explanation: 'Certain outdoor plants carry an invisible, sticky oil called urushiol on their leaves and stems. Your immune system treats that plant oil like an invader, triggering an itchy, blistered allergic rash wherever the oil touched.',
      takeawayFact: 'The sticky plant oil can hitch a ride on a dog’s fur or shoelaces for days, so rinsing off gear after a hike protects everyone.',
      careNote: 'Cool compresses and calamine lotion ease the itch; see a doctor if the rash covers large areas or sits near the eyes.'
    },
    {
      id: 'sunburn',
      name: 'Sunburn',
      aliases: ['uv burn', 'sun burn', 'sun damage'],
      bodySystem: 'Skin & Eyes',
      causeType: 'Physical / Environmental',
      contagious: false,
      symptomTags: ['Skin Rash', 'Swelling', 'Chills'],
      patientContext: 'After spending four hours swimming at an outdoor waterpark without reapplying lotion, a kid’s shoulders feel hot and stinging by bedtime.',
      clues: [
        'Makes exposed areas like shoulders, nose, and cheeks look pink or bright red and feel warm to the touch.',
        'Skin hurts or stings when clothing rubs against it, and mild swelling or chills can appear after a big exposure.',
        'Noticeably spares skin that stayed covered under a swimsuit or hat.',
        'Redness peaks about 12 to 24 hours after coming back inside from outdoors.',
        'Caused by invisible ultraviolet (UV) light rays from the sun irritating the outer layer of skin cells.'
      ],
      explanation: 'Sunlight carries invisible ultraviolet (UV) energy. Too much UV energy damages outer skin cells, so your body sends extra blood to the area to repair it—making the skin look red, warm, and tender.',
      takeawayFact: 'UV rays bounce off water, sand, and snow—and pass right through light clouds—so broad-spectrum sunscreen helps even on overcast days.',
      careNote: 'Cool damp cloths, aloe gel, and drinking extra water soothe mild burns; tell an adult or doctor if large blisters or a fever appear.'
    },

    // ========================
    // EARS, NOSE & MOUTH (5)
    // ========================
    {
      id: 'ear-infection',
      name: 'Ear Infection',
      aliases: ['middle ear infection', 'otitis media', 'earache'],
      bodySystem: 'Ears, Nose & Mouth',
      causeType: 'Bacterial',
      contagious: false,
      symptomTags: ['Ear Pain', 'Fever', 'Stuffy Nose', 'Tiredness'],
      patientContext: 'Four days after having a stuffy nose, a 7-year-old wakes up crying and holding the side of their head because one ear hurts.',
      clues: [
        'Starts with deep aching or throbbing inside the ear, often a few days after a stuffy nose.',
        'Hurts even more when lying flat in bed, and sounds on that side may seem muffled.',
        'Often brings a fever and makes kids feel cranky or extra tired.',
        'A doctor peeks inside with a tiny lighted magnifying tool and sees a red, bulging eardrum with fluid trapped behind it.',
        'Happens when bacteria grow inside warm fluid trapped behind the eardrum—the ear condition itself is not contagious.'
      ],
      explanation: 'A narrow drainage tube connects the back of your nose to the space behind your eardrum. When a stuffy nose blocks that tube, fluid gets trapped and bacteria can multiply there, pressing gently against the eardrum and causing pain.',
      takeawayFact: 'Doctors use a special light called an otoscope to check whether your eardrum looks clear and pearly gray or red and swollen.',
      careNote: 'Have a doctor look inside a painful ear to decide whether pain relief and watchful waiting or antibiotics are best.'
    },
    {
      id: 'swimmers-ear',
      name: "Swimmer's Ear",
      aliases: ['outer ear infection', 'otitis externa', 'water in ear'],
      bodySystem: 'Ears, Nose & Mouth',
      causeType: 'Bacterial',
      contagious: false,
      symptomTags: ['Ear Pain', 'Swelling', 'Itchy Skin'],
      patientContext: 'After five straight days at summer swim camp, a kid’s ear feels itchy at first and then hurts whenever they tug their earlobe.',
      clues: [
        'Starts with an annoying itch inside the ear canal that turns into sharp soreness.',
        'Unlike deeper earaches, gently pulling on the outer earlobe or pressing the little flap in front of the ear hurts right away.',
        'The outer ear canal looks puffy and red, sometimes with clear or cloudy drainage.',
        'Almost always follows lots of time in a pool, lake, or humid water where moisture lingers in the ear canal.',
        'Caused by bacteria growing on damp skin in the outer ear canal—treated with prescription ear drops rather than pills.'
      ],
      explanation: 'When pool or lake water stays trapped in the outer ear canal, it softens the protective earwax and skin. Everyday bacteria can then grow on that damp skin and make the canal swell and hurt.',
      takeawayFact: 'Tilting your head side to side and gently towel-drying your outer ears after swimming helps water drain out before germs settle in.',
      careNote: 'Never poke cotton swabs into the ear canal (they push wax deeper and scratch skin); see a doctor for soothing medicated ear drops.'
    },
    {
      id: 'sinus-infection',
      name: 'Sinus Infection',
      aliases: ['sinusitis', 'sinus pressure', 'stuffy sinuses'],
      bodySystem: 'Ears, Nose & Mouth',
      causeType: 'Bacterial',
      contagious: false,
      symptomTags: ['Stuffy Nose', 'Headache', 'Fever', 'Runny Nose', 'Tooth Pain'],
      patientContext: 'Ten days after a simple cold seemed to be ending, a student suddenly gets thick mucus, cheek pressure, and a headache when bending over.',
      clues: [
        'Causes a heavily blocked nose and thick yellow or green mucus that sticks around past 10 days—or worsens after seeming better.',
        'Brings dull pressure or aching across the cheeks, forehead, and even the upper back teeth.',
        'The face feels noticeably heavier when bending forward to tie your shoes.',
        'A fever can return along with a stuffy, nasal-sounding voice.',
        'Happens when bacteria multiply inside swollen sinuses (the hollow air pockets in the bones around your nose and eyes).'
      ],
      explanation: 'Your skull has small, hollow air pockets called sinuses behind your cheeks and forehead. When swelling from a cold or allergies blocks their tiny openings, mucus piles up and bacteria can grow inside, creating pressure.',
      takeawayFact: 'Those hollow air pockets actually help lighten the weight of your skull and give your voice its natural ring!',
      careNote: 'Warm showers, saline nose sprays, and plenty of water help mucus drain; see a doctor if facial pain or fever lasts or gets worse.'
    },
    {
      id: 'cavities',
      name: 'Cavities (Tooth Decay)',
      aliases: ['cavity', 'tooth decay', 'caries', 'hole in tooth'],
      bodySystem: 'Ears, Nose & Mouth',
      causeType: 'Bacterial',
      contagious: false,
      symptomTags: ['Tooth Pain', 'Swelling'],
      patientContext: 'A 10-year-old feels a sharp zing in one back molar every time they bite into cold ice cream or chew a sweet snack.',
      clues: [
        'Starts quietly without pain, then causes a sudden zing when eating cold, hot, or sugary treats.',
        'Can turn into a steady ache in one specific tooth when chewing.',
        'A dentist may spot a chalky white, brown, or dark pit on the hard surface of the tooth—or see it on a dental X-ray.',
        'Most likely to form in the deep grooves of back chewing teeth where sticky food hides.',
        'Caused by normal mouth bacteria feeding on leftover sugars and making tiny amounts of acid that slowly dissolve hard tooth enamel.'
      ],
      explanation: 'Naturally living mouth bacteria love sticky sugars from snacks and drinks. When those bacteria digest sugar, they release mild acid that slowly wears tiny holes through enamel—the hard outer armor protecting each tooth.',
      takeawayFact: 'Tooth enamel is the hardest substance in the entire human body, and fluoride toothpaste helps rebuild and strengthen it every day.',
      careNote: 'Brush twice a day, floss between teeth, and visit a dentist regularly—fixing a tiny spot early with a simple filling stops pain fast.'
    },
    {
      id: 'nosebleed',
      name: 'Nosebleed (Dry Air)',
      aliases: ['nosebleed', 'bloody nose', 'epistaxis'],
      bodySystem: 'Ears, Nose & Mouth',
      causeType: 'Physical / Environmental',
      contagious: false,
      symptomTags: ['Nosebleed', 'Stuffy Nose'],
      patientContext: 'On a chilly winter morning in a heated bedroom, a kid rubs a dry, itchy nostril and notices bright red drops dripping into a tissue.',
      clues: [
        'Starts suddenly with bright red drops trickling from one nostril, usually without any fever or pain.',
        'Happens most often during dry winter weather with indoor heaters or after blowing or rubbing the nose.',
        'Tends to stop within 10 to 15 minutes of pinching the soft lower bridge of the nose and leaning slightly forward.',
        'Happens because the thin lining inside the front of the nose holds many tiny, delicate blood vessels close to the surface.',
        'Triggered by dry air cracking that delicate nasal lining—completely non-contagious and very common in kids.'
      ],
      explanation: 'Right inside the front of your nose sits a rich web of tiny blood vessels that warm up the air you breathe. When dry winter air or allergies dry out that thin skin, a tiny vessel can crack and trickle.',
      takeawayFact: 'Leaning slightly forward (never tilting your head back!) while pinching the soft part of your nose keeps you comfortable and helps blood clot cleanly.',
      careNote: 'If pinching gently for 15 straight minutes does not stop the trickle, or if it follows a hard bump to the face, let an adult or doctor check it.'
    },

    // ========================
    // BRAIN & NERVES (5)
    // ========================
    {
      id: 'migraine',
      name: 'Migraine',
      aliases: ['throbbing headache', 'sick headache', 'aura headache'],
      bodySystem: 'Brain & Nerves',
      causeType: 'Internal / Body Process',
      contagious: false,
      symptomTags: ['Headache', 'Light Sensitivity', 'Nausea', 'Dizziness'],
      patientContext: 'A 13-year-old suddenly feels a pounding pain above one eye and asks to turn off the bright classroom lights.',
      clues: [
        'Causes a throbbing or pulsing pain, often felt stronger on one side of the head or behind one eye.',
        'Bright lights, loud hallway noise, and strong smells suddenly feel overwhelming.',
        'Often brings an upset stomach or mild dizziness, and walking around makes the pounding worse.',
        'Some people notice brief visual hints beforehand, like shimmering zigzag lines or blurry spots.',
        'Happens when sensitive pain nerves and blood-vessel signals in the brain misfire temporarily—resting in a dark, quiet room helps.'
      ],
      explanation: 'A migraine is more than a regular headache: it is a wave of extra-sensitive nerve signaling inside the brain that turns up the volume on pain, light, sound, and stomach signals for a few hours.',
      takeawayFact: 'Keeping a simple symptom diary of sleep, water, and meals helps kids and doctors spot personal triggers like skipped lunches or dehydration.',
      careNote: 'Rest in a quiet, dim room with a cool cloth on the forehead, and talk with a doctor if pounding headaches happen regularly.'
    },
    {
      id: 'tension-headache',
      name: 'Tension Headache',
      aliases: ['stress headache', 'band headache', 'tight head'],
      bodySystem: 'Brain & Nerves',
      causeType: 'Internal / Body Process',
      contagious: false,
      symptomTags: ['Headache', 'Stiffness', 'Muscle Ache', 'Tiredness'],
      patientContext: 'After hunched hours studying for a big test on a laptop, a student feels a steady dull squeeze across their forehead and stiff shoulders.',
      clues: [
        'Feels like a steady, dull squeeze across both sides of the forehead or back of the head—like wearing a headband that is too tight.',
        'Often shows up alongside stiff neck and shoulder muscles late in the afternoon.',
        'Unlike throbbing headaches, it does NOT cause nausea, vomiting, or shimmering light flashes.',
        'Usually triggered by tired eyes, skipped breaks, poor posture, or test stress.',
        'Caused by tightened muscles around the scalp, neck, and shoulders sending steady ache signals.'
      ],
      explanation: 'This common headache happens when the muscles wrapping around your neck, jaw, and scalp stay tense for too long. Tight muscles tug gently on sensitive nerve endings around the skull, creating a band-like ache.',
      takeawayFact: 'Taking short screen breaks every 30 minutes, rolling your shoulders back, and drinking a glass of water often stops one before it starts.',
      careNote: 'Gentle stretching, rest, and hydration usually clear it up; tell an adult or doctor if headaches wake you from sleep or keep returning.'
    },
    {
      id: 'motion-sickness',
      name: 'Motion Sickness',
      aliases: ['car sickness', 'sea sickness', 'travel nausea'],
      bodySystem: 'Brain & Nerves',
      causeType: 'Physical / Environmental',
      contagious: false,
      symptomTags: ['Nausea', 'Dizziness', 'Vomiting', 'Headache'],
      patientContext: 'Halfway up a curvy mountain road, a kid reading a comic book in the back seat suddenly turns pale and feels queasy.',
      clues: [
        'Starts with yawning, feeling warm or clammy, and an uneasy swirling feeling in the stomach.',
        'Often brings dizziness, a mild headache, and sometimes vomiting if the ride keeps going.',
        'Almost always strikes while riding in a car, boat, bus, or amusement ride—especially when looking down at a book or tablet.',
        'Fades fairly quickly once you step out onto solid, still ground and breathe fresh air.',
        'Happens when your eyes and the tiny balance sensors inside your inner ear send mixed movement signals to your brain.'
      ],
      explanation: 'Your brain relies on both your eyes and tiny fluid-filled balance tubes inside your inner ears to know how you are moving. When you read in a moving car, your ears feel turns while your eyes see a still page—confusing the brain into feeling queasy.',
      takeawayFact: 'Looking out the front window at the far horizon lets your eyes and inner ears agree on the movement, calming the brain fast!',
      careNote: 'Take fresh-air breaks on long drives and keep eyes on the distant road ahead rather than screens.'
    },
    {
      id: 'concussion',
      name: 'Concussion',
      aliases: ['mild head injury', 'head bump', 'brain shake'],
      bodySystem: 'Brain & Nerves',
      causeType: 'Physical / Environmental',
      contagious: false,
      symptomTags: ['Headache', 'Dizziness', 'Nausea', 'Light Sensitivity', 'Tiredness'],
      patientContext: 'After colliding with another player while heading a soccer ball, a teen walks off the field feeling foggy and dizzy.',
      clues: [
        'Follows a bump, jolt, or fall involving the head or body—even without passing out.',
        'Causes a headache, dizziness, feeling foggy or slowed down, and trouble focusing on schoolwork.',
        'Bright lights or noisy rooms can feel annoying, along with mild queasiness and extra tiredness.',
        'A doctor or athletic trainer checks balance, memory, and eye tracking carefully before clearing a return to sports.',
        'Happens when a sudden jolt gently shakes the soft brain inside the skull, temporarily stretching brain signals.'
      ],
      explanation: 'Your brain floats in protective fluid inside your skull. A sudden bump or jolt can bounce the brain gently, temporarily scrambling how brain cells send messages so you feel foggy, dizzy, or tired while it heals.',
      takeawayFact: 'Rest—both from sports and heavy screen time—for the first couple of days gives brain cells the energy they need to bounce back cleanly.',
      careNote: 'Always tell a coach, parent, or doctor right away after a head bump during sports—never play through dizziness or a headache.'
    },
    {
      id: 'jet-lag',
      name: 'Jet Lag',
      aliases: ['time zone fatigue', 'travel tiredness', 'body clock mismatch'],
      bodySystem: 'Brain & Nerves',
      causeType: 'Physical / Environmental',
      contagious: false,
      symptomTags: ['Tiredness', 'Headache', 'Loss of Appetite', 'Dizziness'],
      patientContext: 'After an overnight airplane flight across the ocean, a traveler feels wide awake at 3:00 AM and exhausted right after lunch.',
      clues: [
        'Causes heavy daytime sleepiness combined with lying wide awake in the middle of the night.',
        'Meals feel off-schedule with low appetite, mild fogginess, or a dull headache for a few days.',
        'Only happens right after fast long-distance travel across several time zones.',
        'Usually feels a little more noticeable when flying east than flying west.',
        'Occurs because your brain’s internal 24-hour sleep clock (circadian rhythm) is still set to your home time zone.'
      ],
      explanation: 'Deep inside your brain is a tiny master clock called the circadian rhythm that uses daylight to decide when to release sleep hormones and wake you up. Flying across several time zones moves you faster than that internal clock can reset.',
      takeawayFact: 'Getting bright morning sunlight at your destination helps reset your brain’s internal clock about one time zone per day.',
      careNote: 'Drink plenty of water during flights and match your meals and bedtime to the new local clock as soon as you arrive.'
    },

    // ========================
    // IMMUNE & BLOOD (4)
    // ========================
    {
      id: 'hay-fever',
      name: 'Hay Fever (Seasonal Allergies)',
      aliases: ['hay fever', 'seasonal allergies', 'pollen allergy', 'allergic rhinitis'],
      bodySystem: 'Immune & Blood',
      causeType: 'Allergy / Immune',
      contagious: false,
      symptomTags: ['Sneezing', 'Runny Nose', 'Itchy Eyes', 'Stuffy Nose'],
      patientContext: 'Every April when oak trees bloom yellow dust across the neighborhood, a student cannot stop sneezing on the walk to school.',
      clues: [
        'Causes bursts of sneezing, a clear watery runny nose, and an itchy roof of the mouth or throat.',
        'Eyes often turn itchy and watery, making you want to rub them outdoors.',
        'Shows up at the exact same time each spring or fall and never causes a fever or body aches.',
        'Unlike a cold that leaves in a week, symptoms keep returning as long as outdoor triggers are floating in the air.',
        'Happens when the immune system mistakes harmless tree, grass, or weed pollen for a germ and releases histamine.'
      ],
      explanation: 'Even though pollen grains from blooming plants are harmless, an overly protective immune system can treat them like invaders and release histamine—causing sneezing, watery eyes, and a runny nose to flush the pollen out.',
      takeawayFact: 'Rinsing your face and changing clothes after playing outside on high-pollen days keeps pollen off your pillow at bedtime.',
      careNote: 'Keeping bedroom windows closed during peak bloom and asking a doctor about gentle allergy medicines can make spring and fall much more comfortable.'
    },
    {
      id: 'iron-deficiency-anemia',
      name: 'Iron-Deficiency Anemia',
      aliases: ['anemia', 'low iron', 'tired blood'],
      bodySystem: 'Immune & Blood',
      causeType: 'Nutrition / Lifestyle',
      contagious: false,
      symptomTags: ['Tiredness', 'Dizziness', 'Shortness of Breath', 'Headache'],
      patientContext: 'A growing teen feels unusually worn out walking up one flight of stairs at school and notices their inner eyelids look quite pale.',
      clues: [
        'Builds up slowly over weeks, causing unusual tiredness and low stamina during normal play or gym class.',
        'Walking up stairs can bring mild shortness of breath, dizziness, or headaches.',
        'Skin, lips, and the inside of the lower eyelids can look paler than usual.',
        'A simple blood test checks red blood cells and measures a key oxygen-carrying mineral.',
        'Happens when the body does not have enough of that mineral (iron) to build healthy oxygen-carrying red blood cells.'
      ],
      explanation: 'Red blood cells act like tiny delivery trucks carrying oxygen from your lungs to every muscle and your brain. Your body needs the mineral iron to build hemoglobin—the oxygen-grabbing protein inside those cells. Without enough iron, muscles run low on oxygen and tire quickly.',
      takeawayFact: 'Eating vitamin C foods (like oranges or bell peppers) alongside beans, spinach, or lean meat helps your gut absorb way more iron!',
      careNote: 'Never take iron pills without a doctor’s check first; a simple blood test confirms whether dietary changes or supplements are needed.'
    },
    {
      id: 'type-1-diabetes',
      name: 'Type 1 Diabetes',
      aliases: ['diabetes', 'high blood sugar', 'juvenile diabetes'],
      bodySystem: 'Immune & Blood',
      causeType: 'Allergy / Immune',
      contagious: false,
      symptomTags: ['Thirst', 'Tiredness', 'Loss of Appetite', 'Tummy Pain'],
      patientContext: 'Over a few weeks, an 11-year-old starts carrying a giant water bottle everywhere, waking up at night to use the bathroom, and feeling worn out.',
      clues: [
        'Causes nonstop thirst so the person drinks huge amounts of water and needs the bathroom far more often—even overnight.',
        'Brings deep tiredness and sometimes tummy aches or unexplained weight loss despite eating.',
        'Doctors detect high sugar levels quickly with a simple finger-prick blood test and urine check.',
        'Unlike lifestyle blood-sugar conditions in older adults, it is NOT caused by eating too much candy.',
        'Occurs when the immune system mistakenly stops the pancreas from making insulin—the chemical key that lets sugar enter cells for energy.'
      ],
      explanation: 'Your cells use sugar from food as fuel, and a hormone called insulin (made by an organ behind your stomach called the pancreas) works like a key unlocking cell doors so sugar can get inside. When the immune system shuts down insulin production, sugar stays trapped in the bloodstream while cells feel starved for energy.',
      takeawayFact: 'Modern tiny wearable sensors and insulin pumps help kids with this condition play sports, attend sleepovers, and live full, active lives.',
      careNote: 'Sudden extreme thirst, frequent nighttime bathroom trips, and heavy tiredness should be checked promptly by a doctor.'
    },
    {
      id: 'mono',
      name: 'Mono (Mononucleosis)',
      aliases: ['mono', 'mononucleosis', 'glandular fever', 'kissing disease'],
      bodySystem: 'Immune & Blood',
      causeType: 'Viral',
      contagious: true,
      symptomTags: ['Tiredness', 'Sore Throat', 'Fever', 'Swelling', 'Loss of Appetite'],
      patientContext: 'A high-schooler who shared water bottles at band camp develops a lingering fever, puffy neck glands, and overwhelming fatigue for weeks.',
      clues: [
        'Starts with a fever, very sore throat, and low appetite that feels like a stubborn throat bug.',
        'Lymph nodes (the small bean-shaped germ filters along the sides and back of the neck) swell noticeably, along with large tonsils.',
        'Most famously causes heavy, deep exhaustion that can last several weeks rather than a few days.',
        'Often spreads through saliva on shared water bottles, forks, or straws—not as easily through casual classroom air.',
        'Caused by a common virus (usually Epstein-Barr virus), so antibiotics do not cure it and rest is the main treatment.'
      ],
      explanation: 'Infectious mononucleosis is usually caused by the Epstein-Barr virus. Your immune system works overtime making special white blood cells to clear it, which swells lymph nodes and tonsils and leaves you needing weeks of extra sleep.',
      takeawayFact: 'Because this illness can temporarily swell the spleen (a soft organ tucked under your left ribs), doctors advise taking a break from contact sports until fully healed.',
      careNote: 'Never share water bottles or lip balm, rest plenty, and check with a doctor before returning to rough sports or gym class.'
    },

    // ========================
    // BONES & MUSCLES (4)
    // ========================
    {
      id: 'sprained-ankle',
      name: 'Sprained Ankle',
      aliases: ['twisted ankle', 'ankle sprain', 'rolled ankle'],
      bodySystem: 'Bones & Muscles',
      causeType: 'Physical / Environmental',
      contagious: false,
      symptomTags: ['Joint Pain', 'Swelling', 'Stiffness'],
      patientContext: 'Landing awkwardly off a rebound during basketball practice, a player rolls their foot inward and winces when trying to stand on it.',
      clues: [
        'Follows a sudden twist, roll, or awkward landing on the foot during sports or stepping off a curb.',
        'Causes immediate pain around the side of the ankle joint, followed quickly by puffiness and stiffness.',
        'Putting full body weight on that foot feels sore and unstable, and light bruising may appear a day later.',
        'An X-ray shows that all the bones are completely unbroken.',
        'Happens when the tough, stretchy cord-like bands (ligaments) holding the ankle bones together get overstretched.'
      ],
      explanation: 'Ligaments are strong, elastic straps inside your joints that connect one bone to another and keep joints steady. Rolling your foot past its normal range stretches or tiny-tears those straps, causing swelling while the body repairs them.',
      takeawayFact: 'Doctors often remember early joint care with R.I.C.E.—Rest, Ice (wrapped in a cloth), gentle Compression wrap, and Elevation on pillows.',
      careNote: 'If you cannot take four steps on the injured foot or the bone itself hurts sharply when pressed, get a doctor to check with an X-ray.'
    },
    {
      id: 'growing-pains',
      name: 'Growing Pains',
      aliases: ['leg aches at night', 'childhood leg pain', 'nighttime leg ache'],
      bodySystem: 'Bones & Muscles',
      causeType: 'Internal / Body Process',
      contagious: false,
      symptomTags: ['Muscle Ache', 'Joint Pain'],
      patientContext: 'An active 8-year-old runs around all afternoon without a single limp, then wakes up at 10:00 PM complaining that both calves ache.',
      clues: [
        'Causes a deep, dull ache in both legs—usually the calves, shins, or behind the knees.',
        'Almost always shows up in the late evening or wakes a child briefly at night.',
        'By morning, the legs feel 100% fine, and the child runs and plays normally all day.',
        'There is NO redness, NO swelling, NO fever, and NO limping.',
        'Likely linked to normal childhood muscle fatigue after active days—a completely harmless internal process.'
      ],
      explanation: 'Even though people call them "growing pains," bone growth itself doesn’t hurt! Instead, doctors think active daytime jumping, climbing, and running tire out young leg muscles, making them ache quietly once the body settles down at night.',
      takeawayFact: 'A gentle calf massage, light stretching before bed, and a warm cloth usually soothe the ache within minutes.',
      careNote: 'Tell a doctor if leg pain happens in only one spot, lasts into the morning, causes limping, or comes with swelling or fever.'
    },
    {
      id: 'muscle-cramp',
      name: 'Muscle Cramp (Charley Horse)',
      aliases: ['charley horse', 'muscle cramp', 'leg cramp', 'spasm'],
      bodySystem: 'Bones & Muscles',
      causeType: 'Physical / Environmental',
      contagious: false,
      symptomTags: ['Muscle Ache', 'Stiffness'],
      patientContext: 'After sprinting in hot afternoon weather without drinking enough water, a runner’s calf suddenly tightens into a hard knot.',
      clues: [
        'Strikes suddenly with a sharp, squeezing pain in one specific muscle—very often the back of the lower leg.',
        'The muscle feels visibly tight, stiff, and rock-hard like a knotted rope for seconds to a few minutes.',
        'Happens most often during or right after heavy exercise in warm weather, or when stretching in bed at night.',
        'Gentle stretching in the opposite direction and light massage help the knot slowly let go.',
        'Caused by tired muscle fibers firing uncontrollably—often triggered by heavy exertion or low water and salt balance.'
      ],
      explanation: 'Muscles move your bones by contracting (shortening) and relaxing in smooth turns. When a muscle gets overworked, chilly, or low on water and minerals, its nerve signals can glitch briefly and lock the muscle fibers in a tight squeeze.',
      takeawayFact: 'Drinking water steadily during hot sports and stretching gently afterward keeps muscle fibers fueled and relaxed.',
      careNote: 'Stretch slowly without bouncing and rest the sore spot; talk to a doctor if frequent cramps happen even without exercise.'
    },
    {
      id: 'vitamin-d-deficiency',
      name: 'Vitamin D Deficiency',
      aliases: ['low vitamin d', 'sunshine vitamin deficiency', 'weak bones'],
      bodySystem: 'Bones & Muscles',
      causeType: 'Nutrition / Lifestyle',
      contagious: false,
      symptomTags: ['Muscle Ache', 'Joint Pain', 'Tiredness'],
      patientContext: 'After a long, cloudy winter spent mostly indoors, a kid who dislikes milk and fish notices dull leg aches and low energy.',
      clues: [
        'Develops slowly with vague, dull aches in the leg bones, hips, or back rather than a sharp injury.',
        'Often paired with muscle weakness, tired legs, and low daytime energy.',
        'Shows up most often in people who get very little safe outdoor sunlight and eat few fortified foods.',
        'A simple blood test checks the level of a key bone-building nutrient.',
        'Happens when the body runs low on the "sunshine vitamin" needed to absorb calcium and keep growing bones strong.'
      ],
      explanation: 'Calcium makes bones hard and sturdy, but your gut cannot absorb calcium properly without help from Vitamin D. Your skin makes Vitamin D when exposed to gentle sunlight, and you also get it from fortified milk, cereals, eggs, and fish.',
      takeawayFact: 'Just 10 to 15 minutes of outdoor play a few times a week—plus fortified foods—helps your body stock up on this bone-building helper.',
      careNote: 'Ask a doctor before starting supplements so they can check levels and recommend the right kid-safe daily amount.'
    }
  ];

  function validateDataset(conditions) {
    if (conditions === undefined) {
      conditions = CONDITIONS;
    }

    var errors = [];

    if (!Array.isArray(conditions) || conditions.length < 36) {
      errors.push('Dataset must be an array of at least 36 conditions (got ' + (Array.isArray(conditions) ? conditions.length : typeof conditions) + ').');
      if (!Array.isArray(conditions)) {
        return { valid: false, errors: errors };
      }
    }

    var seenIds = Object.create(null);
    var seenNames = Object.create(null);

    for (var i = 0; i < conditions.length; i++) {
      var c = conditions[i];
      var label = (c && typeof c.id === 'string' && c.id) ? c.id : ('index ' + i);

      if (!c || typeof c !== 'object') {
        errors.push('Condition at ' + label + ' must be an object.');
        continue;
      }

      // id validation
      if (typeof c.id !== 'string' || !/^[a-z0-9-]+$/.test(c.id)) {
        errors.push('Condition ' + label + ' has invalid kebab-case id.');
      } else if (seenIds[c.id]) {
        errors.push('Duplicate condition id: ' + c.id);
      } else {
        seenIds[c.id] = true;
      }

      // name validation
      if (typeof c.name !== 'string' || !c.name.trim()) {
        errors.push('Condition ' + label + ' must have a non-empty name.');
      } else {
        var normName = c.name.trim().toLowerCase();
        if (seenNames[normName]) {
          errors.push('Duplicate condition name: ' + c.name);
        } else {
          seenNames[normName] = true;
        }
      }

      // bodySystem & causeType
      if (BODY_SYSTEMS.indexOf(c.bodySystem) === -1) {
        errors.push('Condition ' + label + ' has invalid bodySystem: ' + c.bodySystem);
      }
      if (CAUSE_TYPES.indexOf(c.causeType) === -1) {
        errors.push('Condition ' + label + ' has invalid causeType: ' + c.causeType);
      }

      // contagious
      if (typeof c.contagious !== 'boolean') {
        errors.push('Condition ' + label + ' contagious must be a boolean.');
      }

      // aliases
      if (!Array.isArray(c.aliases) || c.aliases.length < 2) {
        errors.push('Condition ' + label + ' must have at least 2 aliases.');
      } else {
        for (var a = 0; a < c.aliases.length; a++) {
          if (typeof c.aliases[a] !== 'string' || !c.aliases[a].trim()) {
            errors.push('Condition ' + label + ' has empty/invalid alias at index ' + a + '.');
          }
        }
      }

      // symptomTags
      if (!Array.isArray(c.symptomTags) || c.symptomTags.length < 2 || c.symptomTags.length > 5) {
        errors.push('Condition ' + label + ' must have 2..5 symptomTags.');
      } else {
        var seenTags = Object.create(null);
        for (var t = 0; t < c.symptomTags.length; t++) {
          var tag = c.symptomTags[t];
          if (SYMPTOM_TAGS.indexOf(tag) === -1) {
            errors.push('Condition ' + label + ' has unknown symptomTag: ' + tag);
          }
          if (seenTags[tag]) {
            errors.push('Condition ' + label + ' has duplicate symptomTag: ' + tag);
          }
          seenTags[tag] = true;
        }
      }

      // clues
      if (!Array.isArray(c.clues) || c.clues.length !== 5) {
        errors.push('Condition ' + label + ' must have exactly 5 clues.');
      } else {
        for (var cl = 0; cl < c.clues.length; cl++) {
          if (typeof c.clues[cl] !== 'string' || !c.clues[cl].trim()) {
            errors.push('Condition ' + label + ' has empty/invalid clue at index ' + cl + '.');
          }
        }
      }

      // required narrative strings
      var requiredFields = ['patientContext', 'explanation', 'takeawayFact', 'careNote'];
      for (var rf = 0; rf < requiredFields.length; rf++) {
        var field = requiredFields[rf];
        if (typeof c[field] !== 'string' || !c[field].trim()) {
          errors.push('Condition ' + label + ' must have non-empty string ' + field + '.');
        }
      }

      // no self-spoiling name or base name before '(' in patientContext or clues[0..4]
      if (typeof c.name === 'string' && c.name.trim()) {
        var fullNameLower = c.name.trim().toLowerCase();
        var baseNameLower = c.name.split('(')[0].trim().toLowerCase();
        var textsToCheck = [];
        if (typeof c.patientContext === 'string') {
          textsToCheck.push({ field: 'patientContext', text: c.patientContext.toLowerCase() });
        }
        if (Array.isArray(c.clues)) {
          for (var ci = 0; ci < c.clues.length; ci++) {
            if (typeof c.clues[ci] === 'string') {
              textsToCheck.push({ field: 'clues[' + ci + ']', text: c.clues[ci].toLowerCase() });
            }
          }
        }

        for (var ti = 0; ti < textsToCheck.length; ti++) {
          var item = textsToCheck[ti];
          if (item.text.indexOf(fullNameLower) !== -1) {
            errors.push('Condition ' + label + ' self-spoils full name in ' + item.field + '.');
          } else if (baseNameLower && baseNameLower !== fullNameLower && item.text.indexOf(baseNameLower) !== -1) {
            errors.push('Condition ' + label + ' self-spoils base name "' + baseNameLower + '" in ' + item.field + '.');
          }
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors: errors
    };
  }

  return {
    BODY_SYSTEMS: BODY_SYSTEMS,
    CAUSE_TYPES: CAUSE_TYPES,
    SYMPTOM_TAGS: SYMPTOM_TAGS,
    CONDITIONS: CONDITIONS,
    validateDataset: validateDataset
  };
});
