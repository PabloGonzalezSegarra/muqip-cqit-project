/**
 * Website content: the reviewed videos, in the order the route follows, and
 * the errors found in each one. To add a video, append an object to VIDEOS;
 * to remove one, delete its object. Nothing else needs to change.
 *
 * CATEGORIES: the error types. Each has a code (the key), a name, an optional
 * "original" wording shown under it on the landing page, and a colour.
 * Errors refer to them by code.
 *
 * Each video:
 *   youtubeId    YouTube video id (required; also the page anchor, e.g. index.html#eQURHg6nYik)
 *   title        full title shown above the player (required)
 *   shortTitle   label of the video tab (optional, defaults to the title)
 *   language     language of the video, "ES" or "EN" (optional)
 *   duration     length in seconds (optional; draws the timeline before YouTube loads)
 *   poster       image shown before playback (optional; defaults to YouTube's thumbnail)
 *   speaker      the person whose statements are reviewed (optional):
 *                { "name": "...", "credentials": "education and position",
 *                  "sources": [{ "label": "Wikipedia", "url": "https://..." }] }
 *   errors       list of errors (required; any order, the page sorts them by time)
 *
 * Each error:
 *   number         error number (optional; stable id used in links like #<youtubeId>/<number>)
 *   category       category code, e.g. "T3" (required)
 *   severity       "core" (major error), "inac" (inaccuracy) or "minor" (optional; omit if not given)
 *   title          short title of the error (optional)
 *   intervals      [{ "start": s, "end": s }, ...] in seconds, one or more (required;
 *                  a single "start"/"end" pair is also accepted)
 *   claim          what the video says, quoted in its own language (required)
 *   explanation    why it is wrong (required). Paragraphs are separated by a blank
 *                  line ("\n\n"). A paragraph whose lines start with "- " is a list.
 *                  A paragraph "[[figure:ID]]" shows the figure ID from "figures".
 *                  *text* is italic and [text](#<youtubeId>/<number>) links to another error.
 *   correctPart    the correct version or the part that is right (optional)
 *   correctPartLabel  heading for it (optional, default "A more accurate statement")
 *   figures        { ID: { "src": "assets/img/figuras/...svg", "alt": "description" } } (optional)
 *   sources        bibliographic references (optional); "doi:", "arXiv:" and bare URLs become links
 *
 * LaTeX: claim, explanation and correctPart accept $...$ or \(...\)
 * inline and $$...$$ or \[...\] as a block. In this file every backslash is
 * written twice, e.g. "$\\hbar/2$".
 *
 * Template for a new error:
 *   { "category": "T2", "severity": "core", "title": "Short title",
 *     "intervals": [{ "start": 75, "end": 90 }],
 *     "claim": "Cita del vídeo.",
 *     "explanation": "Why it is wrong.\n\n[[figure:fig1]]\n\nMore text with $\\lvert\\psi\\rangle$.",
 *     "figures": { "fig1": { "src": "assets/img/figuras/fig1.svg", "alt": "What the figure shows" } },
 *     "correctPart": "What is right." }
 */
window.App = window.App || {};
window.App.CATEGORIES = {
  "T1": {
    "name": "Classical info from qubits",
    "color": "#1f6f78"
  },
  "T2": {
    "name": "Role of superposition",
    "color": "#6b4a9a"
  },
  "T3": {
    "name": "Distinguishing quantum states",
    "color": "#2c5ea8"
  },
  "T4": {
    "name": "Entanglement for communication",
    "color": "#a3365f"
  }
};

window.App.VIDEOS = [
  {
    "youtubeId": "eQURHg6nYik",
    "title": "¿Cómo funciona la comunicación cuántica? | Ángel Ballesteros",
    "shortTitle": "Quantum communication",
    "language": "ES",
    "speaker": {
      "name": "Ángel Ballesteros",
      "credentials": "Full Professor of Physics and head of the Mathematical Physics group at the University of Burgos. Coordinator at Burgos of the Q-CAYLE project on secure quantum communications",
      "sources": [
        {
          "label": "Video description",
          "url": "https://www.youtube.com/watch?v=eQURHg6nYik"
        },
        {
          "label": "University of Burgos",
          "url": "https://www.ubu.es/noticias/investigadores-de-todo-el-mundo-se-reunen-en-burgos-para-impulsar-las-comunicaciones-cuanticas-seguras"
        }
      ]
    },
    "duration": 3210,
    "errors": [
      {
        "number": 1,
        "category": "T3",
        "severity": "core",
        "sources": [
          "Master's degree in Quantum Information and Photonics, Quantum Communications course, UD4: Quantum Key Distribution."
        ],
        "title": "QKD presented as detecting interception of the message",
        "intervals": [
          {
            "start": 197,
            "end": 233
          }
        ],
        "claim": "no es que uno eh transmita la información vía cuántica, sino que lo que uno hace instalando este dispositivo paralelo de seguridad cuántica es poder saber con 99,99% de seguridad si la comunicación ha sido o no interceptada, si has tenido un espía o no. ¿Vale? Entonces es un una tecnología que lo que te permite es estar seguro de que nadie ha interceptado el mensaje enviado de la manera natural.",
        "explanation": "Quantum key distribution (QKD) and message transmission are two distinct operations, as shown in the figure. First, Alice and Bob use quantum signals and an authenticated classical channel to establish a shared secret key. They test a sample of their measurement data to estimate the disturbance. These statistics bound the information that an adversary could have gained about the key. If the bound is sufficiently low, Alice and Bob use privacy amplification to extract a shorter, secret key. Otherwise, they abort. The protocol does not need to determine whether the observed errors came from an eavesdropper or from ordinary channel noise.\n\n[[figure:qkd]]\n\nAlice then uses the shared key to encrypt her message. The resulting ciphertext can be sent over a classical channel or encoded in quantum states for transmission over a quantum channel. Eve can obtain the ciphertext without interacting with the quantum signals used for key distribution. Such an interception therefore leaves no trace in the measurement statistics of the QKD protocol.\n\nThe goal of encryption is to keep the plaintext confidential even if Eve obtains the ciphertext. A one-time pad provides information-theoretic confidentiality if the key is secret, uniformly random, independent of the plaintext, as long as the plaintext, and used only once. With AES, confidentiality is computational and depends on using a secure mode of operation correctly. The quoted $99.99\\%$ therefore cannot be interpreted as the probability that the ciphertext was never intercepted.",
        "correctPart": "“This quantum system lets two people create a shared secret key. If someone tries to spy on the key while it is being created, the errors they introduce reveal it and the key is thrown away. The message is then encrypted with that key, so even if someone intercepts it, it cannot be read.”",
        "figures": {
          "qkd": {
            "src": "assets/img/figuras/qkd-dos-fases.svg",
            "alt": "Two stages. 1. Establish a shared secret key: Alice sends quantum signals to Bob and both use an authenticated classical exchange. 2. Send the ciphertext: Alice sends the ciphertext to Bob over a classical or quantum channel, and Eve taps that channel to obtain the ciphertext."
          }
        }
      },
      {
        "number": 2,
        "category": "T3",
        "severity": "inac",
        "sources": [
          "Master's degree in Quantum Information and Photonics, Quantum Communications course, UD4: Quantum Key Distribution."
        ],
        "title": "Security attributed to fragility",
        "intervals": [
          {
            "start": 258,
            "end": 275
          },
          {
            "start": 306,
            "end": 324
          }
        ],
        "claim": "«cualquier interferencia externa destruye esas propiedades cuánticas.» […] «si alguien intercepta esa comunicación, aunque sea una intercepción muy leve, eso es más que suficiente para destruir esas propiedades. Y cuando uno recibe los fotones cuánticos, digamos, dice, \"Bueno, aquí alguien lo ha visto.\"» […] y entonces la clave se descarta. Típicamente es para la transmisión segura de claves.",
        "explanation": "An interaction does not necessarily destroy the quantum state. For example, an ideal projective measurement leaves a state unchanged if it is an eigenstate of the measured observable. To address this problem, BB84 QKD protocol uses four states arranged into two bases. The two states within each basis are orthogonal, whereas states from different bases are non-orthogonal, as shown in the figure.\n\n[[figure:bb84]]\n\nSince Eve does not know which basis Alice used when she intercepts a signal, she cannot perfectly distinguish all four BB84 states. The information–disturbance trade-off concerns the ensemble of signals: Eve cannot extract information about the encoded bits while leaving all four states unchanged.\n\nFor example, if Eve measures every signal in a randomly chosen BB84 basis and resends the state she obtains, she picks the wrong basis half the time. In those cases, Bob has a probability of \\(1/2\\) of obtaining the wrong bit when he measures in Alice's basis. This gives an expected quantum bit error rate (QBER) of \\(25\\%\\) among the sifted bits in the ideal intercept-and-resend scenario. A weaker interaction can introduce a much smaller disturbance.\n\nAlice and Bob estimate the QBER by publicly comparing and discarding a sample of their sifted bits over an authenticated classical channel. This is a statistical test. A detection event does not tell Bob whether that particular photon was intercepted, and the observed errors may also arise from ordinary channel noise. The protocol uses the observed statistics to bound Eve's information and determine whether a secret key can be extracted.",
        "correctPart": "“An eavesdropper who gains information necessarily introduces detectable errors, and the key is then discarded.”",
        "figures": {
          "bb84": {
            "src": "assets/img/figuras/bb84-estados.svg",
            "alt": "The four BB84 states drawn as vectors: |0⟩ and |1⟩ (Z basis) at right angles, and |+⟩ and |−⟩ (X basis) at 45 degrees to them. Within each basis the states are orthogonal; across bases the squared overlap is 1/2."
          }
        }
      },
      {
        "number": 3,
        "category": "T3",
        "severity": "inac",
        "sources": [
          "Master's degree in Quantum Information and Photonics, Quantum Photonics course, UD2: Field Quantization."
        ],
        "title": "Perfect correlation presented as the signature of entanglement",
        "intervals": [
          {
            "start": 833,
            "end": 906
          }
        ],
        "claim": "Lo que ocurre en estados entrelazado es que si mido A y me da uno, pues aquí me va a dar un uno. […] lo que yo mido aquí y lo que yo mido allí está estadísticamente correlacionado al 100%, no hay independencia en los resultados de las medidas. Si la realizo en un lado, me va a dar un resultado predeterminado por el estado del otro lado, ¿vale?",
        "explanation": "For the Bell state \\[ \\lvert\\Phi^+\\rangle = \\frac{\\lvert00\\rangle+\\lvert11\\rangle}{\\sqrt{2}}, \\] Alice measures her qubit in the \\(Z\\) basis and obtains \\(0\\) or \\(1\\), each with probability \\(1/2\\), the figure shows what happens next. Suppose Alice obtains \\(1\\). Bob's qubit is then in the state \\(\\lvert1\\rangle\\). If he measures in the \\(Z\\) basis, he also obtains \\(1\\) with certainty. If he measures in the \\(X\\) basis, he obtains \\(+\\) or \\(-\\), each with probability \\(1/2\\). The same reasoning applies if Alice obtains \\(0\\). Thus, their outcomes are always maximally correlated when both measure in \\(Z\\). When Bob measures in \\(X\\), his outcome is independent of Alice's.\n\n[[figure:bell]]\n\nPerfect correlation when both sides measure in the same single basis does not certify entanglement. The classical mixture $$\\rho = \\tfrac12\\left(\\lvert 00\\rangle\\langle 00\\rvert + \\lvert 11\\rangle\\langle 11\\rvert\\right)$$ gives exactly the same perfectly correlated results in the $Z$ basis, yet it is a separable state. The difference appears in a complementary basis. Since $$\\lvert\\Phi^+\\rangle = \\tfrac{1}{\\sqrt2}\\left(\\lvert 00\\rangle + \\lvert 11\\rangle\\right) = \\tfrac{1}{\\sqrt2}\\left(\\lvert{+}{+}\\rangle + \\lvert{-}{-}\\rangle\\right),$$ the Bell state is also perfectly correlated when both sides measure in the $X$ basis, while for the mixture the $X$ outcomes are random and uncorrelated. Entanglement shows up in correlations that persist across complementary bases, and in general in the violation of a Bell inequality, not in agreement in one basis.",
        "correctPart": "“If two entangled particles are measured in the same way, their results are perfectly correlated, even though each result on its own is random. This holds whichever way both sides choose to measure, while particles simply prepared both in 0 or both in 1 are only correlated when measured in that one way.”",
        "figures": {
          "bell": {
            "src": "assets/img/figuras/bell-arbol.svg",
            "alt": "Probability tree. Starting from |Φ+⟩, Alice measures Z and gets 0 or 1 with probability 1/2, leaving Bob with |0⟩ or |1⟩. If Bob then measures Z he gets the same bit with probability 1; if he measures X he gets + or − with probability 1/2 each."
          }
        }
      },
      {
        "number": 4,
        "category": "T4",
        "severity": "core",
        "sources": [
          "Master's degree in Quantum Information and Photonics, Quantum Computing and Programming course, UD2: Quantum Algorithms and Protocols."
        ],
        "title": "Teleportation described as replication",
        "intervals": [
          {
            "start": 1039,
            "end": 1109
          }
        ],
        "claim": "con la teleportación cuántica puedes conseguir reproducir el estado de una partícula que está aquí, allí, teniendo otra copia de la partícula allí […] lo que consigues es estados de dos partículas que estén correlacionados. […] es una replicación. Yo puedo replicar el estado de este sistema en otro sistema análogo que está allí también de la misma forma sin importar la distancia a la que estén",
        "explanation": "The quote describes teleportation as replication, which suggests that Alice and Bob both end up holding the original state. Following the figure which represents the quantum teleportation algorithm, Alice performs a Bell measurement between her input qubit \\(Q\\) (the one that wants to replicate) and her half \\(A\\) of the shared entangled pair. After this measurement, \\(Q\\) no longer holds the input state \\(\\lvert\\psi\\rangle\\).\n\nThe measurement produces two classical bits, \\(m_Q\\) and \\(m_A\\), shown by the dashed arrows. Bob uses them to apply \\(X^{m_A}\\) followed by \\(Z^{m_Q}\\), recovering \\(\\lvert\\psi\\rangle\\) on his qubit. At the end, only Bob holds the original quantum state. This is consistent with the no-cloning theorem.\n\nBefore receiving the two bits, Bob's local state is \\(I/2\\), where \\(I\\) is the identity operator. His measurements therefore reveal no information about \\(\\lvert\\psi\\rangle\\). Since the classical bits cannot travel faster than light, neither can the transfer of the state.\n\n[[figure:teleport]]",
        "correctPart": "“The particle carrying the original state stays with Alice. Bob already holds a separate qubit, his half of the shared entangled pair. It is the quantum state that is transferred to his qubit.”",
        "figures": {
          "teleport": {
            "src": "assets/img/figuras/teleportacion.svg",
            "alt": "Teleportation circuit. Qubit Q holds |ψ⟩; qubits A and B share |Φ+⟩. Alice applies a CNOT from Q to A, a Hadamard on Q and measures both, getting bits m_Q and m_A. Dashed classical wires carry them to Bob, who applies X^{m_A} and then Z^{m_Q} to qubit B, which ends in |ψ⟩."
          }
        }
      }
    ]
  },
  {
    "youtubeId": "jqYM7KzThzc",
    "title": "La mecánica cuántica | WestCOL × Santaolalla",
    "shortTitle": "WestCOL & Santaolalla",
    "language": "ES",
    "speaker": {
      "name": "Javier Santaolalla",
      "credentials": "telecommunications engineer (University of Las Palmas de Gran Canaria), graduate in physics and PhD in particle physics (Complutense University of Madrid, 2012). Former CERN researcher in the CMS experiment, in the team behind the Higgs boson discovery. Science communicator, creator of the YouTube channels Date un Voltio and Date un Vlog, described by infoLibre as “the biggest Spanish science communicator on the web”. Awarded the Encomienda con Placa de la Orden Civil de Alfonso X el Sabio (Government of Spain, 2025) and the Premio Aquae al #Monólogo de Ciencia (2015)",
      "sources": [
        {
          "label": "Wikipedia",
          "url": "https://en.wikipedia.org/wiki/Javier_Santaolalla"
        },
        {
          "label": "BOE",
          "url": "https://boe.es/diario_boe/txt.php?id=BOE-A-2025-20482"
        }
      ]
    },
    "duration": 853,
    "errors": [
      {
        "number": 1,
        "category": "T1",
        "severity": "core",
        "title": "20 qubits are like millions of normal bits",
        "intervals": [
          {
            "start": 312,
            "end": 341
          }
        ],
        "claim": "con solo 20 bits eh cuánticos haces miles de millones de operaciones que aquí necesitan miles de millones de bits. O sea, 20 bits cuánticos son como miles de millones de bits normales. […] 20 bits cuánticos es como 20 millones de bits normales",
        "explanation": "The idea probably comes from the fact that a state of 20 qubits is written with $2^{20} \\approx 10^6$ amplitudes. That part is true, but having a million numbers in the description doesn’t mean you can store a million things and read them back later. That is what “being worth” some number of bits should mean.\n\nTo check it, consider storing a message in qubits and reading it back. Say the message is one of $N$ possibilities, all equally likely. Message $x$ is encoded as a state $\\rho_x$ of $n$ qubits, so the dimension is $d = 2^n$. To read it, any measurement $\\{E_x\\}$ can be used, where outcome $x$ means the guess “the message was $x$”. The only conditions are $E_x \\ge 0$ and $\\sum_x E_x = I$. Using $\\rho_x \\le I$: $$\\sum_x P(\\text{guess right} \\mid x) = \\sum_x \\operatorname{Tr}(E_x \\rho_x) \\le \\sum_x \\operatorname{Tr}(E_x) = \\operatorname{Tr}(I) = d.$$ Dividing by $N$, the average chance of getting the message right is at most $d/N = 2^n/N$.\n\nNow take the claim seriously: 20 qubits storing 20 million bits. Then $N = 2^{20\\,000\\,000}$ and $n = 20$, so the chance of reading the message back is at most $2^{20 - 20\\,000\\,000}$, which is basically zero. More generally, storing $k$ bits and getting them back at least half the time needs $2^{n-k} \\ge \\tfrac12$, i.e. $n \\ge k - 1$. So it’s about one qubit per bit, no magic. The general version of this is the Holevo bound: $n$ qubits can give you at most $n$ bits of information ($2n$ if you share entanglement beforehand).\n\nSo 20 qubits are worth 20 bits as a memory, not millions.",
        "correctPart": "“To describe the state of 20 qubits you need about a million ($2^{20}$) numbers, but you can’t read those numbers out. If you measure, you get at most 20 bits of information, so as a memory 20 qubits are worth 20 normal bits.”",
        "sources": [
          "R. de Wolf, Quantum Computing: Lecture Notes, §15.2 (Holevo bound). arXiv:1907.09415",
          "J. Preskill, Lecture Notes for Ph219/CS219: Quantum Information, Caltech, ch. 10."
        ]
      },
      {
        "number": 2,
        "category": "T2",
        "severity": "core",
        "title": "Two situations at once, so two operations at once",
        "intervals": [
          {
            "start": 299,
            "end": 312
          }
        ],
        "claim": "Un ordenador cuántico usa que un bit ya no tiene una posibilidad, sino tiene dos. Puede estar en dos situaciones a la vez, de manera que puedes hacer dos operaciones a la vez, donde antes podías hacer una, ahora puedes hacer dos.",
        "explanation": "Half of this is right. A qubit can be in a superposition $\\alpha\\lvert 0\\rangle + \\beta\\lvert 1\\rangle$, and a gate really does act on both parts. The problem is the jump to “you get two operations done”, because at the end you have to measure, and a measurement gives you one answer.\n\nHere is the simplest example. Take a function $f\\colon \\{0,1\\} \\to \\{0,1\\}$ and the gate $U_f\\lvert x\\rangle\\lvert y\\rangle = \\lvert x\\rangle\\lvert y \\oplus f(x)\\rangle$. If the input is a superposition, linearity gives $$U_f\\left(\\frac{\\lvert 0\\rangle + \\lvert 1\\rangle}{\\sqrt2} \\otimes \\lvert 0\\rangle\\right) = \\frac{\\lvert 0, f(0)\\rangle + \\lvert 1, f(1)\\rangle}{\\sqrt2}.$$ So in some sense both $f(0)$ and $f(1)$ were “computed”. But measuring gives $(0, f(0))$ or $(1, f(1))$, each with probability $\\tfrac12$. That is exactly what one gets classically by flipping a coin to pick $x$ and computing $f(x)$ once. Both values are never obtained.\n\nWhere superposition does help is when you don’t measure right away and let the two parts interfere. This is Deutsch’s algorithm. If the second qubit starts in $(\\lvert 0\\rangle - \\lvert 1\\rangle)/\\sqrt2$ instead of $\\lvert 0\\rangle$, the first qubit ends up as $$\\frac{(-1)^{f(0)}\\lvert 0\\rangle + (-1)^{f(1)}\\lvert 1\\rangle}{\\sqrt2},$$ and after a Hadamard it is $\\pm\\lvert f(0) \\oplus f(1)\\rangle$. Measuring then tells you for sure whether $f(0) = f(1)$, using only one query, where classically you need two. But notice what you get: one bit about $f$, not the two values. The gain comes from the interference, not from “doing two operations”.",
        "correctPart": "“A qubit can be in a superposition of 0 and 1, and an operation acts on both parts at the same time, but when you measure you only get one result. Quantum computers don’t get two answers for the price of one; they use interference between the parts so that, for some problems, they find the answer in fewer steps.”",
        "sources": [
          "R. de Wolf, Quantum Computing: Lecture Notes, §2.3 (quantum parallelism and Deutsch’s algorithm). arXiv:1907.09415",
          "J. Preskill, Lecture Notes for Ph219/CS219: Quantum Information, Caltech, ch. 6, §6.1."
        ]
      },
      {
        "number": 3,
        "category": "T4",
        "severity": "core",
        "title": "You touch one and the other one notices it, that’s what makes teleportation possible",
        "intervals": [
          {
            "start": 705,
            "end": 738
          }
        ],
        "claim": "dos partículas pueden estar tú todas las pones juntas, las conectas, la la mandas una al fin del universo, le haces algo a esta y inmediatamente la otra lo nota, lo siente allá, se o sea, se queda alterada así, se queda alterada inmediatamente en el otro rincón […] Eso es conexión y eso posibilita el teletransporte.",
        "explanation": "The part about the particles staying entangled after you separate them is fine. The wrong part is that the far particle “notices” or “feels” what you do to the near one. If that were true, you could use it to send messages faster than light, and quantum mechanics doesn’t allow that.\n\nTo show it, call the two people Alice (near particle) and Bob (far particle). Everything Bob can measure on his own particle depends only on his reduced state $\\rho_B = \\operatorname{Tr}_A \\rho_{AB}$, since the probability of any outcome $M$ is $\\operatorname{Tr}(M\\rho_B)$. So it is enough to check that $\\rho_B$ doesn’t change when Alice does something:\n\n- If Alice applies a unitary $U$ to her particle, then $\\operatorname{Tr}_A[(U\\otimes I)\\rho_{AB}(U^\\dagger\\otimes I)] = \\operatorname{Tr}_A[(U^\\dagger U\\otimes I)\\rho_{AB}] = \\rho_B$. This works because the partial trace over A lets you move $U$ around, as in the cyclic property.\n- If Alice measures with projectors $P_k$ and doesn’t tell Bob the result, then $\\sum_k \\operatorname{Tr}_A[(P_k\\otimes I)\\rho_{AB}(P_k\\otimes I)] = \\operatorname{Tr}_A[(\\sum_k P_k\\otimes I)\\rho_{AB}] = \\rho_B$, because $\\sum_k P_k = I$.\n\nSo Bob sees exactly the same statistics whatever Alice did, and his particle doesn’t “notice” anything. For example, if they share a singlet, Bob’s particle is $I/2$ (completely random) before and after.\n\nTeleportation shows the same thing. Alice measures her two qubits (the one she wants to send and her half of the pair) and gets one of 4 results, each with probability $\\tfrac14$. Depending on the result $ab$, Bob’s qubit is $X^b Z^a\\lvert\\psi\\rangle$. But Bob doesn’t know $ab$ yet, so from his side the state is the average $$\\tfrac14\\left(\\psi + X\\psi X + Z\\psi Z + Y\\psi Y\\right) = I/2,$$ which has nothing to do with $\\psi$. He only gets $\\lvert\\psi\\rangle$ after Alice sends him the two bits by a normal channel, at most at the speed of light, and her original gets destroyed by her measurement. So entanglement is needed for teleportation, but it doesn’t work by the other particle instantly “feeling” anything.",
        "correctPart": "“Two particles that have interacted can stay entangled even if you send one very far away. But doing something to one of them doesn’t change anything you can see in the other one; the connection only shows up as correlations when you compare results later. Teleportation uses this entanglement plus two normal bits of information sent at most at the speed of light, and it destroys the original.”",
        "sources": [
          "R. de Wolf, Quantum Computing: Lecture Notes, §17.1 and Exercise 18.7 (no-signalling); §1.5 (teleportation). arXiv:1907.09415",
          "M. M. Wilde, Quantum Information Theory, 2nd ed., Cambridge University Press, 2017, §6.2.4 (teleportation)."
        ]
      }
    ]
  },
  {
    "youtubeId": "bkUjjTwluQI",
    "title": "Física cuántica: los conceptos básicos en 25 minutos | QuantumFracture",
    "shortTitle": "QuantumFracture",
    "language": "ES",
    "duration": 1562,
    "speaker": {
      "name": "José Luis Crespo",
      "credentials": "graduate in physics (Autonomous University of Madrid). Science communicator, creator of the YouTube channel QuantumFracture, the first Spanish science outreach channel to reach one million subscribers (2018). Makes videos about the research of the Instituto de Física Teórica (IFT UAM-CSIC). Awarded the Premio de Divulgación Científica del Centro Nacional de Física de Partículas, Astropartículas y Nuclear (CPAN, 2014)",
      "sources": [
        {
          "label": "Wikipedia",
          "url": "https://es.wikipedia.org/wiki/Jos%C3%A9_Luis_Crespo_Cepeda"
        }
      ]
    },
    "errors": [
      {
        "number": 1,
        "category": "T2",
        "severity": "core",
        "title": "Incorrect definition of superposition",
        "intervals": [
          {
            "start": 568,
            "end": 572
          }
        ],
        "claim": "Superposiciones. Dos valores contradictorios ocurriendo a la vez.",
        "explanation": "The phrase defines superposition as two mutually exclusive measurement outcomes occurring simultaneously. This is incorrect. Mathematically, a superposition is a single quantum state expressed as a linear combination of two or more states in a chosen basis. For example, \\(\\ket{+}=(\\ket{0}+\\ket{1})/\\sqrt{2}\\) contains both \\(\\ket{0}\\) and \\(\\ket{1}\\) as components, but measuring it in the computational basis yields only one outcome per run, either \\(0\\) or \\(1\\), each with probability \\(1/2\\).",
        "correctPart": "“A superposition is one single, well-defined state that combines several possibilities. When it is measured, only one of them appears, each with a certain probability.”",
        "sources": [
          "Master's degree in Quantum Information and Photonics, Quantum Photonics course, UD2: Field Quantization."
        ]
      },
      {
        "number": 2,
        "category": "T2",
        "severity": "core",
        "title": "Incorrect definition of indistinguishability",
        "intervals": [
          {
            "start": 1147,
            "end": 1170
          }
        ],
        "claim": "Si tienes dos electrones, esas superposiciones se solapan, y al final no sabes donde esta uno y donde esta el otro, para saberlo habría que violar el principio de incertidumbre, lo que es imposible, por ende ambos son indistingibles.",
        "explanation": "The uncertainty principle has nothing to do with the indistinguishability of particles, that depends on the spatial overlap of their wave functions. If the wave functions overlap, labels cannot be assigned uniquely to one of them. If they do not overlap, the electrons can be labelled by their locations, for example as Up and Down.\n\n[[figure:scattering]]\n\nFor example, consider two electrons with the same spin, emitted by different sources and labelled as before.\n\nTheir wave functions overlap in the scattering region, so after the scattering region it cannot be known which electron followed each path. Thus the outgoing state is expressed as an antisymmetric superposition of the two possible assignments: \\[ \\ket{\\Psi_{\\mathrm{out}}} = \\frac{1}{\\sqrt{2}} \\left(\\ket{Up}_1\\ket{Down}_2 - \\ket{Down}_1\\ket{Up}_2\\right). \\]",
        "correctPart": "“Electrons are indistinguishable because they are identical particles: when their waves overlap there is no way, even in principle, to tell which one is which.”",
        "figures": {
          "scattering": {
            "src": "assets/img/figuras/electrones-solapamiento.svg",
            "alt": "Two electrons, labelled Up and Down, enter a scattering region where their wave functions overlap, and leave through Output 1 and Output 2; after the overlap it cannot be told which electron took which output."
          }
        },
        "sources": [
          "Bachelor's degree in Physics Engineering, Advanced Quantum Mechanics course, UD5: Identical Particles."
        ]
      },
      {
        "number": 3,
        "category": "T4",
        "severity": "core",
        "title": "Incorrect description of the quantum teleportation algorithm",
        "intervals": [
          {
            "start": 1354,
            "end": 1391
          }
        ],
        "claim": "Ya vimos que era posible superponer juntos al gato y al perro de Schrödinger para que se influyan a distancia. Si Alice se queda el gato y Bob al perro pueden usarlos para comunicarse. Pon que Alice tiene otro perro y quiere enviarle a Bob los detalles de su estado cuántico. Si lo pone con el gato y realiza una medida conjunta, el perro de Bob pasará a estar en el mismo estado que el de Alice al instante. Bueno, casi en el mismo estado. Para completar la transformación, Alice debe mandarle a Bob los resultados de su medida por WhatsApp, teléfono o paloma mensajera. Y eso impide superar la velocidad de la luz.",
        "explanation": "The video says that the two entangled particles influence each other at a distance and that the state arrives at Bob's side instantly, or almost. Neither is true.\n\nAlice performs a Bell measurement on the particle she wants to send and her half of the pair. It has four equally likely outcomes. After it, Bob's qubit is in one of four states, $\\lvert\\psi\\rangle$, $X\\lvert\\psi\\rangle$, $Z\\lvert\\psi\\rangle$ or $XZ\\lvert\\psi\\rangle$, each with probability $1/4$.\n\nWithout Alice's two bits, Bob does not know which one he has, so his state is the average $$\\rho_B = \\tfrac14\\left(\\lvert\\psi\\rangle\\langle\\psi\\rvert + X\\lvert\\psi\\rangle\\langle\\psi\\rvert X + Z\\lvert\\psi\\rangle\\langle\\psi\\rvert Z + XZ\\lvert\\psi\\rangle\\langle\\psi\\rvert ZX\\right) = \\tfrac{I}{2}.$$ This is the same whatever $\\lvert\\psi\\rangle$ was, so nothing Bob measures carries any information about $\\lvert\\psi\\rangle$. Nothing has been transmitted yet.\n\nOnly after the two classical bits arrive, at most at the speed of light, can Bob apply the correction $X$ and/or $Z$ and obtain $\\lvert\\psi\\rangle$. Alice's original is destroyed by her measurement, as required by the no-cloning theorem.\n\nSee also [Error 4 of Ángel Ballesteros' video](#eQURHg6nYik/4).",
        "correctPart": "“Alice and Bob share an entangled pair. Alice measures the system she wants to send together with her half of the pair, which destroys her original, and sends the two-bit result to Bob by an ordinary channel. With those two bits Bob corrects his half of the pair, which ends up in the original state. Before the bits arrive, Bob's particle carries no information, so nothing travels faster than light.”",
        "sources": [
          "Master's degree in Quantum Information and Photonics, Quantum Computing and Programming course, UD2: Quantum Algorithms and Protocols."
        ]
      }
    ]
  }
];
