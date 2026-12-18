/*
 * Question data for the free SPI ultrasound physics practice quiz.
 *
 * Each question:
 *   id       unique string, never reuse (progress in localStorage is keyed by it)
 *   n        problem number in the full guide ("SPI Physics, Explained")
 *   topic    one of TOPICS below
 *   q        question text (trusted HTML)
 *   options  exactly 4 unique strings (trusted HTML)
 *   answer   index (0-3) of the one correct option
 *   explain  worked explanation shown after answering (trusted HTML)
 *
 * All questions are original. Unless stated, "soft tissue" means
 * 1540 m/s (1.54 mm/µs) and 0.5 dB/cm/MHz.
 *
 * After editing, run:  node test/questions.test.js  &&  node tools/build-jsonld.js
 */
(function (root) {
  'use strict';

  // Stacked fraction. The " / " is visually hidden but kept for screen
  // readers and for plain-text extraction.
  function F(num, den) {
    return '<span class="frac"><span class="num">' + num +
      '</span><span class="sl"> / </span><span class="den">' + den + '</span></span>';
  }

  var W = 'Waves and pulses';
  var A = 'Attenuation and decibels';
  var R = 'Reflection and refraction';
  var T = 'Transducers and the beam';
  var I = 'Instrumentation';
  var D = 'Doppler and hemodynamics';
  var X = 'Artifacts';
  var S = 'Safety and QA';

  var TOPICS = [W, A, R, T, I, D, X, S];

  var QUESTIONS = [
    /* ---------- Waves and pulses ---------- */
    {
      id: 'w01', n: 1, topic: W,
      q: 'What is the wavelength of a 5 MHz wave in soft tissue?',
      options: ['3.1 mm', '0.31 mm', '0.154 mm', '7.7 mm'],
      answer: 1,
      explain: '<p>Wavelength is speed divided by frequency: λ = ' + F('c', 'f') + '. In soft tissue the shortcut is λ (mm) = ' + F('1.54', 'f (MHz)') + '.</p>' +
        '<p>λ = ' + F('1.54', '5') + ' = 0.308 mm ≈ <strong>0.31 mm</strong>.</p>' +
        '<p>0.154 mm is the wavelength at 10 MHz, and 7.7 comes from multiplying 1.54 by 5 instead of dividing.</p>'
    },
    {
      id: 'w02', n: 2, topic: W,
      q: 'An echo returns 65 µs after the pulse leaves the transducer. How deep is the reflector in soft tissue?',
      options: ['10 cm', '6.5 cm', '5 cm', '2.5 cm'],
      answer: 2,
      explain: '<p>Range equation: d = ' + F('c × t', '2') + '. The 2 is there because the measured time covers the trip down <em>and</em> back.</p>' +
        '<p>In soft tissue that works out to 13 µs of round-trip time per centimeter of depth, so d = ' + F('65', '13') + ' = <strong>5 cm</strong>.</p>' +
        '<p>10 cm is the total distance the sound traveled, which is the answer you get if you forget to halve.</p>'
    },
    {
      id: 'w03', n: 3, topic: W,
      q: 'Imaging depth is set to 12 cm. What are the maximum PRF and the pulse repetition period (PRP)?',
      options: [
        'PRF ≈ 12.8 kHz, PRP ≈ 78 µs',
        'PRF ≈ 6.4 kHz, PRP ≈ 156 µs',
        'PRF ≈ 6.4 kHz, PRP ≈ 78 µs',
        'PRF ≈ 3.2 kHz, PRP ≈ 312 µs'
      ],
      answer: 1,
      explain: '<p>The system must wait for the deepest echo before sending the next pulse. At 13 µs per cm, PRP = 13 × 12 = <strong>156 µs</strong>.</p>' +
        '<p>PRF is the reciprocal: PRF = ' + F('1', '156 µs') + ' ≈ <strong>6.4 kHz</strong> (shortcut: PRF in kHz = ' + F('77', 'depth in cm') + ').</p>' +
        '<p>78 µs and 12.8 kHz use the one-way time only, which would cut off the returning echoes.</p>'
    },
    {
      id: 'w04', n: 4, topic: W,
      q: 'A 5 MHz pulse contains 3 cycles. What are its spatial pulse length (SPL) and axial resolution in soft tissue?',
      options: [
        'SPL ≈ 0.92 mm, axial resolution ≈ 0.46 mm',
        'SPL ≈ 0.92 mm, axial resolution ≈ 1.85 mm',
        'SPL ≈ 0.31 mm, axial resolution ≈ 0.15 mm',
        'SPL ≈ 0.60 mm, axial resolution ≈ 0.30 mm'
      ],
      answer: 0,
      explain: '<p>λ = ' + F('1.54', '5') + ' = 0.308 mm. SPL = number of cycles × λ = 3 × 0.308 ≈ <strong>0.92 mm</strong>.</p>' +
        '<p>Axial resolution = ' + F('SPL', '2') + ' ≈ <strong>0.46 mm</strong>. It is half the pulse length because the echo from the deeper reflector makes a round trip across the gap.</p>' +
        '<p>0.31 mm ignores the number of cycles; 0.60 is the pulse duration in µs (3 × 0.2 µs), not a length.</p>'
    },
    {
      id: 'w37', n: 37, topic: W,
      q: 'A 5 MHz wave passes from soft tissue into bone, where the speed of sound is 4080 m/s. What happens to its frequency and wavelength?',
      options: [
        'Frequency rises to about 13 MHz; wavelength stays 0.31 mm',
        'Frequency stays 5 MHz; wavelength stays 0.31 mm',
        'Frequency stays 5 MHz; wavelength shortens to about 0.12 mm',
        'Frequency stays 5 MHz; wavelength lengthens to about 0.82 mm'
      ],
      answer: 3,
      explain: '<p>Frequency is set by the source and does not change when the wave enters a new medium. Speed is set by the medium, and wavelength depends on both: λ = ' + F('c', 'f') + '.</p>' +
        '<p>In bone, λ = ' + F('4.08 mm/µs', '5 MHz') + ' ≈ <strong>0.82 mm</strong>, up from 0.31 mm in soft tissue. Faster medium, longer wavelength.</p>'
    },
    {
      id: 'w41', n: 41, topic: W,
      q: 'The PRF is 4 kHz. What is the PRP, and what is the deepest reflector that can be imaged without range ambiguity?',
      options: [
        'PRP = 250 µs; about 38 cm',
        'PRP = 400 µs; about 31 cm',
        'PRP = 250 µs; about 19 cm',
        'PRP = 25 µs; about 1.9 cm'
      ],
      answer: 2,
      explain: '<p>PRP = ' + F('1', 'PRF') + ' = ' + F('1', '4000 Hz') + ' = 0.00025 s = <strong>250 µs</strong>.</p>' +
        '<p>Every centimeter of depth needs 13 µs of listening time, so the deepest unambiguous depth is ' + F('250', '13') + ' ≈ <strong>19 cm</strong>.</p>' +
        '<p>38 cm is the round-trip path length, not the depth.</p>'
    },
    {
      id: 'w46', n: 46, topic: W,
      q: 'The sonographer increases the imaging depth. Which pulse parameters change?',
      options: [
        'Pulse duration and spatial pulse length',
        'PRP, PRF and duty factor',
        'Frequency and wavelength',
        'Pulse duration, period and PRF'
      ],
      answer: 1,
      explain: '<p>A deeper image means a longer wait for echoes, so <strong>PRP</strong> gets longer, <strong>PRF</strong> falls, and <strong>duty factor</strong> (' + F('PD', 'PRP') + ') falls.</p>' +
        '<p>The pulse itself is untouched: pulse duration, spatial pulse length, period, frequency and wavelength are the same at any depth setting.</p>'
    },

    /* ---------- Attenuation and decibels ---------- */
    {
      id: 'a06', n: 6, topic: A,
      q: 'A 4 MHz beam images a reflector 6 cm deep in soft tissue. What is the round-trip attenuation?',
      options: ['12 dB', '24 dB', '48 dB', '3 dB'],
      answer: 1,
      explain: '<p>Attenuation (dB) = coefficient × path length. In soft tissue the coefficient is 0.5 dB/cm per MHz, so at 4 MHz it is 2 dB/cm.</p>' +
        '<p>Round trip to 6 cm is a 12 cm path: 2 dB/cm × 12 cm = <strong>24 dB</strong>.</p>' +
        '<p>12 dB is the one-way loss. Read the question for "round trip" versus "one way".</p>'
    },
    {
      id: 'a07', n: 7, topic: A,
      q: 'Intensity falls to 1/8 of its original value. What is the change in decibels?',
      options: ['−8 dB', '−3 dB', '−9 dB', '−18 dB'],
      answer: 2,
      explain: '<p>Each halving of intensity is −3 dB. ' + F('1', '8') + ' = ' + F('1', '2') + ' × ' + F('1', '2') + ' × ' + F('1', '2') + ', which is three halvings: 3 × (−3 dB) = <strong>−9 dB</strong>.</p>' +
        '<p>Check with the definition: 10 × log<sub>10</sub>(0.125) = −9.03 dB.</p>' +
        '<p>−18 dB would be right if the <em>amplitude</em> fell to 1/8, because intensity goes as amplitude squared.</p>'
    },
    {
      id: 'a52', n: 52, topic: A,
      q: 'What intensity factor corresponds to −13 dB?',
      options: ['1/13', '1/20', '1/30', '1/130'],
      answer: 1,
      explain: '<p>Decibels add where intensity ratios multiply. Split −13 dB into −10 dB and −3 dB.</p>' +
        '<p>−10 dB is ' + F('1', '10') + ' and −3 dB is ' + F('1', '2') + ', so the factor is ' + F('1', '10') + ' × ' + F('1', '2') + ' = <strong>' + F('1', '20') + '</strong>.</p>'
    },
    {
      id: 'a53', n: 53, topic: A,
      q: 'A 3 MHz beam loses 18 dB traveling one way through soft tissue. How far did it travel?',
      options: ['6 cm', '27 cm', '36 cm', '12 cm'],
      answer: 3,
      explain: '<p>Attenuation coefficient at 3 MHz = 0.5 × 3 = 1.5 dB/cm.</p>' +
        '<p>Distance = ' + F('total attenuation', 'coefficient') + ' = ' + F('18 dB', '1.5 dB/cm') + ' = <strong>12 cm</strong>.</p>'
    },
    {
      id: 'a54', n: 54, topic: A,
      q: 'What is the half-value layer (HVL) in soft tissue at 2 MHz, and how much intensity remains after two HVLs?',
      options: [
        'HVL = 3 cm; 25% remains',
        'HVL = 3 cm; none remains',
        'HVL = 6 cm; 25% remains',
        'HVL = 1.5 cm; 50% remains'
      ],
      answer: 0,
      explain: '<p>The half-value layer is the thickness that costs 3 dB (half the intensity). At 2 MHz the coefficient is 1 dB/cm, so HVL = ' + F('3 dB', '1 dB/cm') + ' = <strong>3 cm</strong> (shortcut: HVL in cm = ' + F('6', 'f in MHz') + ').</p>' +
        '<p>Each HVL halves what is left: ' + F('1', '2') + ' × ' + F('1', '2') + ' = <strong>25%</strong>. Two halvings never reach zero.</p>'
    },

    /* ---------- Reflection and refraction ---------- */
    {
      id: 'r09', n: 9, topic: R,
      q: 'Sound strikes a boundary at normal incidence, going from Z<sub>1</sub> = 1.5 MRayl into Z<sub>2</sub> = 2.0 MRayl. What fraction of the intensity is reflected and what fraction is transmitted?',
      options: [
        'About 14% reflected, 86% transmitted',
        'About 25% reflected, 75% transmitted',
        'About 2% reflected, 98% transmitted',
        'About 0.2% reflected, 99.8% transmitted'
      ],
      answer: 2,
      explain: '<p>Intensity reflection coefficient: IRC = (' + F('Z<sub>2</sub> − Z<sub>1</sub>', 'Z<sub>2</sub> + Z<sub>1</sub>') + ')<sup>2</sup> = (' + F('0.5', '3.5') + ')<sup>2</sup> = 0.143<sup>2</sup> ≈ 0.020, or <strong>2%</strong>.</p>' +
        '<p>Energy is conserved, so the transmitted fraction is 1 − 0.02 = <strong>98%</strong>.</p>' +
        '<p>14% is what you get if you forget to square.</p>'
    },
    {
      id: 'r10', n: 10, topic: R,
      q: 'Why is coupling gel required between the transducer and the skin?',
      options: [
        'Gel has a much higher speed of sound, which shortens the wavelength and improves resolution',
        'Gel acts as an acoustic lens that focuses the beam',
        'Gel lowers the operating frequency so the beam penetrates deeper',
        'Without it a thin layer of air remains, and a tissue–air boundary reflects about 99.9% of the intensity'
      ],
      answer: 3,
      explain: '<p>Reflection depends on the impedance mismatch. Tissue is about 1.6 MRayl and air about 0.0004 MRayl:</p>' +
        '<p>IRC = (' + F('1.6 − 0.0004', '1.6 + 0.0004') + ')<sup>2</sup> ≈ 0.999.</p>' +
        '<p>So about <strong>99.9%</strong> reflects at an air gap and almost nothing enters the patient. Gel replaces the air with something close to tissue impedance.</p>'
    },
    {
      id: 'r11', n: 11, topic: R,
      q: 'A beam travels from soft tissue (1540 m/s) into fat (1450 m/s) with a 30° angle of incidence. What is the transmission angle?',
      options: ['32.1°', '30°', '28.1°', '15°'],
      answer: 2,
      explain: '<p>Snell\'s law: ' + F('sin θ<sub>t</sub>', 'sin θ<sub>i</sub>') + ' = ' + F('c<sub>2</sub>', 'c<sub>1</sub>') + '.</p>' +
        '<p>sin θ<sub>t</sub> = sin 30° × ' + F('1450', '1540') + ' = 0.5 × 0.9416 = 0.4708, so θ<sub>t</sub> ≈ <strong>28.1°</strong>.</p>' +
        '<p>Fat is the slower medium, so the beam bends toward the normal (a smaller angle). 32.1° has the speeds upside down.</p>'
    },
    {
      id: 'r66', n: 66, topic: R,
      q: 'Which two conditions are both required for refraction to occur?',
      options: [
        'Normal incidence and different impedances',
        'Oblique incidence and different propagation speeds',
        'Oblique incidence and different impedances',
        'Normal incidence and different propagation speeds'
      ],
      answer: 1,
      explain: '<p>Refraction is a change in direction on transmission. It needs <strong>oblique incidence</strong> and <strong>different propagation speeds</strong> in the two media (Snell\'s law).</p>' +
        '<p>Impedance mismatch governs how much <em>reflects</em>, not whether the transmitted beam bends. Two media can differ in impedance and still share the same speed, in which case there is no refraction.</p>'
    },

    /* ---------- Transducers and the beam ---------- */
    {
      id: 't12', n: 12, topic: T,
      q: 'An unfocused disc transducer 10 mm in diameter operates at 5 MHz. What is the near zone length in soft tissue?',
      options: ['About 0.81 cm', 'About 4.1 cm', 'About 8.1 cm', 'About 32 cm'],
      answer: 2,
      explain: '<p>Near zone length: NZL = ' + F('D<sup>2</sup>', '4λ') + ', with D the aperture diameter.</p>' +
        '<p>λ = ' + F('1.54', '5') + ' = 0.308 mm. NZL = ' + F('(10 mm)<sup>2</sup>', '4 × 0.308 mm') + ' = ' + F('100', '1.232') + ' ≈ 81 mm = <strong>8.1 cm</strong>.</p>' +
        '<p>Keep D and λ in the same units (mm here) and convert at the end.</p>'
    },
    {
      id: 't13', n: 13, topic: T,
      q: 'The speed of sound in a PZT element is 4.0 mm/µs and the element is 0.4 mm thick. What is its resonant frequency?',
      options: ['10 MHz', '5 MHz', '2.5 MHz', '1.6 MHz'],
      answer: 1,
      explain: '<p>A pulsed element resonates when its thickness is half a wavelength: f<sub>0</sub> = ' + F('c<sub>PZT</sub>', '2 × thickness') + '.</p>' +
        '<p>f<sub>0</sub> = ' + F('4.0 mm/µs', '2 × 0.4 mm') + ' = ' + F('4.0', '0.8') + ' = <strong>5 MHz</strong>.</p>' +
        '<p>10 MHz forgets the factor of 2. Thinner element, higher frequency.</p>'
    },
    {
      id: 't23', n: 23, topic: T,
      q: 'What is the ideal matching-layer impedance between PZT (30 MRayl) and tissue (1.5 MRayl)?',
      options: ['About 15.8 MRayl', 'About 28.5 MRayl', 'About 45 MRayl', 'About 6.7 MRayl'],
      answer: 3,
      explain: '<p>The ideal single matching layer has the geometric mean of the two impedances, not the arithmetic average:</p>' +
        '<p>Z<sub>ML</sub> = √(Z<sub>PZT</sub> × Z<sub>tissue</sub>) = √(30 × 1.5) = √45 ≈ <strong>6.7 MRayl</strong>.</p>' +
        '<p>Its thickness is one quarter of the wavelength in the layer. 15.8 is the plain average.</p>'
    },
    {
      id: 't70', n: 70, topic: T,
      q: 'The backing (damping) material is removed from a pulsed transducer. What happens?',
      options: [
        'Pulse shortens, axial resolution improves, bandwidth widens, Q falls, sensitivity falls',
        'Pulse lengthens, axial resolution worsens, bandwidth widens, Q falls, sensitivity rises',
        'Pulse lengthens, axial resolution worsens, bandwidth narrows, Q rises, sensitivity rises',
        'Pulse lengthens, axial resolution improves, bandwidth narrows, Q rises, sensitivity falls'
      ],
      answer: 2,
      explain: '<p>Backing material stops the element ringing. Without it the element rings longer, so the <strong>pulse is longer</strong> and <strong>axial resolution is worse</strong>.</p>' +
        '<p>A long pulse contains a narrow range of frequencies, so <strong>bandwidth narrows</strong> and Q (' + F('f<sub>0</sub>', 'bandwidth') + ') <strong>rises</strong>. With nothing absorbing energy, <strong>sensitivity rises</strong>.</p>' +
        '<p>The first option describes <em>adding</em> backing.</p>'
    },
    {
      id: 't45', n: 45, topic: T,
      q: 'The spatial pulse length is 0.8 mm. Two reflectors lie 0.3 mm apart along the beam axis. Are they displayed as separate echoes?',
      options: [
        'Yes, because 0.3 mm is less than the 0.8 mm pulse length',
        'No: axial resolution is SPL/2 = 0.4 mm, which is larger than the 0.3 mm gap',
        'Yes: axial resolution is SPL/4 = 0.2 mm, which is smaller than the gap',
        'It cannot be determined without knowing the beam width'
      ],
      answer: 1,
      explain: '<p>Axial resolution = ' + F('SPL', '2') + ' = ' + F('0.8', '2') + ' = 0.4 mm. That is the smallest separation along the beam that still gives two echoes.</p>' +
        '<p>The reflectors are only 0.3 mm apart, closer than 0.4 mm, so their echoes overlap and they appear as <strong>one</strong>.</p>' +
        '<p>Beam width matters for lateral resolution (side by side), not for reflectors stacked along the beam.</p>'
    },
    {
      id: 't78', n: 78, topic: T,
      q: 'The aperture diameter of an unfocused transducer doubles while the frequency stays the same. What happens to the near zone length?',
      options: ['It doubles', 'It halves', 'It quadruples', 'It is unchanged'],
      answer: 2,
      explain: '<p>NZL = ' + F('D<sup>2</sup>', '4λ') + '. The diameter is squared, so doubling D multiplies the near zone length by 2<sup>2</sup> = <strong>4</strong>.</p>' +
        '<p>Doubling the frequency instead would only double it, because NZL is proportional to ' + F('1', 'λ') + '.</p>'
    },

    /* ---------- Instrumentation ---------- */
    {
      id: 'i83', n: 83, topic: I,
      q: 'The entire image is too dark at every depth. What should you adjust first, and why?',
      options: [
        'Output power, because it improves the signal-to-noise ratio',
        'Receiver gain, because it brightens the image without increasing patient exposure',
        'Only the deepest TGC sliders, because attenuation is greatest at depth',
        'Dynamic range, because more compression makes every echo brighter'
      ],
      answer: 1,
      explain: '<p><strong>Receiver gain first.</strong> Gain amplifies the echoes after they return, so the patient receives no extra acoustic energy. That follows ALARA (as low as reasonably achievable).</p>' +
        '<p>Raise output power only if the image is still limited by noise, because output power does increase exposure. TGC is for brightness that varies with depth, not a uniformly dark image.</p>'
    },
    {
      id: 'i86', n: 86, topic: I,
      q: 'What is the difference between write zoom and read zoom?',
      options: [
        'Write zoom rescans the selected region and acquires more pixels for it; read zoom only enlarges pixels already stored',
        'Read zoom rescans the selected region and acquires more pixels for it; write zoom only enlarges pixels already stored',
        'Write zoom increases output power; read zoom increases receiver gain',
        'They are the same function under two manufacturers\' names'
      ],
      answer: 0,
      explain: '<p><strong>Write zoom</strong> is preprocessing: the system rescans just the region of interest and writes new, finer data into memory, so real detail improves.</p>' +
        '<p><strong>Read zoom</strong> is postprocessing: it reads the stored image and magnifies it. The pixels get bigger but no new information is added.</p>'
    },
    {
      id: 'i16', n: 16, topic: I,
      q: 'Imaging depth is 10 cm with 128 lines per frame and 1 focal zone. What is the maximum frame rate, and what happens with 2 focal zones?',
      options: [
        'About 60 Hz, rising to about 120 Hz',
        'About 30 Hz, falling to about 15 Hz',
        'About 600 Hz, falling to about 300 Hz',
        'About 60 Hz, falling to about 30 Hz'
      ],
      answer: 3,
      explain: '<p>Frame rate = ' + F('77,000', 'depth (cm) × lines × focal zones') + ' = ' + F('77,000', '10 × 128 × 1') + ' ≈ <strong>60 Hz</strong>.</p>' +
        '<p>Each focal zone needs its own pulse on every line, so 2 focal zones doubles the pulses per frame and halves the frame rate to about <strong>30 Hz</strong>.</p>' +
        '<p>The 77,000 is the maximum PRF in Hz for 1 cm of depth.</p>'
    },

    /* ---------- Doppler and hemodynamics ---------- */
    {
      id: 'd14', n: 14, topic: D,
      q: 'The transmit frequency is 4 MHz, blood velocity is 50 cm/s and the Doppler angle is 60°. What is the Doppler shift?',
      options: ['About 2.6 kHz', 'About 0.65 kHz', 'About 1.3 kHz', 'About 130 kHz'],
      answer: 2,
      explain: '<p>Δf = ' + F('2 × f<sub>0</sub> × v × cos θ', 'c') + '. Convert first: v = 0.5 m/s, cos 60° = 0.5.</p>' +
        '<p>Δf = ' + F('2 × 4,000,000 × 0.5 × 0.5', '1540') + ' = ' + F('2,000,000', '1540') + ' ≈ 1300 Hz = <strong>1.3 kHz</strong>.</p>' +
        '<p>2.6 kHz leaves out cos θ, 0.65 kHz leaves out the 2, and 130 kHz uses cm/s without converting.</p>'
    },
    {
      id: 'd15', n: 15, topic: D,
      q: 'PW Doppler is used at 3 MHz with a PRF of 5 kHz and a 0° angle. What are the Nyquist limit and the highest velocity measurable without aliasing?',
      options: [
        '2.5 kHz; about 64 cm/s',
        '5 kHz; about 128 cm/s',
        '2.5 kHz; about 128 cm/s',
        '10 kHz; about 257 cm/s'
      ],
      answer: 0,
      explain: '<p>Nyquist limit = ' + F('PRF', '2') + ' = ' + F('5 kHz', '2') + ' = <strong>2.5 kHz</strong>.</p>' +
        '<p>Rearrange the Doppler equation for the velocity that gives that shift (cos 0° = 1): v = ' + F('Δf × c', '2 × f<sub>0</sub>') + ' = ' + F('2500 × 1540', '2 × 3,000,000') + ' ≈ 0.64 m/s = <strong>64 cm/s</strong>.</p>'
    },
    {
      id: 'd91', n: 91, topic: D,
      q: 'A 2 kHz Doppler shift is measured at 2.5 MHz with a 45° Doppler angle. What is the blood velocity?',
      options: ['About 0.44 m/s', 'About 0.62 m/s', 'About 1.74 m/s', 'About 0.87 m/s'],
      answer: 3,
      explain: '<p>v = ' + F('Δf × c', '2 × f<sub>0</sub> × cos θ') + ', with cos 45° = 0.707.</p>' +
        '<p>v = ' + F('2000 × 1540', '2 × 2,500,000 × 0.707') + ' = ' + F('3,080,000', '3,535,000') + ' ≈ <strong>0.87 m/s</strong> (87 cm/s).</p>' +
        '<p>0.62 m/s ignores the angle; 0.44 m/s multiplies by cos θ instead of dividing.</p>'
    },
    {
      id: 'd92', n: 92, topic: D,
      q: 'The true Doppler angle is 60°, but 70° is entered for angle correction. How is the displayed velocity affected?',
      options: [
        'About 32% too low',
        'About 46% too high',
        'About 17% too high',
        'It is unaffected, because the measured Doppler shift did not change'
      ],
      answer: 1,
      explain: '<p>The machine computes v = ' + F('Δf × c', '2 × f<sub>0</sub> × cos θ') + ' using the angle you enter. Entering 70° divides by cos 70° = 0.342 instead of cos 60° = 0.5.</p>' +
        '<p>Displayed ÷ true = ' + F('cos 60°', 'cos 70°') + ' = ' + F('0.5', '0.342') + ' ≈ 1.46, so the velocity reads about <strong>46% too high</strong>.</p>' +
        '<p>This is why small angle errors matter more at large angles, and why the usual advice is to keep the angle at 60° or less.</p>'
    },
    {
      id: 'd93', n: 93, topic: D,
      q: 'A Doppler shift of 4 kHz is sampled with a PRF of 6 kHz. Does it alias, and what would help?',
      options: [
        'No: the shift is below the PRF, so it is displayed correctly',
        'Yes: the Nyquist limit is 3 kHz, and raising the transmit frequency would fix it',
        'Yes: the Nyquist limit is 3 kHz, and raising the scale (PRF), shifting the baseline or lowering the transmit frequency would help',
        'No: aliasing only happens with continuous-wave Doppler'
      ],
      answer: 2,
      explain: '<p>Nyquist limit = ' + F('PRF', '2') + ' = 3 kHz. The 4 kHz shift is above it, so <strong>yes, it aliases</strong>.</p>' +
        '<p>Fixes: raise the scale (PRF), shift the baseline, lower the transmit frequency (a lower f<sub>0</sub> gives a smaller shift for the same velocity), use a shallower window that allows a higher PRF, or switch to CW.</p>' +
        '<p>Raising the transmit frequency makes the shift larger and the aliasing worse. CW is the mode that cannot alias.</p>'
    },
    {
      id: 'd98', n: 98, topic: D,
      q: 'At a stenosis the cross-sectional area falls to 1/4 of normal. The proximal velocity is 30 cm/s. What is the velocity within the stenosis?',
      options: ['7.5 cm/s', '60 cm/s', '120 cm/s', '480 cm/s'],
      answer: 2,
      explain: '<p>Continuity: volume flow Q = area × velocity is the same at every point along the vessel.</p>' +
        '<p>If the area drops to ' + F('1', '4') + ', the velocity must rise 4 times: 30 × 4 = <strong>120 cm/s</strong>.</p>'
    },
    {
      id: 'd108', n: 108, topic: D,
      q: 'Peak systolic velocity is 100 cm/s and end-diastolic velocity is 30 cm/s. What is the resistive index (RI)?',
      options: ['0.30', '0.43', '1.40', '0.70'],
      answer: 3,
      explain: '<p>RI = ' + F('PSV − EDV', 'PSV') + ' = ' + F('100 − 30', '100') + ' = <strong>0.70</strong>.</p>' +
        '<p>RI has no units and runs from 0 to 1 when diastolic flow is forward. Dividing by the time-averaged mean velocity instead of PSV gives the pulsatility index, a different quantity.</p>'
    },
    {
      id: 'd121', n: 121, topic: D,
      q: 'A vessel examined at 4 MHz is re-examined at 2 MHz, with the same angle and the same blood flow. What happens to the Doppler shift and to the measured velocity?',
      options: [
        'The shift halves; the measured velocity is unchanged',
        'The shift halves; the measured velocity halves',
        'The shift doubles; the measured velocity is unchanged',
        'The shift is unchanged; the measured velocity doubles'
      ],
      answer: 0,
      explain: '<p>The Doppler shift is proportional to transmit frequency, so halving f<sub>0</sub> <strong>halves the shift</strong>.</p>' +
        '<p>The <strong>velocity is unchanged</strong>. It is a property of the blood, and the machine divides the smaller shift by the smaller f<sub>0</sub> to get the same answer.</p>' +
        '<p>This is why lowering the transmit frequency is a fix for aliasing: same velocity, smaller shift.</p>'
    },

    /* ---------- Artifacts ---------- */
    {
      id: 'x25', n: 25, topic: X,
      q: 'A reflector is truly 5 cm deep in a medium where the speed of sound is 1440 m/s. At what depth does the system display it?',
      options: [
        'About 4.7 cm (too shallow)',
        '5.0 cm (correct)',
        'About 5.35 cm (too deep)',
        'About 10.7 cm (too deep)'
      ],
      answer: 2,
      explain: '<p>The real round-trip time is t = ' + F('2 × 0.05 m', '1440 m/s') + ' ≈ 69.4 µs.</p>' +
        '<p>The machine assumes 1540 m/s, so it displays d = ' + F('1540 × 69.4 µs', '2') + ' ≈ <strong>5.35 cm</strong>.</p>' +
        '<p>Sound was slower than assumed, the echo arrived late, and a late echo is drawn <strong>too deep</strong>. Shortcut: displayed depth = true depth × ' + F('1540', 'actual speed') + '.</p>'
    },
    {
      id: 'x26', n: 26, topic: X,
      q: 'Two strong parallel reflectors lie 1.5 cm apart. How are the reverberation echoes spaced on the display?',
      options: [
        'Every 0.75 cm',
        'Every 1.5 cm',
        'Every 3 cm',
        'At irregular, steadily increasing intervals'
      ],
      answer: 1,
      explain: '<p>Each extra bounce between the reflectors adds one more round trip of 1.5 cm down and 1.5 cm back. That extra 3 cm of travel is displayed as 1.5 cm of extra depth.</p>' +
        '<p>So the false echoes sit at equal intervals of <strong>1.5 cm</strong>, the same as the reflector separation, each one fainter than the last.</p>'
    },
    {
      id: 'x101', n: 101, topic: X,
      q: 'A strong specular reflector lies at 6 cm and a real object sits at 4 cm. Where does the mirror-image artifact of the object appear?',
      options: ['2 cm', '6 cm', '10 cm', '8 cm'],
      answer: 3,
      explain: '<p>A mirror image is drawn as far behind the mirror as the real object is in front of it.</p>' +
        '<p>The object is 6 − 4 = 2 cm above the reflector, so the copy appears 2 cm below it: 6 + 2 = <strong>8 cm</strong>.</p>' +
        '<p>The redirected path is longer, the echo returns late, and the system places it deeper along the original beam line.</p>'
    },
    {
      id: 'x30', n: 30, topic: X,
      q: 'A bright band appears deep to a simple cyst. Which artifact is this, and which assumption does it violate?',
      options: [
        'Acoustic shadowing; the assumption that sound travels in a straight line',
        'Posterior acoustic enhancement; the assumption that attenuation is the same everywhere',
        'Mirror image; the assumption that each echo comes from a single reflection',
        'Speed (range) error; the assumption that sound travels at 1540 m/s'
      ],
      answer: 1,
      explain: '<p><strong>Posterior acoustic enhancement.</strong> TGC is set for the attenuation of tissue. Fluid attenuates much less, so the beam arrives beneath the cyst stronger than expected and the echoes there are over-compensated.</p>' +
        '<p>The violated assumption is uniform attenuation. Shadowing is the opposite case: a strongly attenuating structure leaves a dark band.</p>'
    },

    /* ---------- Safety and QA ---------- */
    {
      id: 's17', n: 17, topic: S,
      q: 'The derated peak negative (rarefactional) pressure is 2.0 MPa at 4 MHz. What is the mechanical index (MI)?',
      options: ['0.5', '1.0', '4.0', '8.0'],
      answer: 1,
      explain: '<p>MI = ' + F('peak negative pressure (MPa)', '√ frequency (MHz)') + ' = ' + F('2.0', '√4') + ' = ' + F('2.0', '2') + ' = <strong>1.0</strong>.</p>' +
        '<p>Note the square root. Dividing by the frequency itself gives 0.5. MI rises with higher negative pressure and with <em>lower</em> frequency.</p>'
    },
    {
      id: 's103', n: 103, topic: S,
      q: 'A test produces 45 true positives, 5 false negatives, 40 true negatives and 10 false positives. What are its sensitivity and specificity?',
      options: [
        'Sensitivity 80%, specificity 90%',
        'Sensitivity 82%, specificity 89%',
        'Sensitivity 90%, specificity 80%',
        'Sensitivity 85%, specificity 85%'
      ],
      answer: 2,
      explain: '<p>Sensitivity looks only at people who have the disease: ' + F('TP', 'TP + FN') + ' = ' + F('45', '45 + 5') + ' = <strong>90%</strong>.</p>' +
        '<p>Specificity looks only at people who do not: ' + F('TN', 'TN + FP') + ' = ' + F('40', '40 + 10') + ' = <strong>80%</strong>.</p>' +
        '<p>82% and 89% are the positive and negative predictive values; 85% is the overall accuracy.</p>'
    },
    {
      id: 's135', n: 135, topic: S,
      q: 'What level of reprocessing does an endocavity probe (for example, a transvaginal probe) need between patients?',
      options: [
        'Low-level disinfection, provided a probe cover was used',
        'High-level disinfection after every use, even when a probe cover was used',
        'Wiping off the gel is enough if the cover stayed intact',
        'Heat sterilization in an autoclave'
      ],
      answer: 1,
      explain: '<p>Probes that contact mucous membranes need <strong>high-level disinfection after every use</strong>, and a cover is used as well. The cover does not replace disinfection, because covers can leak or tear without being noticed.</p>' +
        '<p>Heat sterilization is never an option: heating the element past its Curie temperature destroys its piezoelectric properties.</p>'
    }
  ];

  var data = { TOPICS: TOPICS, QUESTIONS: QUESTIONS };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = data;
  } else {
    root.SPI_QUIZ_DATA = data;
  }
})(typeof window !== 'undefined' ? window : this);
