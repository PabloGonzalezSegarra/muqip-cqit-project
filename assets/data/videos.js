/**
 * Website content: the reviewed videos, in the order the route follows, and
 * the errors found in each one. To add a video, append an object to this
 * list; to remove one, delete its object. Nothing else needs to change.
 *
 * Each video:
 *   youtubeId   YouTube video id (required; also the page anchor, e.g. index.html#iZ5I_P4XUWQ)
 *   title       full title shown above the player (required)
 *   shortTitle  label of the video tab (optional, defaults to the title)
 *   language    "ES" or "EN" (optional)
 *   duration    length in seconds (optional; draws the timeline before YouTube loads)
 *   poster      image shown before playback (optional; defaults to YouTube's thumbnail)
 *   errors      list of errors (required; any order, the page sorts them by start)
 *
 * Each error:
 *   number      error number (optional; stable id used in links like #<youtubeId>/<number>)
 *   severity    "core" (serious), "inac" (inaccurate) or "minor" (required)
 *   start, end  interval in seconds where the claim is made, approximate (required)
 *   claim       what the video says (required)
 *   correction  what is wrong and the correct explanation (required)
 *               claim and correction accept LaTeX: $...$ inline, $$...$$ as a block.
 *               In this file every backslash is written twice: "$\\hbar/2$".
 *   sources     bibliographic references (optional); "doi:", "arXiv:" and bare URLs become links
 *
 * Template for a new video:
 *   {
 *     "youtubeId": "XXXXXXXXXXX",
 *     "title": "Título del vídeo",
 *     "errors": [
 *       { "severity": "core", "start": 75, "end": 90,
 *         "claim": "Lo que dice el vídeo.", "correction": "Lo que pasa en realidad.",
 *         "sources": ["Autor (año). Título. doi:..."] }
 *     ]
 *   }
 */
window.App = window.App || {};
window.App.VIDEOS = [
  {
    "youtubeId": "cqefo5DwA2I",
    "title": "Michio Kaku: computación cuántica y chatbots",
    "shortTitle": "Kaku y Rogan",
    "language": "EN",
    "duration": 833,
    "poster": "assets/img/cqefo5DwA2I.jpg",
    "errors": [
      {
        "number": 1,
        "severity": "core",
        "start": 76,
        "end": 96,
        "claim": "Kaku: la computación cuántica «es una cuestión de hardware que aumenta tu capacidad de hacer mucho más que un ordenador digital»; chatbots + cuántica = «cuidado».",
        "correction": "Los ordenadores cuánticos solo tienen ventaja en problemas concretos como factorización (Shor), simular sistemas cuánticos y búsqueda (Grover). Cargar grandes cantidades de bits cuánticos es uno de los casos donde los ordenadores cuánticos tienen más problemas",
        "sources": [
          "Shor, P. W. (1997). Polynomial-time algorithms for prime factorization and discrete logarithms on a quantum computer. SIAM J. Comput. 26, 1484. arXiv:quant-ph/9508027",
          "Grover, L. K. (1996). A fast quantum mechanical algorithm for database search. Proc. 28th ACM STOC, 212–219. arXiv:quant-ph/9605043",
          "Preskill, J. (2018). Quantum computing in the NISQ era and beyond. Quantum 2, 79. doi:10.22331/q-2018-08-06-79 arXiv:1801.00862",
          "Aaronson, S. (2015). Read the fine print. Nature Physics 11, 291–293. doi:10.1038/nphys3272 (versión de libre acceso: scottaaronson.com/papers/qml.pdf)"
        ]
      },
      {
        "number": 2,
        "severity": "core",
        "start": 320,
        "end": 331,
        "claim": "Kaku: «los ordenadores cuánticos pueden actuar como verificadores de hechos… pídele que quite toda la basura y lo hará».",
        "correction": "Un ordenador cuántico ejecuta un algoritmo, no tiene acceso a \"la verdad\"",
        "sources": [
          "Aaronson, S. (2008). The limits of quantum computers. Scientific American 298(3), 62–69 (versión preliminar del autor: scottaaronson.com/writings/limitsqc-draft.pdf)"
        ]
      },
      {
        "number": 3,
        "severity": "core",
        "start": 331,
        "end": 340,
        "claim": "«El hardware puede ser un control sobre las afirmaciones locas del software».",
        "correction": "El hardware no comprueba afirmaciones, ejecuta software. Cualquier verificación en un ordenador cuántico seguiría siendo un programa escrito por alguien",
        "sources": [
          "Aaronson, S. (2008). The limits of quantum computers. Scientific American 298(3), 62–69 (versión preliminar del autor: scottaaronson.com/writings/limitsqc-draft.pdf)",
          "Shor, P. W. (1997). Polynomial-time algorithms for prime factorization and discrete logarithms on a quantum computer. SIAM J. Comput. 26, 1484. arXiv:quant-ph/9508027"
        ]
      },
      {
        "number": 4,
        "severity": "core",
        "start": 484,
        "end": 496,
        "claim": "Kaku: «nuestros ordenadores cuánticos tienen que poder vigilar los de otros para que no manipulen los hechos».",
        "correction": "No tiene significado técnico",
        "sources": [
          "Preskill, J. (2018). Quantum computing in the NISQ era and beyond. Quantum 2, 79. doi:10.22331/q-2018-08-06-79 arXiv:1801.00862",
          "Aaronson, S. (2008). The limits of quantum computers. Scientific American 298(3), 62–69 (versión preliminar del autor: scottaaronson.com/writings/limitsqc-draft.pdf)"
        ]
      },
      {
        "number": 5,
        "severity": "core",
        "start": 520,
        "end": 530,
        "claim": "Kaku: los ordenadores cuánticos «son lo bastante potentes para examinar todo el panorama» de lo escrito en la web.",
        "correction": "Procesar grandes cantidades de texto es un cuello de botella en los ordenadores cuánticos, puesto que requieren codificar gran cantidad de qubits.",
        "sources": [
          "Aaronson, S. (2015). Read the fine print. Nature Physics 11, 291–293. doi:10.1038/nphys3272 (versión de libre acceso: scottaaronson.com/papers/qml.pdf)",
          "Preskill, J. (2018). Quantum computing in the NISQ era and beyond. Quantum 2, 79. doi:10.22331/q-2018-08-06-79 arXiv:1801.00862"
        ]
      },
      {
        "number": 20,
        "severity": "minor",
        "start": 526,
        "end": 553,
        "claim": "La traducción en tiempo real con auriculares o RA se presenta como parte de la revolución cuántica.",
        "correction": "La traducción en tiempo real ya existe y funciona en hardware clásico. La computación cuántica no pinta nada.",
        "sources": [
          "Jia, Y. et al. (2019). Direct speech-to-speech translation with a sequence-to-sequence model. Interspeech 2019. arXiv:1904.06037"
        ]
      },
      {
        "number": 6,
        "severity": "core",
        "start": 678,
        "end": 688,
        "claim": "Kaku: «los ordenadores cuánticos son los ordenadores definitivos porque computan con átomos».",
        "correction": "El tamaño no es lo que los hace potentes: los transistores también son de átomos, y muchos cúbits ni siquiera son átomos (los superconductores tienen miles de millones). La ventaja viene de superposición, entrelazamiento e interferencia. Tampoco son \"definitivos\": calculan exactamente las mismas funciones que un ordenador clásico, algunas más rápido.",
        "sources": [
          "Ladd, T. D. et al. (2010). Quantum computers. Nature 464, 45–53. arXiv:1009.2267",
          "Kjaergaard, M. et al. (2020). Superconducting qubits: current state of play. Annu. Rev. Condens. Matter Phys. 11, 369. arXiv:1905.13641",
          "Aaronson, S. (2008). The limits of quantum computers. Scientific American 298(3), 62–69 (versión preliminar del autor: scottaaronson.com/writings/limitsqc-draft.pdf)",
          "Friedman, J. R. et al. (2000). Quantum superposition of distinct macroscopic states. Nature 406, 43. arXiv:cond-mat/0004293",
          "Bennett, C. H., Bernstein, E., Brassard, G. & Vazirani, U. (1997). Strengths and weaknesses of quantum computing. SIAM J. Comput. 26, 1510. arXiv:quant-ph/9701001"
        ]
      },
      {
        "number": 8,
        "severity": "core",
        "start": 700,
        "end": 718,
        "claim": "Kaku: un agujero de gusano «permite romper la barrera de Einstein e ir más rápido que la luz, pero los cálculos son horribles, puede hacer falta un ordenador cuántico»; los alienígenas ya navegan así.",
        "correction": "Los agujeros de gusano solo existen de forma teórica, nunca han sido observados. El hecho de que los alienigenas utilicen ordenadores cuánticos es especulación",
        "sources": [
          "Lobo, F. S. N. (2008). Exotic solutions in General Relativity: traversable wormholes and 'warp drive' spacetimes. arXiv:0710.4474"
        ]
      },
      {
        "number": 7,
        "severity": "core",
        "start": 718,
        "end": 726,
        "claim": "Kaku: «no se puede computar con nada más pequeño que un átomo».",
        "correction": "Se utilizan núcleos atómicos, spin de electrones y polarización de fotones para codificar qubits. Todos ellos son menores que un átomo",
        "sources": [
          "Ladd, T. D. et al. (2010). Quantum computers. Nature 464, 45–53. arXiv:1009.2267",
          "Vandersypen, L. M. K. et al. (2001). Experimental realization of Shor's quantum factoring algorithm using nuclear magnetic resonance. Nature 414, 883. arXiv:quant-ph/0112176"
        ]
      },
      {
        "number": 9,
        "severity": "core",
        "start": 765,
        "end": 775,
        "claim": "Los ordenadores cuánticos permitirán calcular «atravesar un agujero de gusano, el motor de curvatura o incluso los universos múltiples».",
        "correction": "La principal limitación es que requiere de energía negativa exótica, no de un ordenador más potente",
        "sources": [
          "Alcubierre, M. (1994). The warp drive: hyper-fast travel within general relativity. Class. Quantum Grav. 11, L73. arXiv:gr-qc/0009013",
          "Pfenning, M. J. & Ford, L. H. (1997). The unphysical nature of 'warp drive'. Class. Quantum Grav. 14, 1743. arXiv:gr-qc/9702026",
          "Lobo, F. S. N. (2008). Exotic solutions in General Relativity: traversable wormholes and 'warp drive' spacetimes. arXiv:0710.4474"
        ]
      },
      {
        "number": 10,
        "severity": "core",
        "start": 775,
        "end": 785,
        "claim": "Kaku: «¿por qué son tan potentes? Porque computan en universos paralelos».",
        "correction": "Tiene dos errores: por un lado supone la interpretación de muchos mundos, que es una interpretación y no un resultado científico. Por otro lado no prueban todas las respuestas en \"universos paralelos\", sino que al medir se obtiene un resultado aleatorio",
        "sources": [
          "Vaidman, L. Many-Worlds Interpretation of Quantum Mechanics. Stanford Encyclopedia of Philosophy. plato.stanford.edu/entries/qm-manyworlds/",
          "Aaronson, S. (2008). The limits of quantum computers. Scientific American 298(3), 62–69 (versión preliminar del autor: scottaaronson.com/writings/limitsqc-draft.pdf)"
        ]
      },
      {
        "number": 11,
        "severity": "inac",
        "start": 785,
        "end": 798,
        "claim": "Kaku: «la idea del multiverso viene de la física cuántica, los electrones pueden estar en dos sitios a la vez» (Marvel, los Óscar).",
        "correction": "Mezcla los conceptos de superposición (física observada), la interpretación de muchos mundos (interpretación) y los multiversos de ficción",
        "sources": [
          "Vaidman, L. Many-Worlds Interpretation of Quantum Mechanics. Stanford Encyclopedia of Philosophy. plato.stanford.edu/entries/qm-manyworlds/",
          "Arndt, M. & Hornberger, K. (2014). Testing the limits of quantum mechanical superpositions. Nature Physics 10, 271–277. arXiv:1410.0270"
        ]
      },
      {
        "number": 12,
        "severity": "inac",
        "start": 798,
        "end": 815,
        "claim": "Kaku: «por eso tenemos láseres, transistores, internet… los electrones de este micrófono bailan entre universos».",
        "correction": "La mayoría de esos fenómenos se explican con mecánica cuántica estándar o con teorías clásicas. No requieren de ordenadores cuánticos.",
        "sources": []
      },
      {
        "number": 13,
        "severity": "minor",
        "start": 818,
        "end": 827,
        "claim": "«Los electrones pueden estar en varios sitios a la vez».",
        "correction": "Expresión imprecisa. Un electrón en superposición de posición no es una bolita en dos sitios: su estado es una función de onda extendida, y al medir la posición aparece en un único lugar.",
        "sources": [
          "Tong, D. (2025). Quantum Mechanics. Lecture notes, University of Cambridge. damtp.cam.ac.uk/user/tong/qm/qm.pdf"
        ]
      }
    ]
  },
  {
    "youtubeId": "iZ5I_P4XUWQ",
    "title": "¿Qué es el entrelazamiento cuántico?",
    "shortTitle": "Entrelazamiento",
    "language": "ES",
    "duration": 305,
    "poster": "assets/img/iZ5I_P4XUWQ.jpg",
    "errors": [
      {
        "number": 12,
        "severity": "inac",
        "start": 22,
        "end": 30,
        "claim": "El entrelazamiento «se usa para invertir la flecha del tiempo».",
        "correction": "Es una consecuencia de que la computación cuántica basada en puertas se basa en puertas unitarias. Como se basa en puertas unitarias es reversible por definición, pero eso no significa que vayas hacia atrás en el tiempo.",
        "sources": [
          "Lesovik, G. B. et al. (2019). Arrow of time and its reversal on the IBM quantum computer. Scientific Reports 9, 4396. doi:10.1038/s41598-019-40765-6"
        ]
      },
      {
        "number": 1,
        "severity": "core",
        "start": 40,
        "end": 50,
        "claim": "«El entrelazamiento permite que una partícula influya en el estado de otra instantáneamente aunque estén a años luz».",
        "correction": "No es tan sencillo como lo muestra. Existe una correlación entre los resultados, pero eso no significa que un qubit esté influyendo sobre el otro. De hecho no hay transferencia de información entre los estados.",
        "sources": [
          "Preskill, J. (2015). Lecture Notes for Ph219/CS219: Quantum Information, Chapter 2. Caltech. preskill.caltech.edu/ph219/chap2_15.pdf",
          "Brunner, N. et al. (2014). Bell nonlocality. Rev. Mod. Phys. 86, 419. arXiv:1303.2849",
          "Peres, A. & Terno, D. R. (2004). Quantum information and relativity theory. Rev. Mod. Phys. 76, 93. arXiv:quant-ph/0212023"
        ]
      },
      {
        "number": 2,
        "severity": "core",
        "start": 108,
        "end": 135,
        "claim": "Cada partícula es «a la vez roja y azul»; la segunda «también está en superposición… pero conectada con la primera»; separadas, «cada una seguirá siendo azul y roja a la vez».",
        "correction": "Confunde superposición con entrelazamiento. Dos partículas cada una en su propia superposición forman un estado producto, que por definición NO está entrelazado. En el estado entrelazado $(\\lvert RA\\rangle + \\lvert AR\\rangle)/\\sqrt{2}$ ninguna tiene estado propio: cada una por separado es una MEZCLA 50/50, no una superposición. La superposición es del par.",
        "sources": [
          "Horodecki, R. et al. (2009). Quantum entanglement. Rev. Mod. Phys. 81, 865. arXiv:quant-ph/0702225",
          "Preskill, J. (2015). Lecture Notes for Ph219/CS219: Quantum Information, Chapter 2. Caltech. preskill.caltech.edu/ph219/chap2_15.pdf"
        ]
      },
      {
        "number": 11,
        "severity": "inac",
        "start": 125,
        "end": 132,
        "claim": "«Según la interpretación clásica de la mecánica cuántica la función de onda colapsa».",
        "correction": "Errata menor, se refiere a la interpretación de Copenahague. La palabra clásico significa no cuántico.",
        "sources": [
          "Skinner, D. (2019). Principles of Quantum Mechanics, cap. 10: Interpreting Quantum Mechanics. University of Cambridge. damtp.cam.ac.uk/user/dbs26/PQM/chap10.pdf"
        ]
      },
      {
        "number": 3,
        "severity": "core",
        "start": 135,
        "end": 164,
        "claim": "El ejemplo «si una es roja, la otra es azul» se presenta como la esencia del entrelazamiento.",
        "correction": "La anticorrelación se puede explicar clásicamente: Una bola azul y otra roja en dos cajas. La física clásica no puede reproducir las correlaciones al medir en bases distintas (desigualdades de Bell)",
        "sources": [
          "Bell, J. S. (1981). Bertlmann's socks and the nature of reality. J. Phys. Colloques 42, C2-41. doi:10.1051/jphyscol:1981202",
          "Bell, J. S. (1964). On the Einstein Podolsky Rosen paradox. Physics 1, 195–200. doi:10.1103/PhysicsPhysiqueFizika.1.195"
        ]
      },
      {
        "number": 4,
        "severity": "core",
        "start": 164,
        "end": 173,
        "claim": "«Inmediatamente, en tiempo 0, la segunda partícula se entera de que la primera ha colapsado en azul».",
        "correction": "La segunda partícula no \"se entera\" de nada: nada medible cambia en B. Además, para medidas separadas espacialmente, cuál ocurre \"antes\" depende del sistema de referencia; en relatividad no hay un \"instante\" absoluto para el colapso.",
        "sources": [
          "Peres, A. & Terno, D. R. (2004). Quantum information and relativity theory. Rev. Mod. Phys. 76, 93. arXiv:quant-ph/0212023"
        ]
      },
      {
        "number": 9,
        "severity": "inac",
        "start": 173,
        "end": 198,
        "claim": "EPR presentado como un intento de llevar la cuántica al absurdo porque nada viaja más rápido que la luz.",
        "correction": "El argumento EPR suponía localidad y un criterio de realidad y concluía que la cuántica es INCOMPLETA, no absurda. Usaba posición y momento, no un sistema de dos estados.",
        "sources": [
          "Einstein, A., Podolsky, B. & Rosen, N. (1935). Can quantum-mechanical description of physical reality be considered complete? Phys. Rev. 47, 777. doi:10.1103/PhysRev.47.777",
          "Fine, A. The Einstein-Podolsky-Rosen Argument in Quantum Theory. Stanford Encyclopedia of Philosophy. plato.stanford.edu/entries/qt-epr/"
        ]
      },
      {
        "number": 5,
        "severity": "core",
        "start": 198,
        "end": 220,
        "claim": "Bell «dando la razón a los partidarios de la realidad cuántica a cambio de admitir que la teoría violaba el principio de localidad».",
        "correction": "Teorema de Bell: Ninguna teoría local y realista reproduce todas las predicciones cuánticas. Hay que renunciar a la localidad o al realismo.",
        "sources": [
          "Bell, J. S. (1964). On the Einstein Podolsky Rosen paradox. Physics 1, 195–200. doi:10.1103/PhysicsPhysiqueFizika.1.195",
          "Brunner, N. et al. (2014). Bell nonlocality. Rev. Mod. Phys. 86, 419. arXiv:1303.2849",
          "Myrvold, W., Genovese, M. & Shimony, A. Bell's Theorem. Stanford Encyclopedia of Philosophy. plato.stanford.edu/entries/bell-theorem/"
        ]
      },
      {
        "number": 6,
        "severity": "core",
        "start": 224,
        "end": 235,
        "claim": "Los experimentos dan la razón a la cuántica «mostrando que es una teoría completa».",
        "correction": "Los tests de Bell no demuestran completitud: solo descartan variables ocultas LOCALES. Lo que sí mostraron es que el realismo local es falso.",
        "sources": [
          "Hensen, B. et al. (2015). Loophole-free Bell inequality violation using electron spins separated by 1.3 kilometres. Nature 526, 682. arXiv:1508.05949",
          "Real Academia Sueca de Ciencias (2022). Press release: The Nobel Prize in Physics 2022. nobelprize.org/prizes/physics/2022/press-release/",
          "Goldstein, S. Bohmian Mechanics. Stanford Encyclopedia of Philosophy. plato.stanford.edu/entries/qm-bohm/"
        ]
      },
      {
        "number": 13,
        "severity": "minor",
        "start": 240,
        "end": 252,
        "claim": "Los dos electrones de un orbital s están entrelazados porque «cada electrón estará en una combinación de esas dos posibilidades».",
        "correction": "La conclusión es razonable, pero cada electrón está en una mezcla, no en superposición. Además es un orbital o subcapa, no una \"capa\".",
        "sources": [
          "Horodecki, R. et al. (2009). Quantum entanglement. Rev. Mod. Phys. 81, 865. arXiv:quant-ph/0702225"
        ]
      },
      {
        "number": 14,
        "severity": "minor",
        "start": 258,
        "end": 266,
        "claim": "Fotones entrelazados producidos «por un separador de haz».",
        "correction": "La fuente estándar de pares de fotones entrelazados es la conversión paramétrica descendente espontánea (SPDC) en cristales no lineales, no un separador de haz.",
        "sources": [
          "Couteau, C. (2018). Spontaneous parametric down-conversion. Contemporary Physics 59, 291. arXiv:1809.00127"
        ]
      }
    ]
  },
  {
    "youtubeId": "bkUjjTwluQI",
    "title": "Física cuántica: los conceptos básicos en 25 minutos",
    "shortTitle": "Cuántica en 25 min",
    "language": "ES",
    "duration": 1562,
    "poster": "assets/img/bkUjjTwluQI.jpg",
    "errors": [
      {
        "number": 10,
        "severity": "inac",
        "start": 18,
        "end": 28,
        "claim": "Stern–Gerlach: «Alineados con el campo, sentirán una fuerza que los desvía hacia arriba».",
        "correction": "Un dipolo en un campo uniforme siente un par, no una fuerza. Lo que separa el haz es el gradiente del campo, $\\mathbf{F} = \\nabla(\\boldsymbol{\\mu}\\cdot\\mathbf{B})$. Por eso los polos del imán tienen formas distintas.",
        "sources": [
          "Schmidt-Böcking, H. et al. (2016). The Stern-Gerlach experiment revisited. Eur. Phys. J. H 41, 327. arXiv:1609.09311"
        ]
      },
      {
        "number": 1,
        "severity": "core",
        "start": 130,
        "end": 148,
        "claim": "Antes del imán «los átomos no giran en torno a un eje concreto. Ese eje no está, está indefinido», explicado como superposición de arriba y abajo.",
        "correction": "(a) Una superposición de arriba y abajo no es un \"eje indefinido\": para espín 1/2, TODO estado puro es espín arriba en ALGUNA dirección (un punto de la esfera de Bloch). (|↑⟩+|↓⟩)/√2 es exactamente \"espín a la derecha\". Lo indefinido es el resultado de medir en otro eje. (b) Los átomos que salen de un horno no están en superposición sino en una MEZCLA estadística, que es físicamente distinta.",
        "sources": [
          "Preskill, J. (2015). Lecture Notes for Ph219/CS219: Quantum Information, Chapter 2. Caltech. preskill.caltech.edu/ph219/chap2_15.pdf",
          "Skinner, D. (2019). Principles of Quantum Mechanics, cap. 5: Angular Momentum. Lecture notes, University of Cambridge. damtp.cam.ac.uk/user/dbs26/PQM/chap5.pdf"
        ]
      },
      {
        "number": 2,
        "severity": "core",
        "start": 148,
        "end": 160,
        "claim": "Superposición como «las dos están sucediendo a la vez», «en varios lugares al mismo tiempo» (también 06:18, 08:20, 12:28, 19:03, 19:52).",
        "correction": "Una superposición es un único estado con amplitudes complejas, no varias situaciones clásicas a la vez. La imagen de \"ambas a la vez\" no explica la interferencia, que es justo lo que la distingue de simple desconocimiento.",
        "sources": [
          "Preskill, J. (2015). Lecture Notes for Ph219/CS219: Quantum Information, Chapter 2. Caltech. preskill.caltech.edu/ph219/chap2_15.pdf",
          "Aaronson, S. (2008). The limits of quantum computers. Scientific American 298(3), 62–69 (versión preliminar del autor: scottaaronson.com/writings/limitsqc-draft.pdf)"
        ]
      },
      {
        "number": 13,
        "severity": "inac",
        "start": 251,
        "end": 260,
        "claim": "«La magia de la cuántica se queda en el mundo cuántico».",
        "correction": "La decoherencia hace frágiles las superposiciones grandes, pero no hay frontera donde la cuántica deje de valer.",
        "sources": [
          "Zurek, W. H. (2003). Decoherence, einselection, and the quantum origins of the classical. Rev. Mod. Phys. 75, 715. arXiv:quant-ph/0105127",
          "Friedman, J. R. et al. (2000). Quantum superposition of distinct macroscopic states. Nature 406, 43. arXiv:cond-mat/0004293",
          "Arndt, M. & Hornberger, K. (2014). Testing the limits of quantum mechanical superpositions. Nature Physics 10, 271–277. arXiv:1410.0270"
        ]
      },
      {
        "number": 21,
        "severity": "minor",
        "start": 375,
        "end": 395,
        "claim": "Incertidumbre con «posición y velocidad»; «determinar una característica indetermina la otra».",
        "correction": "El par es posición y MOMENTO. Y es un compromiso entre dispersiones, $\\sigma_x\\,\\sigma_p \\ge \\hbar/2$, no un todo o nada.",
        "sources": [
          "Busch, P., Heinonen, T. & Lahti, P. (2007). Heisenberg's uncertainty principle. Physics Reports 452, 155. arXiv:quant-ph/0609185",
          "Tong, D. (2025). Quantum Mechanics. Lecture notes, University of Cambridge. damtp.cam.ac.uk/user/tong/qm/qm.pdf"
        ]
      },
      {
        "number": 22,
        "severity": "minor",
        "start": 400,
        "end": 408,
        "claim": "«La naturaleza misma no está definida».",
        "correction": "Depende de la interpretación. La matemática del principio de incertidumbre no lo decide.",
        "sources": [
          "Goldstein, S. Bohmian Mechanics. Stanford Encyclopedia of Philosophy. plato.stanford.edu/entries/qm-bohm/"
        ]
      },
      {
        "number": 3,
        "severity": "core",
        "start": 468,
        "end": 477,
        "claim": "La ecuación de Schrödinger «casualmente tiene mucho parecido con la ecuación de ondas».",
        "correction": "Ni es casualidad ni se parece tanto. La ecuación de ondas es de segundo orden en el tiempo, la de Schrödinger, $i\\hbar\\,\\partial_t\\psi = \\hat{H}\\psi$, es de PRIMER orden y compleja. Tiene soluciones ondulatorias por el factor i, y Schrödinger la construyó a propósito a partir de las ondas de De Broglie.",
        "sources": [
          "Tong, D. (2025). Quantum Mechanics. Lecture notes, University of Cambridge. damtp.cam.ac.uk/user/tong/qm/qm.pdf",
          "Ward, D. W. & Volkmer, S. M. (2006). How to derive the Schrödinger equation. arXiv:physics/0610121"
        ]
      },
      {
        "number": 4,
        "severity": "core",
        "start": 570,
        "end": 626,
        "claim": "Einstein «no pensaba que [las superposiciones] fueran reales, así que buscó algún absurdo… luego las superposiciones no existen y la cuántica no está completa».",
        "correction": "EPR no negaba las superposiciones: suponiendo localidad, concluía que la cuántica es INCOMPLETA. Y el ejemplo gato/perro (los dos vivos o los dos muertos) solo muestra correlación en una propiedad, que un sistema clásico también tiene. Lo cuántico son las correlaciones en bases distintas (Bell), que el vídeo nunca menciona.",
        "sources": [
          "Einstein, A., Podolsky, B. & Rosen, N. (1935). Can quantum-mechanical description of physical reality be considered complete? Phys. Rev. 47, 777. doi:10.1103/PhysRev.47.777",
          "Fine, A. The Einstein-Podolsky-Rosen Argument in Quantum Theory. Stanford Encyclopedia of Philosophy. plato.stanford.edu/entries/qt-epr/",
          "Bell, J. S. (1964). On the Einstein Podolsky Rosen paradox. Physics 1, 195–200. doi:10.1103/PhysicsPhysiqueFizika.1.195"
        ]
      },
      {
        "number": 5,
        "severity": "core",
        "start": 647,
        "end": 678,
        "claim": "«Dos objetos cuánticos se influyan a distancias imposibles»; «comprobamos esta influencia a cientos de kilómetros».",
        "correction": "Los experimentos comprueban CORRELACIONES, no una influencia. Llamarlo influencia contradice lo que el vídeo dice bien 20 segundos después: no sirve para mandar mensajes.",
        "sources": [
          "Hensen, B. et al. (2015). Loophole-free Bell inequality violation using electron spins separated by 1.3 kilometres. Nature 526, 682. arXiv:1508.05949",
          "Preskill, J. (2015). Lecture Notes for Ph219/CS219: Quantum Information, Chapter 2. Caltech. preskill.caltech.edu/ph219/chap2_15.pdf"
        ]
      },
      {
        "number": 11,
        "severity": "inac",
        "start": 798,
        "end": 815,
        "claim": "El experimento de Stern–Gerlach presentado como prueba de los «dos sentidos de giro» del electrón.",
        "correction": "Stern y Gerlach lo interpretaron como \"cuantización espacial\" orbital de Bohr-Sommerfeld. El espín lo propusieron después Uhlenbeck y Goudsmit, y la conexión con el experimento se estableció más tarde. La historia se cuenta a posteriori.",
        "sources": [
          "Schmidt-Böcking, H. et al. (2016). The Stern-Gerlach experiment revisited. Eur. Phys. J. H 41, 327. arXiv:1609.09311",
          "Skinner, D. (2019). Principles of Quantum Mechanics, cap. 5: Angular Momentum. Lecture notes, University of Cambridge. damtp.cam.ac.uk/user/dbs26/PQM/chap5.pdf"
        ]
      },
      {
        "number": 6,
        "severity": "core",
        "start": 877,
        "end": 935,
        "claim": "El espín como una bombilla encendida o apagada, «una propiedad nueva» que solo tiene «paralelismos» con girar: «de ahí que parezca que el electrón gira».",
        "correction": "El espín ES momento angular, no algo que se le parece: se suma al orbital y solo se conserva el total. El efecto Einstein-de Haas lo convierte en rotación mecánica medible. No es materia girando, pero es momento angular real. Además puede apuntar en cualquier dirección del espacio (no solo encendido/apagado) y no siempre tiene dos estados (espín 1 tiene tres).",
        "sources": [
          "Skinner, D. (2019). Principles of Quantum Mechanics, cap. 5: Angular Momentum. Lecture notes, University of Cambridge. damtp.cam.ac.uk/user/dbs26/PQM/chap5.pdf",
          "Einstein, A. & de Haas, W. J. (1915). Experimental proof of the existence of Ampère's molecular currents. KNAW Proceedings 18 I, 696–711."
        ]
      },
      {
        "number": 7,
        "severity": "core",
        "start": 1000,
        "end": 1015,
        "claim": "Al cuantizar los campos, «las ondas de los campos cuánticos parecían chocar, interactuar unas con otras».",
        "correction": "Cuantizar no hace que las ondas interactúen: los campos cuánticos libres se atraviesan igual que las ondas clásicas. Las interacciones vienen de términos de acoplamiento (no lineales). Lo que da la cuantización es la discreción: la energía va en cuantos, por eso las excitaciones parecen partículas contables.",
        "sources": [
          "Tong, D. (2006). Quantum Field Theory. Lecture notes, University of Cambridge. damtp.cam.ac.uk/user/tong/qft/qft.pdf",
          "ATLAS Collaboration (2017). Evidence for light-by-light scattering in heavy-ion collisions with the ATLAS detector at the LHC. Nature Physics 13, 852. arXiv:1702.01625"
        ]
      },
      {
        "number": 15,
        "severity": "inac",
        "start": 1090,
        "end": 1098,
        "claim": "El bosón de Higgs, «la partícula que da la masa».",
        "correction": "Es el CAMPO de Higgs (su valor no nulo en el vacío) el que da masa a W, Z y los fermiones fundamentales. Además, ~99 % de la masa de la materia ordinaria viene de la energía de ligadura de la interacción fuerte (QCD), no del Higgs.",
        "sources": [
          "Higgs, P. W. (1964). Broken symmetries and the masses of gauge bosons. Phys. Rev. Lett. 13, 508. doi:10.1103/PhysRevLett.13.508",
          "Dürr, S. et al. (2008). Ab initio determination of light hadron masses. Science 322, 1224. arXiv:0906.3599",
          "Yang, Y.-B. et al. (2018). Proton mass decomposition from the QCD energy momentum tensor. Phys. Rev. Lett. 121, 212001. arXiv:1808.08677"
        ]
      },
      {
        "number": 16,
        "severity": "inac",
        "start": 1098,
        "end": 1104,
        "claim": "«En total 37 campos» en el Modelo Estándar.",
        "correction": "Es un recuento de PARTÍCULAS inconsistente (18 quarks con color + 6 leptones + 8 gluones + γ + W⁺ + W⁻ + Z + H): cuenta el W⁻, antipartícula del W⁺, pero ninguna otra antipartícula.",
        "sources": [
          "CERN. The Standard Model. home.cern/science/physics/standard-model"
        ]
      },
      {
        "number": 17,
        "severity": "inac",
        "start": 1104,
        "end": 1114,
        "claim": "El Modelo Estándar es «la teoría más completa… solo queda fuera la gravedad».",
        "correction": "También faltan las masas de los neutrinos (no estaban en el modelo original), la materia oscura, la energía oscura y la asimetría materia-antimateria...",
        "sources": [
          "Fukuda, Y. et al. (Super-Kamiokande) (1998). Evidence for oscillation of atmospheric neutrinos. Phys. Rev. Lett. 81, 1562. arXiv:hep-ex/9807003",
          "CERN. The Standard Model. home.cern/science/physics/standard-model",
          "Planck Collaboration (2020). Planck 2018 results. VI. Cosmological parameters. A&A 641, A6. arXiv:1807.06209",
          "Canetti, L., Drewes, M. & Shaposhnikov, M. (2012). Matter and antimatter in the universe. New J. Phys. 14, 095012. arXiv:1204.4186"
        ]
      },
      {
        "number": 8,
        "severity": "core",
        "start": 1135,
        "end": 1167,
        "claim": "Los electrones son indistinguibles porque sus superposiciones se solapan, y distinguirlos «violaría el principio de incertidumbre».",
        "correction": "La causalidad va al revés. Las partículas idénticas son indistinguibles por PRINCIPIO, aunque estén lejos. El estado siempre está (anti)simetrizado: el solapamiento solo decide si los efectos de intercambio se notan.",
        "sources": [
          "Tong, D. (2006). Quantum Field Theory. Lecture notes, University of Cambridge. damtp.cam.ac.uk/user/tong/qft/qft.pdf"
        ]
      },
      {
        "number": 18,
        "severity": "inac",
        "start": 1210,
        "end": 1222,
        "claim": "El principio de exclusión obliga a los electrones a ocupar orbitales más energéticos, «generando distintos elementos químicos».",
        "correction": "El elemento lo define el número de PROTONES. Pauli explica la estructura electrónica, y por tanto la química y la tabla periódica, no la existencia de elementos distintos.",
        "sources": [
          "de Broglie, L. (1925). Recherches sur la théorie des quanta. Ann. Phys. (Paris) 10(3), 22. Trad. inglesa de A. F. Kracklauer: iubemcenter.indiana.edu/doc/debroglie-on-the-theory-of-quanta.pdf",
          "Pauli, W. (1946). Exclusion principle and quantum mechanics. Nobel Lecture. nobelprize.org/uploads/2018/06/pauli-lecture.pdf"
        ]
      },
      {
        "number": 9,
        "severity": "core",
        "start": 1360,
        "end": 1385,
        "claim": "Teleportación: con el gato y el perro entrelazados Alice y Bob «pueden usarlos para comunicarse»; el perro de Bob «pasará al mismo estado que el de Alice al instante. Bueno, casi».",
        "correction": "El entrelazamiento solo NO sirve para comunicarse: solo transmite algo junto con un canal clásico. Hasta recibir la información clásica de Alice, el estado de Bob (promediado) está totalmente mezclado y no contiene NINGUNA información del de Alice: no está \"casi\", es inservible. Además no menciona que el estado original de Alice se destruye (no clonación).",
        "sources": [
          "Pirandola, S. et al. (2015). Advances in quantum teleportation. Nature Photonics 9, 641. arXiv:1505.07831",
          "Preskill, J. (2015). Lecture Notes for Ph219/CS219: Quantum Information, Chapter 2. Caltech. preskill.caltech.edu/ph219/chap2_15.pdf",
          "Bouwmeester, D. et al. (1997). Experimental quantum teleportation. Nature 390, 575. arXiv:1901.11004",
          "Scarani, V., Iblisdir, S., Gisin, N. & Acín, A. (2005). Quantum cloning. Rev. Mod. Phys. 77, 1225. arXiv:quant-ph/0511088"
        ]
      },
      {
        "number": 24,
        "severity": "minor",
        "start": 1430,
        "end": 1440,
        "claim": "Los cúbits «pueden ser 0, 1 o ambos».",
        "correction": "La simplificación habitual. Un cúbit tiene amplitudes complejas sobre $\\lvert 0\\rangle$ y $\\lvert 1\\rangle$, y la ventaja viene de la interferencia entre ellas, no de \"ser ambos\".",
        "sources": [
          "Preskill, J. (2015). Lecture Notes for Ph219/CS219: Quantum Information, Chapter 2. Caltech. preskill.caltech.edu/ph219/chap2_15.pdf",
          "Aaronson, S. (2008). The limits of quantum computers. Scientific American 298(3), 62–69 (versión preliminar del autor: scottaaronson.com/writings/limitsqc-draft.pdf)"
        ]
      }
    ]
  }
];
