# Year 9 resources built from the student's revision map (topics only; no personal names).
# BOOKS: subject -> (book title, description, [unit titles])
# R entries: (book subject, unit title, resource subject, kind, title, summary, body_md, mcqs, written, cards)
#   mcq = (prompt, [options], correct_index, explanation); written = (prompt, model_answer, [keywords], explanation)

BOOKS = {
 "English": ("Year 9 English: Lord of the Flies & discursive writing", "Chapters 1–6 of Lord of the Flies, extract-question skills, and discursive writing.",
             ["The novel: chapters 1–6", "Section A: extract question skills", "Section B: discursive writing"]),
 "Mathematics": ("Year 9 Maths: Units 1, 2 and 5", "Powers and standard form, 2D shapes and 3D solids, and inequalities, equations and formulae.",
             ["Unit 1: Powers and standard form", "Unit 2: 2D shapes and 3D solids", "Unit 5: Inequalities, equations and formulae"]),
 "Science": ("Year 9 Science: 8D, 8G and 8L", "Unicellular organisms, metals and their uses, and Earth and space.",
             ["8D: Unicellular organisms", "8G: Metals and their uses", "8L: Earth and space"]),
 "Languages": ("Year 9 Spanish: Module 1", "Free time online and offline, opinions, making plans, and talking about past and future.",
             ["Module 1: vocabulary and grammar"]),
 "Geography": ("Year 9 Geography: Rocks, soils and OS maps", "Rock types, weathering, the rock cycle, soil, and OS map skills.",
             ["Rocks, weathering and soil", "OS map skills"]),
 "History": ("Year 9 History: Titanic, Suffragettes and WW1", "The Titanic, votes for women, the causes of WW1 and life during the war.",
             ["Titanic and the Suffragettes", "Causes of the First World War", "Living through the First World War"]),
}

R = []

# ---------------------------------------------------------------- ENGLISH
R.append(("English", "The novel: chapters 1–6", "English", "guide", "Lord of the Flies, chapters 1–6: plot, characters, symbols and context",
"Chapter-by-chapter recap, what each boy represents, the key symbols and themes, key quotations and the context you need for the exam.",
r"""## Chapter recap
1. **The Sound of the Shell:** Ralph and Piggy find a conch. Ralph blows it to call an assembly and is elected chief. Jack's choir become hunters. Jack fails to kill a piglet: *"Next time there would be no mercy."*
2. **Fire on the Mountain:** rule: whoever holds the conch may speak. Jack: *"We've got to have rules and obey them. After all, we're not savages."* They light a signal fire with **Piggy's glasses**; it spreads out of control and a littlun with a mulberry birthmark goes missing.
3. **Huts on the Beach:** Ralph and Simon build shelters while Jack hunts. Tension grows between Ralph (rescue) and Jack (hunting). Simon goes to his quiet place in the forest.
4. **Painted Faces and Long Hair:** Jack paints his face; *"the mask was a thing on its own, behind which Jack hid, liberated from shame and self-consciousness."* Roger throws stones *near* Henry but not at him, held back by *"the taboo of the old life"*. The hunters kill a pig, chanting *"Kill the pig. Cut her throat. Spill her blood."* The fire goes out and **a ship passes**. Jack breaks one lens of Piggy's glasses.
5. **Beast from Water:** Ralph calls an assembly about rules. Fear of a "beast" grows. Piggy: *"What are we? Humans? Or animals? Or savages?"* Simon suggests *"maybe it's only us."* Jack leaves the assembly and rejects the rules.
6. **Beast from Air:** a dead parachutist lands on the mountain; Sam and Eric think it is the beast. The boys search, and Jack is drawn to Castle Rock as a fort.

## Characters
| Character | Represents |
|---|---|
| **Ralph** | Democracy, order, leadership |
| **Jack** | Dictatorship, power, savagery |
| **Piggy** | Reason, intelligence, science |
| **Simon** | Natural goodness, insight |
| **Roger** | Cruelty, held back (for now) by rules |
| **Littluns** | Innocence and fear |

## Symbols
- **Conch:** democracy and the right to speak
- **Piggy's glasses:** reason, and the power to make fire
- **Signal fire:** hope of rescue, a link to civilisation
- **The beast:** fear, and the evil inside the boys themselves

## Themes
Civilisation vs savagery · fear · power · loss of innocence · the darkness inside people.

## Context
- **Golding** served in the Royal Navy in **WW2** and saw what humans can do to each other.
- Written in the **Cold War** (published **1954**), a time of nuclear fear; in the novel, the boys are evacuated during a war.
- **Dictatorship and fascism:** Jack's rise mirrors real dictators.
- **Public schools and Empire:** the boys believe the English are civilised.
- It reverses ***The Coral Island*** (1857), where stranded boys behave well.
- Golding was a **teacher**, so he knew how boys behave.

> **Exam tip:** you won't have the book. Learn two short quotations per theme.""",
[
 ("Which object symbolises democracy and the right to speak?", ["Piggy's glasses", "The conch", "The signal fire", "Jack's mask"], 1, "Whoever holds the conch may speak at assemblies."),
 ("Who says \"We've got to have rules and obey them. After all, we're not savages\"?", ["Ralph", "Piggy", "Jack", "Simon"], 2, "It's ironic: Jack later becomes the most savage of all."),
 ("What happens while Jack's hunters are killing their first pig in chapter 4?", ["Piggy's glasses are stolen", "The fire goes out and a ship passes", "Simon finds the beast", "Ralph leaves the group"], 1, "This is the first big clash between rescue (Ralph) and hunting (Jack)."),
 ("Who suggests \"maybe it's only us\"?", ["Simon", "Piggy", "Roger", "Sam"], 0, "Simon understands that the beast is inside the boys."),
 ("What does the dead parachutist in chapter 6 become in the boys' minds?", ["A rescuer", "The beast", "A new chief", "A ghost of the littlun"], 1, "Sam and Eric see it on the mountain and believe it is the beast."),
 ("What is The Coral Island?", ["Golding's next novel", "An 1857 adventure story where stranded boys behave well", "The name of the boys' island", "A WW2 battle"], 1, "Golding reverses it to show a darker view of human nature."),
],
[("How does Golding present Jack as a symbol of savagery in chapters 1–6?",
  "Jack begins as a choir leader who says the boys need rules, but his obsession with hunting grows. In chapter 4 the face paint becomes a mask that frees him from shame, and the hunters chant about killing. He lets the fire go out and rejects the rules, showing how the desire for power and violence replaces civilisation, which links to Golding's experience of WW2 and dictators.",
  ["hunting", "mask", "rules", "power", "fire", "savagery"], "Track Jack's change across the chapters and link it to context.")],
[("Conch", "Democracy and the right to speak"), ("Piggy's glasses", "Reason; used to make fire"), ("Signal fire", "Hope of rescue"),
 ("The beast", "Fear and the evil inside the boys"), ("Chapter 4 title", "Painted Faces and Long Hair"), ("Simon's insight", "\"maybe it's only us\""),
 ("Golding and WW2", "Served in the Royal Navy; saw human cruelty"), ("The Coral Island", "1857 novel that Golding reverses")]))

R.append(("English", "Section A: extract question skills", "English", "guide", "Answering the Lord of the Flies extract question",
"A step-by-step method for Section A: annotate, plan and write PEEZEL paragraphs about the extract and the whole novel.",
r"""## The question
You get an extract (about a page) and a question like *"How does Golding present Jack in this extract and in the novel as a whole?"* You must write about the extract, the rest of the novel **and** context.

## Step by step (45 minutes)
1. **Read the question** and underline the key word (the character or theme).
2. **Annotate 4–5 short quotations** in the extract.
3. **Note** what happens just before and after the extract.
4. **Plan:** 2 paragraphs on the extract + 1 on the rest of the novel (5 minutes).
5. **Write**, then leave a few minutes to check.

## PEEZEL paragraphs
- **P**oint: answer the question
- **E**vidence: a short quotation
- **E**xplain: what it shows
- **Z**oom in on one word and its connotations
- **E**ffect on the reader
- **L**ink to the question and to context

## Writer's methods to mention
Word choice · imagery · symbols · dialogue · short sentences · how the structure changes across chapters.

## Example (Jack, chapter 4)
*Golding presents Jack as losing his civilised identity. When he paints his face, "the mask was a thing on its own". The word "mask" suggests he is hiding his real self, so he is free to act savagely without shame. Readers feel uneasy as the choirboy disappears. This links to Golding's view, shaped by WW2, that anyone can become cruel when rules disappear.*""",
[
 ("What does the Z in PEEZEL stand for?", ["Zero in on the plot", "Zoom in on a word", "Zig-zag between ideas", "Zone of the novel"], 1, "Pick one word and explore its connotations."),
 ("How should you split a Section A answer?", ["Only write about the extract", "2 paragraphs on the extract + 1 on the rest of the novel", "Only write about context", "One long paragraph"], 1, "The question asks about the extract and the novel as a whole."),
 ("Which of these is a writer's method?", ["The page number", "Imagery", "The font", "The book's price"], 1, "Methods are choices the writer makes: imagery, symbols, word choice, structure."),
 ("How long should you plan for?", ["About 5 minutes", "Half the time", "No planning", "20 minutes"], 0, "A quick plan keeps your essay focused."),
 ("What must you always link your points to?", ["Your own opinion only", "The question and the context", "Other novels only", "The film version"], 1, "Linking to the question and context lifts your level."),
],
[("Explain what makes a strong Section A paragraph.",
  "It makes a clear point that answers the question, uses a short quotation as evidence, explains what it shows, zooms in on one word, explains the effect on the reader, and links back to the question and context.",
  ["point", "quotation", "explain", "word", "effect", "context"], "That's PEEZEL in your own words.")],
[("PEEZEL", "Point, Evidence, Explain, Zoom in, Effect, Link"), ("Section A timing", "45 minutes"), ("Plan", "2 extract paragraphs + 1 on the rest of the novel"),
 ("Zoom in", "Explore the connotations of one word"), ("Writer's methods", "Word choice, imagery, symbols, dialogue, structure")]))

R.append(("English", "Section B: discursive writing", "English", "guide", "Discursive writing: both sides, fair conclusion",
"Features of discursive writing, punctuation for effect, six sentence patterns, DAFOREST techniques and a phrase bank.",
r"""## What is discursive writing?
It **explores both sides** of an issue fairly, weighs the strengths and weaknesses of each view, and ends with a **balanced conclusion**. That's different from persuasive writing, which is one-sided.

**Topics might include:** fear, savagery, rules, power, the breakdown of civilisation, social media, artificial intelligence, community service, too much freedom.

## Structure
1. **Introduction:** hook, and introduce the debate
2. **Arguments for** (1–2 paragraphs)
3. **Arguments against** (1–2 paragraphs)
4. **Conclusion:** weigh both sides and give your considered view

## Punctuation for effect
`?` rhetorical question · `–` dash for a dramatic pause · `( )` brackets for an aside · `:` colon to introduce · `;` semicolon to link two related ideas

## Six sentence patterns
(Check the wording against your own revision guide.)
- **But no more than…:** *Social media is useful, but no more than a library card.*
- **Repeat and Reload:** *Fear is powerful: powerful enough to turn friends into enemies.*
- **Writer's Aside:** *Rules (however annoying) keep us safe.*
- **Comma Sandwich:** *Freedom, if it has no limits, can become dangerous.*
- **Never did… than / as much as…:** *Never had the boys been as afraid as they were that night.*
- **Without…, without…:** *Without rules, without leaders, a society quickly falls apart.*

## DAFOREST
**D**irect address · **A**lliteration · **F**act · **O**pinion · **R**hetorical question · **E**motive language and exaggeration · **S**tatistic · **T**riplet (rule of three)

## Phrase bank
*It is often claimed that…* · *However, this is only half the story…* · *The truth, perhaps, lies somewhere in between…* · *Weighing up both sides, I believe…*

> **Marks for writing:** varied sentences, a range of punctuation, ambitious vocabulary, matching the task, accurate spelling and grammar, and varied paragraphs.""",
[
 ("How is discursive writing different from persuasive writing?", ["It only gives one side", "It explores both sides and reaches a balanced conclusion", "It has no conclusion", "It must be a story"], 1, "Persuasive writing argues one side; discursive writing weighs both."),
 ("In DAFOREST, what does the T stand for?", ["Topic", "Triplet (rule of three)", "Tone", "Title"], 1, "For example: quick, cheap and easy."),
 ("Which phrase best fits a discursive conclusion?", ["Everyone who disagrees is wrong.", "Weighing up both sides, I believe…", "Buy it now!", "Once upon a time…"], 1, "It shows you've considered both sides."),
 ("\"Freedom, if it has no limits, can become dangerous.\" Which sentence pattern is this?", ["Comma Sandwich", "Without…, without…", "Repeat and Reload", "But no more than…"], 0, "Extra information is sandwiched between two commas."),
 ("What is a semicolon used for?", ["To end a question", "To link two closely related ideas", "To start a list of names", "To show speech"], 1, "For example: Rules protect us; freedom inspires us."),
],
[("Explain how you would plan a discursive article on 'Social media does more harm than good'.",
  "I would write an introduction with a hook, then paragraphs for both sides: for example harms such as anxiety and cyberbullying, and benefits such as staying connected and learning. I'd use techniques like statistics and rhetorical questions, then a balanced conclusion weighing both sides and giving my view.",
  ["introduction", "both sides", "for", "against", "conclusion", "balanced"], "Plan for and against before you write.")],
[("Discursive writing", "Explores both sides fairly, ends with a balanced conclusion"), ("DAFOREST", "Direct address, Alliteration, Fact, Opinion, Rhetorical question, Emotive language, Statistic, Triplet"),
 ("Writer's Aside", "An extra comment in brackets or dashes"), ("Comma Sandwich", "Extra information between two commas"),
 ("Without…, without…", "Without rules, without leaders, …"), ("Linking phrase", "However, this is only half the story…")]))

# ---------------------------------------------------------------- MATHS
R.append(("Mathematics", "Unit 1: Powers and standard form", "Mathematics", "formulas", "Powers, significant figures and standard form",
"Powers of 10 and prefixes, rounding to significant figures, estimating, the index laws and standard form.",
r"""## Powers of 10 and prefixes
**kilo** = 1000 (1 km = 1000 m) · **centi** = 1/100 · **milli** = 1/1000 (1 mm = 0.001 m)

$$10^3 = 1000 \qquad 10^{-2} = \frac{1}{100} = 0.01$$

## Significant figures
Count from the **first non-zero digit**.
- 3**4**,712 to 2 s.f. = **35,000**
- 0.00**4**68 to 1 s.f. = **0.005**

## Estimation
Round **every number to 1 s.f.** first, then calculate.
$$\frac{48.7 \times 3.1}{9.8} \approx \frac{50 \times 3}{10} = 15$$

## Index laws
$$a^m \times a^n = a^{m+n} \qquad a^m \div a^n = a^{m-n} \qquad (a^m)^n = a^{mn}$$
$$a^0 = 1 \qquad a^{-n} = \frac{1}{a^n} \quad \text{e.g. } 2^{-3} = \frac{1}{8}$$

## Standard form
$$A \times 10^n \quad \text{where } 1 \le A < 10$$
- 34,000 = $3.4 \times 10^4$
- 0.0052 = $5.2 \times 10^{-3}$
- Big numbers have **positive** powers; small numbers have **negative** powers.

**Multiplying:** $(2 \times 10^3) \times (4 \times 10^5) = 8 \times 10^8$ (multiply the numbers, add the powers).""",
[
 ("Write 34,000 in standard form.", ["$34 \\times 10^3$", "$3.4 \\times 10^4$", "$3.4 \\times 10^3$", "$0.34 \\times 10^5$"], 1, "A must be between 1 and 10: 3.4, and the decimal point moves 4 places."),
 ("Simplify $a^5 \\times a^3$", ["$a^{15}$", "$a^8$", "$a^2$", "$2a^8$"], 1, "Multiplying: add the powers."),
 ("What is $2^{-3}$?", ["−8", "−6", "$\\frac{1}{8}$", "$\\frac{1}{6}$"], 2, "$2^{-3} = \\frac{1}{2^3} = \\frac{1}{8}$"),
 ("Round 0.004 68 to 1 significant figure.", ["0.004", "0.005", "0.0047", "0.01"], 1, "The first non-zero digit is 4; the next digit (6) rounds it up."),
 ("What is $7^0$?", ["0", "1", "7", "70"], 1, "Anything (except 0) to the power 0 is 1."),
 ("Write 0.0052 in standard form.", ["$5.2 \\times 10^{3}$", "$5.2 \\times 10^{-3}$", "$52 \\times 10^{-4}$", "$0.52 \\times 10^{-2}$"], 1, "Small numbers have a negative power of 10."),
],
[("Explain how to estimate the answer to 48.7 × 3.1 ÷ 9.8.",
  "Round each number to 1 significant figure: 50, 3 and 10. Then 50 × 3 = 150 and 150 ÷ 10 = 15, so the answer is about 15.",
  ["round", "significant figure", "50", "3", "10", "15"], "Always round to 1 s.f. before estimating.")],
[("$a^m \\times a^n$", "$a^{m+n}$ (add powers)"), ("$a^m \\div a^n$", "$a^{m-n}$ (subtract powers)"), ("$(a^m)^n$", "$a^{mn}$ (multiply powers)"),
 ("$a^0$", "1"), ("Negative power", "$a^{-n} = \\frac{1}{a^n}$"), ("Standard form", "$A \\times 10^n$ with $1 \\le A < 10$"), ("milli", "1/1000"), ("kilo", "1000")]))

R.append(("Mathematics", "Unit 2: 2D shapes and 3D solids", "Mathematics", "formulas", "Area, volume, circles and Pythagoras",
"Area of 2D and compound shapes, surface area and volume of prisms and cylinders, circle words and formulas, and Pythagoras' theorem.",
r"""## Area of 2D shapes
| Shape | Area |
|---|---|
| Rectangle | length × width |
| Triangle | $\frac{1}{2} \times b \times h$ |
| Parallelogram | base × perpendicular height |
| Trapezium | $\frac{1}{2}(a + b)h$ |

**Compound shapes:** split into rectangles and triangles, then add (or subtract) the areas.

## Prisms
- **Volume** = area of cross-section × length
- **Surface area** = add up the area of **every face**

## Circles
**Words:** radius (centre to edge) · diameter (= 2 × radius) · circumference (perimeter) · chord · tangent · arc · sector · segment

$$A = \pi r^2 \qquad C = \pi d = 2\pi r$$
Radius 5 cm: $A = \pi \times 25 \approx 78.5$ cm², $C = 10\pi \approx 31.4$ cm.

## Cylinders
$$V = \pi r^2 h \qquad SA = 2\pi r^2 + 2\pi r h$$

## Pythagoras' theorem
In a right-angled triangle, $a^2 + b^2 = c^2$ where c is the **hypotenuse** (longest side).
- Finding c: square, **add**, square root.
- Finding a shorter side: square, **subtract**, square root.

> **Units:** length cm · area cm² · volume cm³.""",
[
 ("What is the area of a triangle with base 10 cm and height 6 cm?", ["60 cm²", "30 cm²", "16 cm²", "36 cm²"], 1, "$\\frac{1}{2} \\times 10 \\times 6 = 30$"),
 ("A trapezium has parallel sides 4 cm and 8 cm and height 5 cm. What is its area?", ["30 cm²", "60 cm²", "17 cm²", "160 cm²"], 0, "$\\frac{1}{2}(4 + 8) \\times 5 = 30$"),
 ("Which formula gives the area of a circle?", ["$2\\pi r$", "$\\pi d$", "$\\pi r^2$", "$\\pi r^3$"], 2, "$2\\pi r$ and $\\pi d$ give the circumference."),
 ("A line from the centre of a circle to its edge is the…", ["diameter", "radius", "chord", "tangent"], 1, "The diameter goes all the way across through the centre."),
 ("A cylinder has radius 2 cm and height 10 cm. What is its volume (in terms of π)?", ["$20\\pi$ cm³", "$40\\pi$ cm³", "$4\\pi$ cm³", "$200\\pi$ cm³"], 1, "$\\pi \\times 2^2 \\times 10 = 40\\pi$"),
 ("Shorter sides 6 cm and 8 cm. How long is the hypotenuse?", ["14 cm", "10 cm", "48 cm", "100 cm"], 1, "$36 + 64 = 100$, and $\\sqrt{100} = 10$."),
],
[("Explain how to find the volume of any prism.",
  "Find the area of the cross-section, which is the shape that is the same all the way through, then multiply it by the length of the prism. The answer is in cubic units.",
  ["cross-section", "area", "multiply", "length", "cubic"], "Volume of a prism = cross-section area × length.")],
[("Trapezium area", "$\\frac{1}{2}(a + b)h$"), ("Circle area", "$\\pi r^2$"), ("Circumference", "$\\pi d$ or $2\\pi r$"), ("Cylinder volume", "$\\pi r^2 h$"),
 ("Cylinder surface area", "$2\\pi r^2 + 2\\pi r h$"), ("Prism volume", "Cross-section area × length"), ("Chord", "A straight line joining two points on a circle"), ("Pythagoras", "$a^2 + b^2 = c^2$")]))

R.append(("Mathematics", "Unit 5: Inequalities, equations and formulae", "Mathematics", "formulas", "Inequalities, substitution, expanding and factorising",
"Algebra words, substitution, writing formulae, inequalities on a number line, solving inequalities, expanding and factorising.",
r"""## Algebra words
- **Term:** $3x$, $-5$, $y^2$
- **Expression:** terms with no equals sign, e.g. $3x + 2$
- **Equation:** has an equals sign and can be solved, e.g. $3x + 2 = 11$
- **Formula:** links quantities, e.g. $A = lw$
- **Identity** ($\equiv$): true for **every** value, e.g. $2(x + 3) \equiv 2x + 6$

## Substitution
Replace the letters with numbers. If $a = 3$ and $b = -2$: $4a + b^2 = 12 + 4 = 16$.

## Writing formulae
"A taxi costs £3 plus £2 per mile": $C = 3 + 2m$.

## Inequalities on a number line
- $<$ or $>$: **open circle** (the number is not included)
- $\le$ or $\ge$: **filled circle** (the number is included)

$x \ge 2$: filled circle at 2, arrow to the right.

## Solving inequalities
Solve like an equation and **keep the sign**:
$$3x + 4 < 19 \Rightarrow 3x < 15 \Rightarrow x < 5$$
(Extra: if you multiply or divide by a **negative** number, flip the sign.)

## Expanding and factorising
- **Expand:** $4(2x - 3) = 8x - 12$
- **Factorise** (take out the HCF): $12x + 18 = 6(2x + 3)$""",
[
 ("If a = 3 and b = −2, what is $4a + b^2$?", ["8", "16", "10", "20"], 1, "$4 \\times 3 + (-2)^2 = 12 + 4$"),
 ("Solve $3x + 4 < 19$", ["$x < 5$", "$x > 5$", "$x < 15$", "$x = 5$"], 0, "Subtract 4, then divide by 3. Keep the sign."),
 ("On a number line, how do you show $x \\ge 2$?", ["Open circle at 2, arrow left", "Filled circle at 2, arrow right", "Open circle at 2, arrow right", "Filled circle at 2, arrow left"], 1, "≥ includes 2 (filled), and 'greater than' points right."),
 ("Which is an identity?", ["$3x = 12$", "$2(x + 3) \\equiv 2x + 6$", "$A = lw$", "$x + 1$"], 1, "An identity is true for every value of x."),
 ("Factorise $12x + 18$ fully.", ["$2(6x + 9)$", "$6(2x + 3)$", "$3(4x + 6)$", "$12(x + 18)$"], 1, "The HCF of 12 and 18 is 6."),
 ("Expand $4(2x - 3)$", ["$8x - 3$", "$8x - 12$", "$6x - 7$", "$8x + 12$"], 1, "Multiply both terms by 4."),
],
[("Explain the difference between an expression, an equation and an identity.",
  "An expression is a group of terms with no equals sign. An equation has an equals sign and is only true for certain values, so it can be solved. An identity uses ≡ and is true for every value of the letter.",
  ["expression", "equals sign", "equation", "solved", "identity", "every value"], "Remember: identities are always true.")],
[("Expression", "Terms with no equals sign"), ("Equation", "Has = and can be solved"), ("Identity (≡)", "True for every value"),
 ("< or >", "Open circle on the number line"), ("≤ or ≥", "Filled circle on the number line"), ("Solving inequalities", "Like an equation; keep the sign"), ("Factorise", "Take out the highest common factor")]))

# ---------------------------------------------------------------- SCIENCE
R.append(("Science", "8D: Unicellular organisms", "Biology", "guide", "8D Unicellular organisms: microbes, disease and ecosystems",
"Classification and the five kingdoms, bacteria, protoctists, yeast and fermentation, vaccines and antibiotics, food chains and the carbon cycle.",
r"""## The five kingdoms
**Animals · Plants · Fungi · Protoctists · Prokaryotes (bacteria)**
**Viruses** are not in a kingdom, because they are not made of cells and can only reproduce inside other cells.

## Bacteria (prokaryotes)
Structure: **cell wall, cell membrane, cytoplasm, DNA loose in the cytoplasm (no nucleus)**, and sometimes a **flagellum** (tail) for movement.
They reproduce by **binary fission**: one cell splits into two.

## Protoctists and fungi
- **Amoeba:** moves by changing shape.
- **Euglena:** has chloroplasts (photosynthesises) and a flagellum.
- **Yeast** is a single-celled fungus that reproduces by **budding**.

## Yeast and fermentation
**glucose → ethanol + carbon dioxide**
This is **anaerobic respiration** (no oxygen). The carbon dioxide makes **bread rise**; the ethanol is used in brewing.
**Aerobic respiration:** glucose + oxygen → carbon dioxide + water (releases more energy).

## Disease, vaccines and antibiotics
- **Pathogens** are microbes that cause disease.
- **Vaccines** contain **dead or weakened pathogens**. White blood cells make **antibodies**, so the body can respond quickly if infected later.
- **Antibiotics** kill **bacteria, not viruses**.
- **Antibiotic resistance:** overuse lets resistant bacteria survive and multiply.

## Food chains, webs and pyramids
**Producers** (plants) → **consumers**. Arrows show the direction energy flows.
- **Pyramid of numbers:** how many organisms are at each level (it can be an odd shape).
- **Pyramid of biomass:** the mass of living material at each level (almost always a true pyramid).

## Decomposers and the carbon cycle
**Bacteria and fungi** break down dead material, returning nutrients and carbon dioxide.
Carbon moves by **photosynthesis** (takes CO₂ in), and by **respiration, combustion and decomposition** (release CO₂).""",
[
 ("Which of these has no nucleus?", ["Amoeba", "Yeast", "A bacterium", "Euglena"], 2, "Bacteria are prokaryotes; their DNA is loose in the cytoplasm."),
 ("How do bacteria reproduce?", ["Budding", "Binary fission", "Spores only", "Seeds"], 1, "One cell splits into two."),
 ("What are the products of fermentation by yeast?", ["Oxygen and glucose", "Ethanol and carbon dioxide", "Lactic acid", "Water and oxygen"], 1, "glucose → ethanol + carbon dioxide"),
 ("Why won't antibiotics cure a cold?", ["Colds are caused by viruses", "Colds are caused by bacteria", "Antibiotics only work on fungi", "Colds aren't infections"], 0, "Antibiotics kill bacteria, not viruses."),
 ("What does a vaccine contain?", ["Antibiotics", "Dead or weakened pathogens", "White blood cells", "Vitamins"], 1, "Your body makes antibodies against them without getting ill."),
 ("Which process takes carbon dioxide OUT of the air?", ["Respiration", "Combustion", "Photosynthesis", "Decomposition"], 2, "Plants use CO₂ to make glucose."),
],
[("Explain how antibiotic resistance develops.",
  "When antibiotics are used, most bacteria are killed but a few may be resistant. These survive and multiply, so the resistant bacteria spread. Overusing antibiotics or not finishing the course makes this more likely.",
  ["resistant", "survive", "multiply", "overuse", "bacteria"], "Survival of the resistant bacteria is the key idea.")],
[("Five kingdoms", "Animals, plants, fungi, protoctists, prokaryotes"), ("Binary fission", "Bacteria splitting into two"), ("Budding", "How yeast reproduces"),
 ("Fermentation", "glucose → ethanol + carbon dioxide"), ("Vaccine", "Dead or weakened pathogens that trigger antibodies"), ("Antibiotics", "Kill bacteria, not viruses"),
 ("Decomposers", "Bacteria and fungi that break down dead material"), ("Pyramid of biomass", "Mass of living material at each level")]))

R.append(("Science", "8G: Metals and their uses", "Chemistry", "guide", "8G Metals and their uses: reactions, reactivity and rusting",
"Metals vs non-metals, oxides, reactions with water and acid, the reactivity series, gas tests, rusting, alloys and practical skills.",
r"""## Metals vs non-metals
**Metals:** shiny, conduct heat and electricity, malleable (can be hammered into shape), mostly high melting points.
**Non-metals:** dull, poor conductors (except graphite), **brittle** when solid.

## Oxides
- **Metal oxides are bases**; if they dissolve in water they make **alkaline** solutions.
- **Non-metal oxides** are **acidic**.

## Reactions
- **Metal + water → metal hydroxide + hydrogen**
  potassium + water → potassium hydroxide + hydrogen
- **Metal + acid → salt + hydrogen**
  magnesium + hydrochloric acid → magnesium chloride + hydrogen

## Reactivity series (most to least reactive)
**Potassium · Sodium · Calcium · Magnesium · Aluminium · Zinc · Iron · Copper · Silver · Gold**
More reactive metals react faster and more violently. Order metals using your observations: bubbles, heat and speed.

## Gas tests
| Gas | Test | Result |
|---|---|---|
| Hydrogen | lighted splint | **squeaky pop** |
| Oxygen | glowing splint | **relights** |
| Carbon dioxide | bubble through limewater | **limewater turns milky** |

## Rusting
Iron needs **both water and oxygen** to rust. It is an **oxidation** reaction.
$$4Fe + 3O_2 \rightarrow 2Fe_2O_3$$
**Prevent it:** paint, oil or grease (barriers), or **galvanising** with zinc (zinc reacts first and protects the iron).

## Alloys
Mixtures of a metal with other elements: **steel** (iron + carbon), **brass** (copper + zinc), **bronze** (copper + tin).
They are **harder** because different-sized atoms disrupt the layers, so the layers can't slide easily.
**Gold:** 24 carat = pure gold; 18 carat = 75% gold.

## Practical skills
Independent, dependent and control variables · **anomalies** (results that don't fit) · **mean** (ignore anomalies) · **repeatable** (same person gets similar results) vs **reproducible** (someone else gets similar results).""",
[
 ("Which gas gives a 'squeaky pop' with a lighted splint?", ["Oxygen", "Hydrogen", "Carbon dioxide", "Nitrogen"], 1, "Hydrogen burns quickly with a pop."),
 ("What are the products when a metal reacts with an acid?", ["Salt and water", "Salt and hydrogen", "Metal oxide", "Hydroxide and oxygen"], 1, "metal + acid → salt + hydrogen"),
 ("Which metal is most reactive?", ["Iron", "Copper", "Potassium", "Gold"], 2, "Potassium is at the top of the reactivity series."),
 ("What does iron need in order to rust?", ["Water only", "Oxygen only", "Water and oxygen", "Salt and heat"], 2, "Remove either one and rusting stops."),
 ("Why are alloys harder than pure metals?", ["They contain more electrons", "Different-sized atoms stop the layers sliding", "They are colder", "They have no atoms"], 1, "The disrupted layers can't slide over each other easily."),
 ("What does the test for carbon dioxide show?", ["A glowing splint relights", "Limewater turns milky", "A squeaky pop", "Blue litmus turns red"], 1, "Bubble the gas through limewater."),
],
[("Explain how galvanising protects iron from rusting.",
  "Galvanising coats iron with zinc. The zinc stops water and oxygen reaching the iron, and because zinc is more reactive than iron it reacts first, so even if the coating is scratched the iron is still protected.",
  ["zinc", "coat", "water", "oxygen", "more reactive", "protect"], "Zinc is a barrier and also reacts instead of the iron.")],
[("Metal + acid", "Salt + hydrogen"), ("Metal + water", "Metal hydroxide + hydrogen"), ("Hydrogen test", "Squeaky pop"), ("Oxygen test", "Relights a glowing splint"),
 ("CO₂ test", "Limewater turns milky"), ("Rusting needs", "Water and oxygen"), ("Brass", "Copper + zinc"), ("24 carat gold", "Pure gold")]))

R.append(("Science", "8L: Earth and space", "Physics", "guide", "8L Earth and space: the Solar System, seasons, gravity and stars",
"Models of the Solar System, phases of the Moon, seasons, magnetism, mass and weight, satellites, stars, galaxies and light years.",
r"""## Models of the Solar System
- **Ptolemy:** Earth at the centre (geocentric).
- **Copernicus:** Sun at the centre (heliocentric).
- **Galileo** used a telescope to see **moons orbiting Jupiter**: evidence that not everything orbits Earth.

## Phases of the Moon
The Sun always lights **half** of the Moon. As the Moon orbits Earth (about every **29.5 days**), we see different amounts of the lit half:
new → waxing crescent → first quarter → waxing gibbous → **full** → waning gibbous → last quarter → waning crescent.

## Seasons
Earth's axis is **tilted** (about 23.5°). In **summer** your hemisphere tilts **towards** the Sun: the Sun is **higher**, days are **longer** and sunlight is more concentrated. Australia has the **opposite** seasons.

## Magnetism
Magnetic field lines go from the **north** pole to the **south** pole. Earth has a magnetic field, which is why a compass points north.

## Gravity, mass and weight
$$W = m \times g$$
- **Mass** (kg) stays the **same** everywhere.
- **Weight** (N) depends on gravity: $g = 10$ N/kg on Earth, $1.6$ N/kg on the Moon.
- A 60 kg astronaut weighs 600 N on Earth but only 96 N on the Moon.

## Satellites
**Geostationary** satellites orbit once every **24 hours**, so they stay above the same point on Earth (useful for communications).

## Stars and galaxies
- **Light year:** the **distance** light travels in one year (about 9.5 trillion km).
- **Constellation:** a pattern of stars as seen from Earth.
- **Galaxy:** billions of stars held together by gravity (we live in the **Milky Way**).
- **Order of size:** planet → star → solar system → galaxy → universe.""",
[
 ("Who first put the Sun at the centre of the Solar System?", ["Ptolemy", "Copernicus", "Newton", "Einstein"], 1, "Copernicus's model was heliocentric."),
 ("What did Galileo see that supported the Sun-centred model?", ["Rings of Saturn", "Moons orbiting Jupiter", "Black holes", "Comets"], 1, "It showed not everything orbits Earth."),
 ("What causes the seasons?", ["Earth's distance from the Sun", "The tilt of Earth's axis", "The Moon's orbit", "Clouds"], 1, "The tilt changes how high the Sun gets and how long days are."),
 ("What is the weight of a 60 kg person on the Moon (g = 1.6 N/kg)?", ["60 N", "96 N", "600 N", "37.5 N"], 1, "$60 \\times 1.6 = 96$ N. Their mass is still 60 kg."),
 ("What is a light year?", ["A unit of time", "The distance light travels in a year", "The brightness of a star", "The age of the Sun"], 1, "It's a distance, not a time."),
 ("How long does a geostationary satellite take to orbit Earth?", ["1 hour", "12 hours", "24 hours", "1 month"], 2, "Same as Earth's spin, so it stays over one spot."),
],
[("Explain why we see different phases of the Moon.",
  "The Sun always lights half of the Moon. As the Moon orbits Earth, we see different amounts of that lit half from Earth, so it seems to change shape from new moon to full moon and back, about every 29.5 days.",
  ["Sun", "half", "lit", "orbits", "Earth", "different amounts"], "The Moon doesn't change; our view of its lit half does.")],
[("Geocentric", "Earth at the centre (Ptolemy)"), ("Heliocentric", "Sun at the centre (Copernicus)"), ("Weight", "$W = m \\times g$"), ("g on the Moon", "1.6 N/kg"),
 ("Light year", "Distance light travels in one year"), ("Geostationary orbit", "24 hours"), ("Galaxy", "Billions of stars held by gravity"), ("Seasons", "Caused by Earth's tilt")]))

# ---------------------------------------------------------------- SPANISH
R.append(("Languages", "Module 1: vocabulary and grammar", "Languages", "notes", "Spanish Module 1: my free time, online and offline",
"Key vocabulary for what you do online, how often, opinions with reasons, free time, making plans, the past and the future.",
r"""## What I do online
| Spanish | English |
|---|---|
| mando mensajes | I send messages |
| veo vídeos | I watch videos |
| comparto fotos | I share photos |
| juego a los videojuegos | I play video games |
| descargo música | I download music |
| chateo con mis amigos | I chat with my friends |

## How often
todos los días (every day) · a veces (sometimes) · normalmente (normally) · una vez a la semana (once a week) · dos veces a la semana (twice a week) · nunca (never)

## Opinions and reasons
me gusta (I like) · me encanta (I love) · no me gusta nada (I don't like at all) · odio (I hate) · prefiero (I prefer)
**…porque es** divertido (fun) / aburrido (boring) / relajante (relaxing) / estresante (stressful)

## Free time and weekends
salgo con mis amigos (I go out with my friends) · voy al cine (I go to the cinema) · voy al parque (I go to the park) · leo (I read) · hago deporte (I do sport)

## Making plans
¿Quieres ir a…? (Do you want to go to…?) · Sí, vale (Yes, OK) · Lo siento, no puedo (Sorry, I can't) · Tengo que hacer mis deberes (I have to do my homework) · ¿Dónde quedamos? (Where shall we meet?) · ¿A qué hora quedamos? (What time shall we meet?)

## The past: last weekend
fui (I went) · jugué (I played) · vi (I watched/saw) · comí (I ate) · compré (I bought) · fue genial (it was great) · fue un desastre (it was a disaster)

## The future: voy a + infinitive
voy a jugar (I'm going to play) · voy a ir (I'm going to go)

> **Top-mark tip:** use **past, present and future** in one answer, plus opinions with reasons.
> *El fin de semana pasado **fui** al cine. **Normalmente juego** a los videojuegos porque es divertido. Mañana **voy a** ver vídeos.*""",
[
 ("What does \"comparto fotos\" mean?", ["I take photos", "I share photos", "I delete photos", "I buy photos"], 1, "compartir = to share"),
 ("How do you say \"never\"?", ["a veces", "siempre", "nunca", "todos los días"], 2, "a veces = sometimes, siempre = always"),
 ("Which sentence is in the PAST?", ["Voy a jugar al fútbol.", "Juego al fútbol.", "Jugué al fútbol.", "Me gusta el fútbol."], 2, "jugué = I played"),
 ("\"Lo siento, no puedo\" means…", ["Yes, OK", "Sorry, I can't", "Where shall we meet?", "I have homework"], 1, "A polite way to turn down a plan."),
 ("How do you say \"I'm going to go\"?", ["Fui", "Voy a ir", "Iré a ir", "Voy"], 1, "voy a + infinitive = going to"),
 ("What does \"relajante\" mean?", ["Stressful", "Relaxing", "Boring", "Fun"], 1, "es relajante = it's relaxing"),
],
[("Write three Spanish sentences about your free time: one in the past, one in the present and one in the future, each with an opinion.",
  "El fin de semana pasado fui al cine y fue genial. Normalmente juego a los videojuegos porque es divertido. Mañana voy a salir con mis amigos porque me encanta.",
  ["fui", "juego", "voy a", "porque", "genial", "divertido"], "Three tenses plus opinions is how you reach the top marks.")],
[("mando mensajes", "I send messages"), ("veo vídeos", "I watch videos"), ("descargo música", "I download music"), ("chateo con mis amigos", "I chat with my friends"),
 ("todos los días", "every day"), ("una vez a la semana", "once a week"), ("¿Quieres ir a…?", "Do you want to go to…?"), ("Tengo que hacer mis deberes", "I have to do my homework"),
 ("fui", "I went"), ("compré", "I bought"), ("fue un desastre", "it was a disaster"), ("voy a + infinitive", "I'm going to…")]))

# ---------------------------------------------------------------- GEOGRAPHY
R.append(("Geography", "Rocks, weathering and soil", "Geography", "guide", "Rocks, weathering, the rock cycle and soil",
"The three rock types and how they form, how rock affects landscapes, weathering, the rock cycle, soil and quarrying.",
r"""## The three rock types
| Type | How it forms | Examples |
|---|---|---|
| **Igneous** | Magma or lava **cools** and forms crystals | Granite (slow cooling, big crystals), basalt (fast cooling, small crystals) |
| **Sedimentary** | Layers of sediment are **compacted and cemented**; may contain fossils | Limestone, sandstone, chalk |
| **Metamorphic** | Existing rock changed by **heat and pressure** | Marble (from limestone), slate (from mudstone/shale) |

## Rock and landscape
- **Granite:** tors, moorland, marshy ground (it is **impermeable**, so water can't soak through), reservoirs. Example: Dartmoor.
- **Limestone:** limestone pavement, caves, swallow holes, dry valleys. Water dissolves it along its joints. Used for **quarrying**.

## Weathering (breaking rock down **in place**)
- **Physical (freeze-thaw):** water gets into cracks, freezes and **expands**, widening the crack until the rock breaks.
- **Chemical:** slightly **acidic rain** dissolves limestone.
- **Biological:** plant **roots** grow into cracks; animals burrow.

(Erosion is different: it **moves** the material away.)

## The rock cycle
Weathering → erosion → transport → **deposition** → **compaction** (sedimentary) → **heat and pressure** (metamorphic) → **melting** → **cooling** (igneous) → back to weathering.

## Soil
Made of **rock particles, humus** (decayed organic matter), **air, water and living organisms**.
**Layers (horizons):** topsoil (dark, rich in humus) → subsoil → weathered rock → bedrock.
**Why it matters:** we grow food in it, it stores water and carbon, and it is a habitat.

## People and rock
Uses: building stone, cement, road stone.
**Quarrying:** brings jobs and materials, but also noise, dust, lorries and scarred landscapes.""",
[
 ("Which rock forms when magma cools?", ["Sedimentary", "Igneous", "Metamorphic", "Limestone"], 1, "Igneous rocks form from cooled magma or lava."),
 ("Marble forms from limestone through…", ["cooling", "heat and pressure", "erosion", "evaporation"], 1, "Marble is metamorphic."),
 ("Which type of weathering involves water freezing in cracks?", ["Chemical", "Biological", "Physical (freeze-thaw)", "Erosion"], 2, "Water expands when it freezes and widens the crack."),
 ("Which landform is typical of granite areas?", ["Limestone pavement", "Tors", "Swallow holes", "Caves"], 1, "Tors are exposed granite blocks, for example on Dartmoor."),
 ("What is humus?", ["A type of rock", "Decayed organic matter in soil", "A weathering process", "Bedrock"], 1, "It makes topsoil dark and fertile."),
 ("What is the difference between weathering and erosion?", ["There is no difference", "Weathering breaks rock in place; erosion moves it away", "Erosion breaks rock in place; weathering moves it", "Both only happen underwater"], 1, "Weathering breaks; erosion transports."),
],
[("Explain how freeze-thaw weathering breaks up rock.",
  "Rainwater gets into cracks in the rock. At night the water freezes and expands, pushing the crack wider. When it thaws, the water seeps deeper. This repeats until pieces of rock break off.",
  ["water", "cracks", "freezes", "expands", "thaws", "repeats", "breaks off"], "It's a repeating cycle of freezing and thawing.")],
[("Igneous", "Formed from cooled magma (granite, basalt)"), ("Sedimentary", "Compacted layers (limestone, sandstone, chalk)"), ("Metamorphic", "Changed by heat and pressure (marble, slate)"),
 ("Freeze-thaw", "Water freezes in cracks, expands and breaks rock"), ("Chemical weathering", "Acid rain dissolves limestone"), ("Tors", "Granite landform"),
 ("Humus", "Decayed organic matter in soil"), ("Quarrying downsides", "Noise, dust, lorries, scars the landscape")]))

R.append(("Geography", "OS map skills", "Geography", "guide", "OS map skills: grid references, height, direction and distance",
"Four and six-figure grid references, contour lines and slopes, symbols, compass directions, scale, and spotting rock type on a map.",
r"""## Four-figure grid references
Read **along the corridor, then up the stairs**: eastings (across) first, then northings (up).
Give the numbers of the **bottom-left corner** of the square, e.g. **3452**.

## Six-figure grid references
Split the square into **tenths** in your head.
Along: 34 **and 6** tenths → **346**. Up: 52 **and 3** tenths → **523**. Answer: **346523**.

## Height
- **Contour lines** join places of the **same height**.
- Lines **close together = steep** slope. Lines **far apart = gentle** slope.
- **Spot height:** a dot with a number (height in metres).
- **Trig point:** a blue triangle marking a high point.

## Symbols and the key
Always check the **key**: e.g. church, parking, campsite, woodland, marsh.

## Direction
The **8 compass points**: N, NE, E, SE, S, SW, W, NW. (Remember: Never Eat Shredded Wheat.)

## Distance using the scale
- On a **1:25,000** map, **4 cm = 1 km**.
- On a **1:50,000** map, **2 cm = 1 km**.
For a winding route, mark it along the edge of a piece of paper, then measure against the scale line.

## Map evidence for rock type
- **Granite:** tors, marsh, lots of streams on the surface (impermeable rock).
- **Limestone:** shake holes, pot holes, scars (cliffs), **dry valleys**, few surface streams (water sinks underground).""",
[
 ("When reading a grid reference, which comes first?", ["Northings (up)", "Eastings (along)", "Either", "The key"], 1, "Along the corridor, then up the stairs."),
 ("What do contour lines close together show?", ["Flat land", "A gentle slope", "A steep slope", "A river"], 2, "Height changes quickly over a short distance."),
 ("On a 1:25,000 map, how many centimetres represent 1 km?", ["1 cm", "2 cm", "4 cm", "25 cm"], 2, "On 1:50,000 it would be 2 cm."),
 ("Which direction is halfway between south and west?", ["SE", "SW", "NW", "NE"], 1, "South-west."),
 ("Which map evidence suggests limestone?", ["Tors and marshes", "Dry valleys and shake holes", "Many surface streams", "Reservoirs on moorland"], 1, "Water sinks into limestone, leaving dry valleys."),
 ("How many figures are in a grid reference that pinpoints a spot inside a square?", ["Four", "Six", "Two", "Eight"], 1, "Six figures add tenths in each direction."),
],
[("Explain how to give a six-figure grid reference.",
  "Find the easting along the bottom of the square and estimate how many tenths across the point is, giving three figures. Then find the northing up the side and estimate the tenths up, giving three more figures. Write the easting first, then the northing.",
  ["easting", "tenths", "northing", "along", "up", "first"], "Six figures = four-figure reference + tenths in each direction.")],
[("Grid reference order", "Along the corridor, up the stairs (eastings first)"), ("Six-figure reference", "Add tenths across and up"), ("Contours close together", "Steep slope"),
 ("Spot height", "Dot with a height in metres"), ("Trig point", "Blue triangle at a high point"), ("1:25,000 scale", "4 cm = 1 km"), ("1:50,000 scale", "2 cm = 1 km"), ("Dry valleys", "Map evidence of limestone")]))

# ---------------------------------------------------------------- HISTORY
R.append(("History", "Titanic and the Suffragettes", "History", "guide", "The Titanic disaster and the campaign for women's votes",
"Why the Titanic sank and why so many died, and the difference between the Suffragists and the Suffragettes.",
r"""## The Titanic (1912)
- On its **maiden voyage** from Southampton to New York, the Titanic hit an **iceberg** late on **14 April 1912** and sank early on **15 April**.
- About **1,500** of the roughly 2,200 people on board died.

### Why did it sink, and why did so many die?
- **Speed:** it was travelling fast through an area with ice.
- **Ice warnings** from other ships were not acted on properly.
- **Lifeboats:** there were only **20 lifeboats**, with space for about **1,178** people, and some were launched half-empty.
- **The Californian**, a ship nearby, did not respond: its radio operator had gone to bed.
- People believed the ship was **"unsinkable"**, which led to overconfidence.

## Votes for women
| | **Suffragists** | **Suffragettes** |
|---|---|---|
| Group | NUWSS (1897) | WSPU (1903) |
| Leader | **Millicent Fawcett** | **Emmeline Pankhurst** |
| Methods | **Peaceful**: petitions, meetings, marches | **"Deeds not words"**: window smashing, arson, chaining to railings, hunger strikes |

- The government's **"Cat and Mouse Act" (1913)** released hunger strikers until they were well, then re-arrested them.
- **Emily Davison** died after running in front of the King's horse at the **Derby (1913)**.
- **1918:** some women over **30** won the vote. **1928:** women got the vote on **equal terms** with men (age 21).""",
[
 ("In what year did the Titanic sink?", ["1905", "1912", "1914", "1918"], 1, "It sank on 15 April 1912."),
 ("Roughly how many people could the Titanic's lifeboats hold?", ["About 500", "About 1,178", "About 2,200", "Everyone on board"], 1, "Far fewer than the 2,200 people on board."),
 ("Who led the Suffragettes (WSPU)?", ["Millicent Fawcett", "Emmeline Pankhurst", "Emily Davison", "Queen Victoria"], 1, "Fawcett led the peaceful Suffragists."),
 ("What was the Suffragettes' motto?", ["Votes for all", "Deeds not words", "Peace and patience", "Keep calm and carry on"], 1, "They believed action got more attention."),
 ("What happened in 1918?", ["All adults got the vote", "Some women over 30 won the vote", "The Titanic sank", "The WSPU was formed"], 1, "Equal voting rights came in 1928."),
 ("Why didn't the Californian help the Titanic?", ["It was too far away", "Its radio operator had gone to bed", "It sank too", "It had no lifeboats"], 1, "It didn't receive the distress calls."),
],
[("Explain the difference between the Suffragists and the Suffragettes.",
  "The Suffragists (NUWSS), led by Millicent Fawcett, campaigned peacefully with petitions, meetings and marches. The Suffragettes (WSPU), led by Emmeline Pankhurst, used direct action under the motto 'Deeds not words', such as smashing windows and hunger strikes.",
  ["peaceful", "Fawcett", "Pankhurst", "Deeds not words", "direct action", "hunger strikes"], "Compare leader, group and methods.")],
[("Titanic sank", "15 April 1912"), ("Titanic deaths", "About 1,500"), ("Suffragists", "NUWSS, Millicent Fawcett, peaceful"), ("Suffragettes", "WSPU, Emmeline Pankhurst, 'Deeds not words'"),
 ("Cat and Mouse Act", "1913: released hunger strikers, then re-arrested them"), ("Emily Davison", "Died at the 1913 Derby"), ("1918", "Some women over 30 get the vote"), ("1928", "Equal votes for women")]))

R.append(("History", "Causes of the First World War", "History", "guide", "Causes of the First World War: MAIN and Sarajevo",
"The long-term causes (Militarism, Alliances, Imperialism, Nationalism), the assassination of Franz Ferdinand, and how war spread in 1914.",
r"""## Long-term causes: M.A.I.N.
- **Militarism:** countries built up huge armies and navies. Britain and Germany had a **naval race** after Britain launched HMS **Dreadnought** (1906).
- **Alliances:**
  - **Triple Alliance:** Germany, Austria-Hungary, Italy
  - **Triple Entente:** Britain, France, Russia
- **Imperialism:** rivalry over empires and colonies.
- **Nationalism:** strong pride in your nation; Serbs and other Slavs wanted freedom from Austria-Hungary.

## The trigger: Sarajevo, 28 June 1914
**Archduke Franz Ferdinand**, heir to the Austro-Hungarian throne, was shot in **Sarajevo** by **Gavrilo Princip**, a Bosnian Serb linked to the **Black Hand**.

## How it spread (summer 1914)
1. **28 July:** Austria-Hungary declares war on **Serbia**.
2. **Russia** supports Serbia and mobilises.
3. **Germany** declares war on Russia, then France.
4. Germany invades **Belgium** (the Schlieffen Plan) to reach France.
5. **4 August:** **Britain** declares war on Germany, partly to protect Belgium (Treaty of London, 1839).

> **Exam tip:** a judgement question might ask *which cause was most important*. Explain each, link them, then decide.""",
[
 ("What does the A in M.A.I.N. stand for?", ["Assassination", "Alliances", "Army", "Austria"], 1, "Militarism, Alliances, Imperialism, Nationalism."),
 ("Which countries made up the Triple Entente?", ["Germany, Austria-Hungary, Italy", "Britain, France, Russia", "Britain, Germany, Russia", "France, Italy, Serbia"], 1, "The Triple Alliance was Germany, Austria-Hungary and Italy."),
 ("Where was Franz Ferdinand assassinated?", ["Vienna", "Berlin", "Sarajevo", "Belgrade"], 2, "Sarajevo, on 28 June 1914."),
 ("Who shot Franz Ferdinand?", ["Gavrilo Princip", "Kaiser Wilhelm", "Tsar Nicholas", "Winston Churchill"], 0, "A Bosnian Serb linked to the Black Hand."),
 ("Which event brought Britain into the war?", ["The sinking of the Titanic", "Germany's invasion of Belgium", "The Russian Revolution", "The Battle of the Somme"], 1, "Britain declared war on 4 August 1914."),
 ("What was the Dreadnought?", ["A German general", "A powerful British battleship", "A peace treaty", "A trench"], 1, "It started a naval race with Germany."),
],
[("Explain how the alliance system turned a local conflict into a world war.",
  "Austria-Hungary declared war on Serbia after the assassination. Russia supported Serbia, so Germany, Austria-Hungary's ally, declared war on Russia and its ally France. When Germany invaded Belgium, Britain joined, so the alliances pulled all the major powers into one war.",
  ["Serbia", "Russia", "Germany", "France", "Belgium", "Britain", "ally"], "Follow the chain of alliances step by step.")],
[("M.A.I.N.", "Militarism, Alliances, Imperialism, Nationalism"), ("Triple Alliance", "Germany, Austria-Hungary, Italy"), ("Triple Entente", "Britain, France, Russia"),
 ("Franz Ferdinand", "Assassinated in Sarajevo, 28 June 1914"), ("Gavrilo Princip", "The assassin (Black Hand)"), ("Britain declares war", "4 August 1914"), ("Dreadnought", "British battleship that started a naval race")]))

R.append(("History", "Living through the First World War", "History", "guide", "WW1: trenches, propaganda, recruitment and conscription",
"Trench structure and conditions, propaganda posters, voluntary recruitment, conscription, conscientious objectors and the impact of the war.",
r"""## The trenches
- **Lines:** front line → support trench → reserve trench, joined by **communication trenches**.
- **Zig-zag** shape, so an explosion or attacker couldn't hit the whole trench in a straight line.
- **No man's land:** the area between the two sides' trenches.
- **Conditions:** mud, **rats, lice**, the smell, cold, boredom, constant danger. **Trench foot** came from standing in cold, wet mud. **Shell shock** was the mental trauma of war.

## Propaganda and recruitment posters
Posters persuaded men to **volunteer**, using:
- **Patriotism:** *"Your Country Needs You"* (Lord Kitchener)
- **Guilt and shame:** *"Daddy, what did YOU do in the Great War?"*
- **Friendship:** **Pals Battalions**, where friends from the same town could join and serve together

## Voluntary recruitment
At first huge numbers volunteered, with over a million men by early 1915. But numbers fell as news of heavy losses spread.

## Conscription (1916)
The **Military Service Act (1916)** made single men aged 18–41 join up, soon extended to married men.
**Conscientious objectors** refused to fight for moral or religious reasons. They faced **tribunals**; some did non-fighting work (for example as stretcher-bearers), while others were sent to prison.

## Was propaganda successful?
**Yes:** a huge wave of volunteers in 1914–15. **But:** conscription was still needed in 1916, which suggests propaganda alone wasn't enough.

## Impact of WW1
Around **880,000** British soldiers died. Women took on new jobs (for example in munitions factories), the government gained new powers (DORA, rationing), and in 1918 some women won the vote.""",
[
 ("Why were trenches dug in a zig-zag pattern?", ["To make them longer", "So an explosion or attacker couldn't hit the whole line", "To drain water", "To confuse your own soldiers"], 1, "Straight trenches would be easy to fire along."),
 ("What was 'no man's land'?", ["A neutral country", "The area between the two sides' trenches", "A field hospital", "The reserve trench"], 1, "It was deadly to cross."),
 ("What caused trench foot?", ["Rats", "Standing in cold, wet mud for long periods", "Gas attacks", "Poor food"], 1, "Feet could rot and sometimes had to be amputated."),
 ("When was conscription introduced in Britain?", ["1914", "1915", "1916", "1918"], 2, "The Military Service Act of 1916."),
 ("What was a conscientious objector?", ["A deserter", "Someone who refused to fight for moral or religious reasons", "A spy", "An army officer"], 1, "They faced tribunals; some did non-fighting work."),
 ("Which poster used guilt to persuade men?", ["Your Country Needs You", "Daddy, what did YOU do in the Great War?", "Keep Calm and Carry On", "Dig for Victory"], 1, "It imagines a child asking the question after the war."),
],
[("How successful was propaganda in recruiting soldiers? Explain both sides.",
  "It was successful at first: posters like 'Your Country Needs You' and the Pals Battalions helped over a million men volunteer by early 1915. However, volunteers fell as casualties rose, and the government had to bring in conscription in 1916, which shows propaganda alone was not enough.",
  ["volunteer", "million", "posters", "however", "conscription", "1916"], "A judgement answer needs both sides and a conclusion.")],
[("Communication trench", "Joins the front, support and reserve lines"), ("No man's land", "Area between the opposing trenches"), ("Trench foot", "Caused by standing in cold, wet mud"),
 ("Your Country Needs You", "Kitchener's famous recruitment poster"), ("Pals Battalions", "Friends from one town serving together"), ("Military Service Act", "1916: conscription"),
 ("Conscientious objector", "Refused to fight for moral or religious reasons"), ("British military deaths", "About 880,000")]))
