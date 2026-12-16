import { RELIC_DEFINITIONS, type RelicId } from '../game/relics';
import type { ScenarioId } from '../game/types';
import { LordPortrait } from './LordPortrait';

interface RelicIllustrationProps {
  relicId: RelicId;
  scenarioId?: ScenarioId;
  className?: string;
}

function renderRelicArtwork(relicId: RelicId) {
  switch (relicId) {
    // =========================================================================
    // ① 실물 보물 5종 (기존 보물 SVG 일러스트 그대로 유지)
    // =========================================================================
    case 'lubu':
      // 적토마와 방천화극: 붉은 적토마 실루엣 + 초승달 쌍월 방천화극
      return (
        <g>
          {/* Crimson aura */}
          <circle cx="58" cy="60" r="42" fill="#9e2a22" fillOpacity="0.13" />
          {/* Red Hare rearing horse silhouette */}
          <path
            d="M26 88 C25 74 31 63 39 55 L36 44 L43 40 L48 31 L55 34 L53 41 C61 42 68 48 70 57 C72 64 68 72 62 77 L68 92 L60 93 L54 80 L43 81 L38 93 L30 93 L34 79 Z"
            fill="#9b1c1c"
            stroke="#2a1210"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Flowing fiery mane */}
          <path
            d="M45 36 C36 37 30 43 28 51 C34 49 38 49 41 51"
            fill="#d97706"
            stroke="#2a1210"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <circle cx="51" cy="39" r="1.8" fill="#fef08a" />
          {/* Sky Piercer Halberd (방천화극) diagonal */}
          <line
            x1="28"
            y1="98"
            x2="90"
            y2="20"
            stroke="#3b2314"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <line
            x1="30"
            y1="96"
            x2="89"
            y2="21"
            stroke="#b45309"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          {/* Spear tip */}
          <path
            d="M87 24 L98 11 L92 28 Z"
            fill="#e5e7eb"
            stroke="#1f2937"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Twin crescent blades */}
          <path
            d="M79 29 C90 25 99 34 94 45 C89 49 81 47 75 42 C83 43 88 39 87 34 C86 31 82 30 79 29 Z"
            fill="#f3f4f6"
            stroke="#1f2937"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M78 29 C70 19 59 22 58 32 C60 39 67 43 74 42 C67 38 66 32 70 29 C73 27 76 28 78 29 Z"
            fill="#e5e7eb"
            stroke="#1f2937"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          {/* Red tassel */}
          <path
            d="M74 41 C70 49 73 56 67 62 C74 60 79 54 78 45 Z"
            fill="#dc2626"
            stroke="#450a0a"
            strokeWidth="1.6"
          />
          <circle cx="76" cy="40" r="3.2" fill="#f59e0b" stroke="#2a1210" strokeWidth="1.6" />
        </g>
      );

    case 'yuanshu':
      // 전국옥새: 비취·황금 옥새 + 원술이 놓치고 간 꿀물 단지
      return (
        <g>
          <circle cx="60" cy="60" r="42" fill="#d97706" fillOpacity="0.14" />
          {/* Cute ceramic honey-water jar (left) */}
          <ellipse
            cx="40"
            cy="72"
            rx="18"
            ry="19"
            fill="#d9cbb3"
            stroke="#2c2016"
            strokeWidth="2.3"
          />
          <rect
            x="29"
            y="49"
            width="22"
            height="7"
            rx="3"
            fill="#b08968"
            stroke="#2c2016"
            strokeWidth="2.2"
          />
          {/* Dripping golden honey */}
          <path
            d="M31 55 C31 61 35 62 35 57 C35 63 40 65 41 58 C42 62 47 62 48 55 Z"
            fill="#f59e0b"
            stroke="#78350f"
            strokeWidth="1.5"
          />
          {/* Diamond label on jar */}
          <polygon
            points="40,63 48,72 40,81 32,72"
            fill="#fef3c7"
            stroke="#92400e"
            strokeWidth="1.6"
          />
          <circle cx="40" cy="72" r="2.6" fill="#d97706" />
          {/* Imperial Jade Seal (right) */}
          <rect
            x="56"
            y="58"
            width="36"
            height="28"
            rx="3.5"
            fill="#15803d"
            stroke="#1e293b"
            strokeWidth="2.4"
          />
          <rect
            x="60"
            y="62"
            width="28"
            height="20"
            rx="2"
            fill="#22c55e"
            fillOpacity="0.35"
            stroke="#dcfce7"
            strokeWidth="1"
          />
          {/* Vermilion stamp base */}
          <rect
            x="56"
            y="82"
            width="36"
            height="5"
            rx="1.5"
            fill="#dc2626"
            stroke="#2c2016"
            strokeWidth="1.8"
          />
          {/* Golden coiled dragon knob */}
          <path
            d="M62 58 C61 46 68 39 74 39 C81 39 87 46 86 58 Z"
            fill="#f59e0b"
            stroke="#2c2016"
            strokeWidth="2.3"
          />
          <circle cx="71" cy="47" r="2" fill="#78350f" />
          <circle cx="78" cy="47" r="2" fill="#78350f" />
          <path d="M68 39 L74 31 L80 39" fill="#fbbf24" stroke="#2c2016" strokeWidth="1.9" />
          {/* Sparkles */}
          <path d="M90 30 L92 35 L97 37 L92 39 L90 44 L88 39 L83 37 L88 35 Z" fill="#f59e0b" />
        </g>
      );

    case 'yellow_turban':
      // 태평요술서: 노란 부적과 신비한 두루마리 비급
      return (
        <g>
          <circle cx="60" cy="60" r="42" fill="#eab308" fillOpacity="0.15" />
          {/* Open bamboo/silk scroll */}
          <rect
            x="24"
            y="34"
            width="56"
            height="52"
            rx="3"
            fill="#fef3c7"
            stroke="#3f2b0d"
            strokeWidth="2.3"
          />
          {/* Left & right scroll rollers */}
          <rect
            x="19"
            y="29"
            width="8"
            height="62"
            rx="3"
            fill="#92400e"
            stroke="#291a06"
            strokeWidth="2.1"
          />
          <rect
            x="77"
            y="29"
            width="8"
            height="62"
            rx="3"
            fill="#b45309"
            stroke="#291a06"
            strokeWidth="2.1"
          />
          {/* Bagua / Taoist circle on scroll */}
          <circle
            cx="50"
            cy="60"
            r="15"
            fill="#fde68a"
            stroke="#9a3412"
            strokeWidth="1.8"
          />
          <path
            d="M50 45 A7.5 7.5 0 0 1 50 60 A7.5 7.5 0 0 0 50 75 A15 15 0 0 1 50 45 Z"
            fill="#b45309"
          />
          <circle cx="50" cy="52.5" r="2.2" fill="#fef3c7" />
          <circle cx="50" cy="67.5" r="2.2" fill="#b45309" />
          {/* Floating yellow talisman (노란 부적) */}
          <g transform="rotate(14 82 54)">
            <rect
              x="68"
              y="26"
              width="26"
              height="48"
              rx="2"
              fill="#facc15"
              stroke="#3f2b0d"
              strokeWidth="2.2"
            />
            <path
              d="M81 33 L77 41 L85 44 L77 52 L84 57 L79 66"
              fill="none"
              stroke="#dc2626"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </g>
      );

    case 'wei':
      // 맹덕신서: 푸른 비단 끈으로 엮은 죽간(竹簡) 병법서와 붓
      return (
        <g>
          <circle cx="60" cy="60" r="42" fill="#255a8a" fillOpacity="0.14" />
          {/* Bamboo slips military tome */}
          {[24, 34, 44, 54, 64, 74].map((x, idx) => (
            <rect
              key={x}
              x={x}
              y={32 + (idx % 2)}
              width="9"
              height="54"
              rx="2"
              fill={idx % 2 === 0 ? '#e6cfa3' : '#d8bc88'}
              stroke="#2a2118"
              strokeWidth="2"
            />
          ))}
          {/* Indigo silk binding cords */}
          <line x1="22" y1="43" x2="85" y2="43" stroke="#1d4ed8" strokeWidth="3" />
          <line x1="22" y1="75" x2="85" y2="75" stroke="#1d4ed8" strokeWidth="3" />
          {/* Ink brush strokes on slips */}
          <path
            d="M38 49 V68 M48 51 V66 M58 48 V69 M68 52 V65"
            stroke="#1e293b"
            strokeWidth="2"
            strokeLinecap="round"
          />
          {/* Scholar's calligraphy brush */}
          <line
            x1="94"
            y1="24"
            x2="70"
            y2="78"
            stroke="#1e3a8a"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <path
            d="M70 78 L63 92 C69 91 73 87 73 80 Z"
            fill="#111827"
            stroke="#111827"
            strokeWidth="1.5"
          />
        </g>
      );

    case 'zhugeliang':
      // 목우유마: 톱니 기관이 달린 나무 황소 수레와 군량 포대
      return (
        <g>
          <circle cx="60" cy="60" r="42" fill="#1e7a53" fillOpacity="0.14" />
          {/* Grain sack on ox's back */}
          <ellipse
            cx="63"
            cy="44"
            rx="16"
            ry="11"
            fill="#fde68a"
            stroke="#3f2b0d"
            strokeWidth="2.2"
          />
          <path d="M58 35 L63 40 L68 35" fill="none" stroke="#b45309" strokeWidth="2" />
          {/* Wooden Ox mechanical body */}
          <rect
            x="40"
            y="48"
            width="44"
            height="24"
            rx="5"
            fill="#92400e"
            stroke="#261607"
            strokeWidth="2.4"
          />
          {/* Wooden ox head & curved horns */}
          <path
            d="M25 50 L41 46 L41 65 L27 62 Z"
            fill="#b45309"
            stroke="#261607"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <path
            d="M31 47 C27 38 32 33 38 35"
            fill="none"
            stroke="#fef3c7"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="32" cy="54" r="2" fill="#fef08a" />
          {/* Mechanical bronze gear at center */}
          <circle cx="62" cy="60" r="7" fill="#f59e0b" stroke="#261607" strokeWidth="2" />
          <circle cx="62" cy="60" r="2.5" fill="#78350f" />
          {/* Wooden legs & cart wheel */}
          <rect x="44" y="72" width="6" height="16" rx="2" fill="#78350f" stroke="#261607" strokeWidth="2" />
          <circle cx="75" cy="78" r="10" fill="#d97706" stroke="#261607" strokeWidth="2.3" />
          <circle cx="75" cy="78" r="3" fill="#261607" />
        </g>
      );

    // =========================================================================
    // ② 명분 · 문벌 계승 2종 (상징 군기 · 귀족 관모 문장)
    // =========================================================================
    case 'shu':
      // 한실 정통 명분과 인덕: 펄럭이는 '漢(한)' 정통 군기와 환호하며 모여드는 백성·의병 실루엣
      return (
        <g>
          <circle cx="60" cy="60" r="42" fill="#2e7d4f" fillOpacity="0.14" />
          {/* Warm golden halo of popular support */}
          <circle cx="62" cy="48" r="24" fill="#fde68a" fillOpacity="0.55" />
          {/* Fluttering Emerald- & Gold-trimmed '漢' Banner */}
          <path
            d="M38 25 C52 21 66 29 88 24 L84 58 C66 63 52 54 38 59 Z"
            fill="#1f6f46"
            stroke="#16291e"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          {/* Gold border trim & swallowtail streamer */}
          <path
            d="M41 29 C53 26 65 32 84 28 M41 55 C53 51 65 58 81 54"
            fill="none"
            stroke="#fbbf24"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <path
            d="M86 27 L97 23 L91 34 L98 43 L85 43"
            fill="#dc2626"
            stroke="#2c120e"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          {/* Bold '漢' character in gold-ivory */}
          <text
            x="61"
            y="48"
            textAnchor="middle"
            fill="#fef3c7"
            stroke="#143322"
            strokeWidth="0.7"
            fontSize="21"
            fontWeight="900"
            fontFamily="serif"
          >
            漢
          </text>
          {/* Tall lacquered flagpole & spear finial */}
          <line x1="36" y1="19" x2="36" y2="94" stroke="#3b2314" strokeWidth="3.8" strokeLinecap="round" />
          <path d="M36 13 L40 21 L32 21 Z" fill="#f59e0b" stroke="#261607" strokeWidth="1.6" />
          <path d="M36 22 C30 25 27 30 25 35" fill="none" stroke="#dc2626" strokeWidth="2.4" strokeLinecap="round" />
          {/* Cheering people & volunteer militia silhouettes gathering below */}
          {/* Militia spears raised */}
          <line x1="25" y1="64" x2="29" y2="88" stroke="#3b2314" strokeWidth="2" strokeLinecap="round" />
          <polygon points="24,60 28,65 23,66" fill="#e5e7eb" stroke="#1f2937" strokeWidth="1" />
          <line x1="91" y1="62" x2="87" y2="88" stroke="#3b2314" strokeWidth="2" strokeLinecap="round" />
          <polygon points="92,58 93,64 88,63" fill="#e5e7eb" stroke="#1f2937" strokeWidth="1" />
          {/* Left villager cheering */}
          <circle cx="46" cy="73" r="4.6" fill="#2c3e30" />
          <path
            d="M37 92 C38 82 42 79 46 79 C50 79 53 82 55 92 Z"
            fill="#2e593f"
            stroke="#16231b"
            strokeWidth="1.8"
          />
          <path d="M39 81 L32 71 M52 81 L57 71" stroke="#2c3e30" strokeWidth="2.4" strokeLinecap="round" />
          {/* Center volunteer raising both arms */}
          <circle cx="63" cy="70" r="5" fill="#1e2f23" />
          <path
            d="M53 93 C54 81 58 77 63 77 C68 77 72 81 73 93 Z"
            fill="#1f6f46"
            stroke="#122117"
            strokeWidth="1.9"
          />
          <path d="M56 79 L50 67 M70 79 L76 66" stroke="#1e2f23" strokeWidth="2.6" strokeLinecap="round" />
          {/* Right villager cheering */}
          <circle cx="80" cy="74" r="4.5" fill="#2c3e30" />
          <path
            d="M71 92 C72 83 76 80 80 80 C84 80 88 83 89 92 Z"
            fill="#3b6e4c"
            stroke="#16231b"
            strokeWidth="1.8"
          />
          <path d="M85 81 L91 71" stroke="#2c3e30" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );

    case 'yuanshao':
      // 사세삼공의 문벌과 명망: 금빛 명문 귀족 관모(면류/진현관)와 사방에서 공물을 바치는 하북 가문 문장
      return (
        <g>
          <circle cx="60" cy="60" r="43" fill="#137a63" fillOpacity="0.14" />
          {/* Hebei aristocratic octagonal clan crest ring */}
          <polygon
            points="60,18 82,27 92,49 83,73 60,84 37,73 28,49 38,27"
            fill="#e6f4ee"
            fillOpacity="0.65"
            stroke="#0f766e"
            strokeWidth="2.2"
          />
          <circle cx="60" cy="52" r="24" fill="none" stroke="#d97706" strokeWidth="1.5" strokeDasharray="3 2" />
          {/* Four-direction tribute rays & golden ingots converging toward clan */}
          <path
            d="M22 51 H33 M87 51 H98 M60 85 V95"
            stroke="#b45309"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          {/* Left, right, bottom tribute ingots (공물 금원보) */}
          <path
            d="M22 76 L39 76 L36 83 L25 83 Z"
            fill="#fbbf24"
            stroke="#422006"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <ellipse cx="30.5" cy="75.5" rx="4.5" ry="2.5" fill="#fef08a" stroke="#422006" strokeWidth="1.4" />
          <path
            d="M81 76 L98 76 L95 83 L84 83 Z"
            fill="#fbbf24"
            stroke="#422006"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <ellipse cx="89.5" cy="75.5" rx="4.5" ry="2.5" fill="#fef08a" stroke="#422006" strokeWidth="1.4" />
          <path
            d="M49 84 L71 84 L67 92 L53 92 Z"
            fill="#f59e0b"
            stroke="#422006"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <ellipse cx="60" cy="83.5" rx="6" ry="3" fill="#fef08a" stroke="#422006" strokeWidth="1.5" />
          {/* Dignified Golden Aristocratic Crown (진현관/면류관) at center */}
          {/* Flat ceremonial top board (면판) */}
          <polygon
            points="33,34 60,27 87,34 60,41"
            fill="#1f2937"
            stroke="#b45309"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Hanging jade bead strings (면류 구슬발) */}
          {[38, 44, 50, 70, 76, 82].map((bx) => (
            <g key={bx}>
              <line x1={bx} y1="36" x2={bx} y2="47" stroke="#d97706" strokeWidth="1.3" />
              <circle cx={bx} cy="42" r="1.4" fill="#fef08a" />
              <circle cx={bx} cy="47" r="1.6" fill="#10b981" />
            </g>
          ))}
          {/* Golden Jin-Xian Crown body */}
          <path
            d="M43 64 L45 43 C51 39 69 39 75 43 L77 64 Z"
            fill="#f59e0b"
            stroke="#291805"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          {/* Three noble rank ridges (삼공 3량 금관 문양) */}
          <path
            d="M52 42 V63 M60 40 V63 M68 42 V63"
            stroke="#78350f"
            strokeWidth="2"
            strokeLinecap="round"
          />
          {/* Jade headband & long golden hairpin (옥잠) */}
          <line x1="34" y1="57" x2="86" y2="57" stroke="#fbbf24" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="33" cy="57" r="2.5" fill="#10b981" stroke="#142824" strokeWidth="1.4" />
          <circle cx="87" cy="57" r="2.5" fill="#10b981" stroke="#142824" strokeWidth="1.4" />
          <rect
            x="41"
            y="62"
            width="38"
            height="7"
            rx="2"
            fill="#0f766e"
            stroke="#142824"
            strokeWidth="2"
          />
          <circle cx="60" cy="65.5" r="2.3" fill="#fef08a" />
        </g>
      );

    // =========================================================================
    // ③ 정예 군세 편입 4종 (기병·창진·수군 선단·한실 금군)
    // =========================================================================
    case 'dongzhuo':
      // 서량 철기군과 군자금: 철갑 투구를 쓴 서량 중장기병 마상 실루엣과 군자금 궤짝
      return (
        <g>
          <circle cx="58" cy="58" r="43" fill="#6b1d3a" fillOpacity="0.15" />
          {/* Heavy cavalry Lance thrust forward */}
          <line x1="18" y1="57" x2="97" y2="33" stroke="#2c1620" strokeWidth="3.6" strokeLinecap="round" />
          <polygon points="94,30 104,31 96,38" fill="#e5e7eb" stroke="#1f2937" strokeWidth="1.6" />
          <path d="M85 37 L92 45 L81 44 Z" fill="#9f1239" />
          {/* Armored Xiliang Warhorse silhouette */}
          <path
            d="M22 86 L27 68 C29 59 37 54 47 54 L63 53 L71 40 L79 38 L85 47 L79 54 C81 61 78 68 73 73 L77 89 L70 89 L66 75 L41 76 L35 89 L28 89 L32 74 Z"
            fill="#3b1525"
            stroke="#17070e"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          {/* Iron horse-barding plates (마갑) */}
          <path
            d="M71 40 L79 38 L84 46 L76 49 Z"
            fill="#9ca3af"
            stroke="#1f2937"
            strokeWidth="1.6"
          />
          <path
            d="M36 58 H67 L64 71 H34 Z"
            fill="#6b1d3a"
            stroke="#fbbf24"
            strokeWidth="1.5"
          />
          {/* Horned Iron-Helmed Xiliang Heavy Rider */}
          <path
            d="M44 55 L46 37 L61 37 L64 55 Z"
            fill="#4b5563"
            stroke="#111827"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          {/* Helmet + curved Xiliang horns + crimson plume */}
          <path
            d="M47 36 C47 28 59 28 59 36 Z"
            fill="#9ca3af"
            stroke="#111827"
            strokeWidth="2"
          />
          <path
            d="M47 32 C41 28 39 23 42 19 M59 32 C65 28 67 23 64 19"
            fill="none"
            stroke="#fbbf24"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path d="M53 27 C48 21 43 20 38 23" fill="none" stroke="#dc2626" strokeWidth="2.6" strokeLinecap="round" />
          {/* Foreground Meiwu War-Chest overflowing with gold (군자금 궤짝) */}
          <ellipse cx="75" cy="73" rx="12" ry="5" fill="#fbbf24" stroke="#78350f" strokeWidth="1.6" />
          <circle cx="70" cy="72" r="3.5" fill="#fef08a" stroke="#78350f" strokeWidth="1.2" />
          <circle cx="80" cy="72" r="3.5" fill="#fde047" stroke="#78350f" strokeWidth="1.2" />
          <rect
            x="60"
            y="74"
            width="31"
            height="19"
            rx="2.5"
            fill="#581c34"
            stroke="#1f0a12"
            strokeWidth="2.2"
          />
          <rect x="60" y="74" width="5" height="19" fill="#d97706" stroke="#1f0a12" strokeWidth="1.4" />
          <rect x="86" y="74" width="5" height="19" fill="#d97706" stroke="#1f0a12" strokeWidth="1.4" />
          <rect x="72" y="79" width="7" height="8" rx="1.5" fill="#fbbf24" stroke="#1f0a12" strokeWidth="1.5" />
        </g>
      );

    case 'sunjian':
      // 강동 맹호의 결사 기풍: 포효하는 맹호 군기와 전방으로 내뻗은 결사 선봉 창진
      return (
        <g>
          <circle cx="60" cy="60" r="43" fill="#c84b31" fillOpacity="0.15" />
          {/* Crimson & Gold Roaring Fierce Tiger War Banner */}
          <line x1="28" y1="18" x2="28" y2="94" stroke="#3b2012" strokeWidth="3.8" strokeLinecap="round" />
          <polygon points="28,12 32,20 24,20" fill="#fbbf24" stroke="#2a1408" strokeWidth="1.5" />
          <path
            d="M30 22 C48 19 66 26 88 21 L83 58 C65 62 47 56 30 60 Z"
            fill="#b91c1c"
            stroke="#2a100c"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <path
            d="M33 26 C48 24 65 29 84 25 M33 55 C48 52 65 57 80 54"
            fill="none"
            stroke="#fbbf24"
            strokeWidth="1.6"
          />
          {/* Stylized Roaring Tiger Emblem on Banner */}
          <circle cx="57" cy="40" r="12" fill="#f59e0b" stroke="#291206" strokeWidth="2" />
          {/* Tiger ears */}
          <polygon points="47,32 45,25 52,29" fill="#f59e0b" stroke="#291206" strokeWidth="1.6" />
          <polygon points="67,32 69,25 62,29" fill="#f59e0b" stroke="#291206" strokeWidth="1.6" />
          {/* Forehead '王' stripes & fierce eyes */}
          <path d="M53 33 H61 M54 36 H60 M57 32 V37" stroke="#291206" strokeWidth="1.5" strokeLinecap="round" />
          <polygon points="50,39 55,41 51,42" fill="#fef08a" />
          <polygon points="64,39 59,41 63,42" fill="#fef08a" />
          {/* Roaring open fangs */}
          <path
            d="M51 45 H63 L61 51 H53 Z"
            fill="#450a0a"
            stroke="#291206"
            strokeWidth="1.4"
          />
          <polygon points="53,45 55,48 56,45" fill="#ffffff" />
          <polygon points="61,45 59,48 58,45" fill="#ffffff" />
          {/* Forward-Thrusting Vanguard Spear Phalanx (결사 선봉 창진) */}
          {[
            { y1: 71, x2: 96, y2: 53 },
            { y1: 81, x2: 101, y2: 64 },
            { y1: 91, x2: 96, y2: 76 },
          ].map((sp, i) => (
            <g key={i}>
              <line
                x1="20"
                y1={sp.y1}
                x2={sp.x2 - 8}
                y2={sp.y2 + 2}
                stroke="#431407"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              {/* Red vanguard tassel */}
              <path
                d={`M${sp.x2 - 12} ${sp.y2 + 3} C${sp.x2 - 16} ${sp.y2 + 9} ${sp.x2 - 13} ${sp.y2 + 12} ${sp.x2 - 19} ${sp.y2 + 14}`}
                fill="none"
                stroke="#ef4444"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              {/* Gleaming steel spearhead */}
              <polygon
                points={`${sp.x2 - 10},${sp.y2 - 2} ${sp.x2 + 3},${sp.y2 - 2} ${sp.x2 - 7},${sp.y2 + 6}`}
                fill="#f3f4f6"
                stroke="#1f2937"
                strokeWidth="1.7"
                strokeLinejoin="round"
              />
            </g>
          ))}
        </g>
      );

    case 'wu':
      // 강동 수군과 화공 선단: 장강 파도 위를 가르는 오나라 붉은 화공선 선단
      return (
        <g>
          <circle cx="60" cy="60" r="43" fill="#b5382a" fillOpacity="0.14" />
          {/* Escort Wu warship in background left */}
          <g opacity="0.88">
            <line x1="36" y1="31" x2="36" y2="57" stroke="#2c160c" strokeWidth="2.2" />
            <path
              d="M36 33 L51 41 L36 51 Z"
              fill="#b91c1c"
              stroke="#3b0d0c"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            <path
              d="M20 57 L53 57 L47 65 L25 65 Z"
              fill="#6c2e14"
              stroke="#271107"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </g>
          {/* Lead Blazing Wu Fire-Ship cutting forward */}
          <line x1="65" y1="22" x2="65" y2="69" stroke="#27130a" strokeWidth="3" strokeLinecap="round" />
          {/* Square battlemented Wu crimson main sail */}
          <path
            d="M47 28 C58 25 71 25 81 29 L78 55 C67 52 57 52 49 55 Z"
            fill="#dc2626"
            stroke="#3b0a0a"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Horizontal bamboo sail battens */}
          <line x1="49" y1="37" x2="80" y2="37" stroke="#fde68a" strokeWidth="1.5" />
          <line x1="49" y1="46" x2="79" y2="46" stroke="#fde68a" strokeWidth="1.5" />
          {/* Wu banner pennant at mast top */}
          <path d="M65 21 L79 24 L65 27 Z" fill="#fbbf24" stroke="#422006" strokeWidth="1.3" />
          {/* Roaring fire-prow flames surging ahead at the bow */}
          <path
            d="M77 67 C76 54 83 45 88 37 C90 46 95 44 96 36 C101 47 101 59 94 69 Z"
            fill="#f97316"
            stroke="#7c2d12"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path
            d="M82 68 C82 59 86 53 90 48 C92 54 94 60 92 68 Z"
            fill="#fde047"
          />
          {/* High-prowed warship hull */}
          <path
            d="M32 67 L96 65 L86 80 L41 80 Z"
            fill="#7c2d12"
            stroke="#231007"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <line x1="40" y1="72" x2="88" y2="71" stroke="#fbbf24" strokeWidth="1.6" />
          {/* Dynamic Yangtze River surging blue-teal waves */}
          <path
            d="M17 81 C26 76 34 84 43 79 C52 74 60 84 69 79 C78 74 86 84 96 78 L99 90 L17 90 Z"
            fill="#1d6f8a"
            fillOpacity="0.82"
            stroke="#0f3d4c"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M22 87 C32 83 41 90 51 86 C61 82 71 90 81 86 C88 83 94 86 99 88"
            fill="none"
            stroke="#e0f2fe"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </g>
      );

    case 'luzhi':
      // 한실 정예 금군의 귀순: 황금 투구와 갑주를 갖춘 한실 금군 창병 대열과 귀순 깃발
      return (
        <g>
          <circle cx="60" cy="60" r="43" fill="#d97706" fillOpacity="0.16" />
          {/* Upright Imperial Guard spears standing in disciplined formation */}
          {[28, 42, 78, 90].map((sx) => (
            <g key={sx}>
              <line x1={sx} y1="22" x2={sx} y2="91" stroke="#3b2314" strokeWidth="2.5" strokeLinecap="round" />
              <polygon
                points={`${sx},14 ${sx + 3.5},23 ${sx - 3.5},23`}
                fill="#f3f4f6"
                stroke="#1f2937"
                strokeWidth="1.4"
              />
              <circle cx={sx} cy="24" r="2.1" fill="#dc2626" />
            </g>
          ))}
          {/* Allegiance Banner (귀순 깃발) raised behind formation */}
          <line x1="60" y1="15" x2="60" y2="54" stroke="#3b2314" strokeWidth="3" strokeLinecap="round" />
          <path
            d="M61 18 C71 16 80 21 90 18 L87 38 C78 41 70 36 61 39 Z"
            fill="#b91c1c"
            stroke="#2c1208"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M64 22 H85 M64 35 H84" stroke="#fbbf24" strokeWidth="1.4" />
          <circle cx="74" cy="28.5" r="3.5" fill="#fde047" />
          {/* Three Golden-Helmed & Lamellar-Armored Han Imperial Guardsmen */}
          {[
            { cx: 38, cy: 61, scale: 0.92 },
            { cx: 82, cy: 61, scale: 0.92 },
            { cx: 60, cy: 58, scale: 1.05 },
          ].map((g, idx) => (
            <g
              key={idx}
              transform={`translate(${g.cx}, ${g.cy}) scale(${g.scale})`}
            >
              {/* Crimson cloak shoulders */}
              <path
                d="M-15 30 L-13 11 C-8 7 8 7 13 11 L15 30 Z"
                fill="#991b1b"
                stroke="#291306"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              {/* Golden lamellar chest armor */}
              <rect
                x="-11"
                y="11"
                width="22"
                height="19"
                rx="3"
                fill="#f59e0b"
                stroke="#291306"
                strokeWidth="2"
              />
              <path
                d="M-10 17 H10 M-10 23 H10 M-4 11 V30 M4 11 V30"
                stroke="#78350f"
                strokeWidth="1.3"
              />
              {/* Guard face */}
              <rect
                x="-6.5"
                y="-1"
                width="13"
                height="11"
                rx="3"
                fill="#f3d2b3"
                stroke="#291306"
                strokeWidth="1.7"
              />
              {/* Winged Golden Imperial Helmet */}
              <path
                d="M-9 -1 C-9 -10 9 -10 9 -1 Z"
                fill="#fbbf24"
                stroke="#291306"
                strokeWidth="2"
              />
              <path d="M-11 0 L-8 -6 L-7 3 Z M11 0 L8 -6 L7 3 Z" fill="#f59e0b" stroke="#291306" strokeWidth="1.4" />
              <polygon points="0,-15 3,-9 -3,-9" fill="#dc2626" stroke="#291306" strokeWidth="1.3" />
            </g>
          ))}
        </g>
      );

    // =========================================================================
    // ④ 병략 · 비기 체득 4종 (번개 강습 창끝·낭고 성벽·연영 화계·등갑 방패진과 대화염)
    // =========================================================================
    case 'sunce':
      // 소패왕의 전광석화 강습술: 붉은 번개 궤적을 그리며 적진을 꿰뚫는 돌격 기병 창끝 엠블럼
      return (
        <g>
          <circle cx="60" cy="60" r="43" fill="#d94826" fillOpacity="0.15" />
          {/* Shattered enemy barricade arcs pierced by the charge */}
          <path
            d="M73 22 C87 33 93 51 87 71"
            fill="none"
            stroke="#7c2d12"
            strokeOpacity="0.45"
            strokeWidth="2.4"
            strokeDasharray="6 4"
          />
          {/* Speed shockwave lines */}
          <line x1="18" y1="68" x2="46" y2="49" stroke="#f97316" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="26" y1="92" x2="58" y2="70" stroke="#f97316" strokeWidth="2.2" strokeLinecap="round" />
          {/* Jagged Crimson-Gold Lightning Bolt Trajectory */}
          <polygon
            points="18,86 48,57 41,51 74,29 67,44 53,53 59,59"
            fill="#dc2626"
            stroke="#3b0a06"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <polygon
            points="24,81 49,57 45,52 70,34 55,51 58,56"
            fill="#fde047"
          />
          {/* Razor-Sharp Charging Cavalry Lance Head breaking through */}
          <line
            x1="34"
            y1="82"
            x2="78"
            y2="36"
            stroke="#3b180c"
            strokeWidth="4.6"
            strokeLinecap="round"
          />
          {/* Flowing red tassel behind spear collar */}
          <path
            d="M71 42 C60 40 53 43 47 38 C55 34 65 34 74 39 Z"
            fill="#ef4444"
            stroke="#450a0a"
            strokeWidth="1.6"
          />
          <circle cx="74" cy="40" r="3.4" fill="#fbbf24" stroke="#291206" strokeWidth="1.7" />
          {/* Diamond-faceted steel lance point */}
          <polygon
            points="75,39 99,15 84,46 78,42"
            fill="#f9fafb"
            stroke="#111827"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <polygon points="78,40 99,15 84,46" fill="#d1d5db" />
          {/* Impact spark burst at tip */}
          <path
            d="M95 19 L102 12 M97 24 L104 25 M90 15 L89 8"
            stroke="#f59e0b"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </g>
      );

    case 'simayi':
      // 낭고의 견벽청야 반격책: 굳게 닫힌 철문 성벽 너머로 서늘하게 빛나는 늑대(낭고)의 두 눈
      return (
        <g>
          {/* Deep nocturnal indigo night-sky backdrop */}
          <circle cx="60" cy="58" r="44" fill="#0f2540" fillOpacity="0.9" />
          {/* Subtle cold mist behind wolf silhouette */}
          <ellipse cx="60" cy="40" rx="33" ry="16" fill="#1e40af" fillOpacity="0.28" />
          {/* Shadowy Wolf-Glance (낭고) head silhouette looming above battlements */}
          <path
            d="M31 54 L36 24 L48 33 C55 31 65 31 72 33 L84 24 L89 54 Z"
            fill="#0b1626"
            stroke="#475569"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Piercing, icy-golden Wolf Eyes gleaming in the dark */}
          <polygon
            points="39,39 53,44 44,47"
            fill="#fbbf24"
            stroke="#fef08a"
            strokeWidth="1"
          />
          <circle cx="46" cy="43.5" r="1.6" fill="#ffffff" />
          <polygon
            points="81,39 67,44 76,47"
            fill="#fbbf24"
            stroke="#fef08a"
            strokeWidth="1"
          />
          <circle cx="74" cy="43.5" r="1.6" fill="#ffffff" />
          {/* Towering Stone Fortress Battlements (성벽 여장) */}
          <path
            d="M20 55 H29 V61 H37 V55 H47 V61 H55 V55 H65 V61 H73 V55 H83 V61 H91 V55 H100 L97 93 H23 Z"
            fill="#334155"
            stroke="#0f172a"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          {/* Stone masonry lines */}
          <line x1="23" y1="68" x2="97" y2="68" stroke="#1e293b" strokeWidth="1.6" />
          <line x1="24" y1="80" x2="96" y2="80" stroke="#1e293b" strokeWidth="1.6" />
          {/* Tightly Barred Heavy Iron Fortress Gate (굳게 닫힌 철문) */}
          <path
            d="M44 93 V72 C44 63 76 63 76 72 V93 Z"
            fill="#1e293b"
            stroke="#090d16"
            strokeWidth="2.4"
          />
          <line x1="60" y1="65" x2="60" y2="93" stroke="#090d16" strokeWidth="2.2" />
          {/* Heavy iron crossbar & gold rivets */}
          <rect
            x="42"
            y="77"
            width="36"
            height="6"
            rx="1.5"
            fill="#475569"
            stroke="#090d16"
            strokeWidth="1.8"
          />
          {[50, 55, 65, 70].map((rx) => (
            <circle key={rx} cx={rx} cy="80" r="1.5" fill="#fbbf24" />
          ))}
        </g>
      );

    case 'luxun':
      // 이릉 연영 화계책: 연쇄 화염에 타오르는 적 진영(연영)과 대도독의 지휘 군기
      return (
        <g>
          <circle cx="60" cy="60" r="43" fill="#c03221" fillOpacity="0.16" />
          {/* Chain-Reaction Flames (연쇄 화염) sweeping across linked enemy camps */}
          <path
            d="M19 78 C18 62 25 52 30 42 C34 51 39 47 42 36 C47 48 53 45 58 32 C64 44 70 54 67 78 Z"
            fill="#ef4444"
            stroke="#7f1d1d"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path
            d="M25 78 C25 66 31 59 35 51 C39 59 44 55 48 46 C53 56 58 64 56 78 Z"
            fill="#fb923c"
          />
          {/* Linked Military Tents (연영 막사들) burning in sequence */}
          {/* Rear camp tent */}
          <polygon
            points="43,78 56,57 69,78"
            fill="#fde68a"
            stroke="#451a03"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <polygon points="53,78 56,67 59,78" fill="#7c2d12" />
          {/* Front camp tent */}
          <polygon
            points="18,83 34,59 50,83"
            fill="#fef3c7"
            stroke="#451a03"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <polygon points="30,83 34,70 38,83" fill="#991b1b" />
          {/* Leaping front tongues of fire */}
          <path
            d="M22 85 C24 75 29 73 31 67 C34 74 39 73 41 66 C45 73 48 79 47 85 Z"
            fill="#fde047"
            stroke="#b45309"
            strokeWidth="1.4"
          />
          {/* Grand Commander's Command Flag (대도독 지휘 군기 '督') in foreground right */}
          <line x1="72" y1="20" x2="72" y2="93" stroke="#2c1509" strokeWidth="3.6" strokeLinecap="round" />
          <polygon points="72,13 76,21 68,21" fill="#fbbf24" stroke="#2c1509" strokeWidth="1.5" />
          <path
            d="M74 23 C83 21 91 25 99 22 L96 53 C88 56 81 51 74 54 Z"
            fill="#991b1b"
            stroke="#280909"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <rect x="77" y="26" width="16" height="23" rx="1.5" fill="none" stroke="#fbbf24" strokeWidth="1.3" />
          <text
            x="85"
            y="43"
            textAnchor="middle"
            fill="#fef08a"
            fontSize="14"
            fontWeight="900"
            fontFamily="serif"
          >
            督
          </text>
        </g>
      );

    case 'menghuo':
      // 등갑 방어술과 대화계 극의: 단단히 맞물린 남만 등갑 방패진과 그 뒤로 치솟는 거대한 대화염
      return (
        <g>
          <circle cx="60" cy="60" r="44" fill="#ea580c" fillOpacity="0.16" />
          {/* Colossal Pillar of Great Fire (대화염) roaring behind the shield wall */}
          <path
            d="M22 76 C17 55 27 38 35 25 C39 36 45 32 49 17 C55 29 61 24 65 13 C73 26 78 33 84 22 C93 36 99 54 94 76 Z"
            fill="#dc2626"
            stroke="#450a0a"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path
            d="M30 76 C28 59 36 45 43 35 C48 44 54 37 59 25 C65 37 71 42 77 33 C84 44 88 58 85 76 Z"
            fill="#f97316"
          />
          <path
            d="M40 76 C40 62 47 52 54 43 C58 51 64 48 68 41 C74 51 77 62 75 76 Z"
            fill="#fde047"
          />
          {/* Interlocking Wall of 3 Woven-Rattan Nanman Shields (단단히 맞물린 등갑 방패진) */}
          {[
            { x: 23, y: 54, w: 25, h: 35, fill: '#92400e' },
            { x: 72, y: 54, w: 25, h: 35, fill: '#92400e' },
            { x: 45, y: 49, w: 30, h: 41, fill: '#b45309' },
          ].map((sh, idx) => (
            <g key={idx}>
              <path
                d={`M${sh.x} ${sh.y + 5} L${sh.x + sh.w / 2} ${sh.y} L${sh.x + sh.w} ${sh.y + 5} V${sh.y + sh.h - 8} C${sh.x + sh.w} ${sh.y + sh.h - 2} ${sh.x + sh.w / 2} ${sh.y + sh.h + 2} ${sh.x + sh.w / 2} ${sh.y + sh.h + 2} C${sh.x + sh.w / 2} ${sh.y + sh.h + 2} ${sh.x} ${sh.y + sh.h - 2} ${sh.x} ${sh.y + sh.h - 8} Z`}
                fill={sh.fill}
                stroke="#261405"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              {/* Woven rattan lattice texture */}
              <line
                x1={sh.x + 4}
                y1={sh.y + 12}
                x2={sh.x + sh.w - 4}
                y2={sh.y + 12}
                stroke="#fde68a"
                strokeOpacity="0.65"
                strokeWidth="1.5"
              />
              <line
                x1={sh.x + 4}
                y1={sh.y + 21}
                x2={sh.x + sh.w - 4}
                y2={sh.y + 21}
                stroke="#fde68a"
                strokeOpacity="0.65"
                strokeWidth="1.5"
              />
              <line
                x1={sh.x + 5}
                y1={sh.y + 30}
                x2={sh.x + sh.w - 5}
                y2={sh.y + 30}
                stroke="#fde68a"
                strokeOpacity="0.65"
                strokeWidth="1.5"
              />
              <line
                x1={sh.x + sh.w / 2}
                y1={sh.y + 5}
                x2={sh.x + sh.w / 2}
                y2={sh.y + sh.h - 3}
                stroke="#fde68a"
                strokeOpacity="0.65"
                strokeWidth="1.5"
              />
              {/* Bronze shield boss at center */}
              <circle
                cx={sh.x + sh.w / 2}
                cy={sh.y + sh.h / 2}
                r="3.6"
                fill="#fbbf24"
                stroke="#261405"
                strokeWidth="1.5"
              />
            </g>
          ))}
        </g>
      );
  }
}

export function RelicIllustration({
  relicId,
  scenarioId,
  className = '',
}: RelicIllustrationProps) {
  const def = RELIC_DEFINITIONS[relicId];

  return (
    <div
      data-testid={`relic-illustration-${relicId}`}
      className={`relative inline-flex h-24 w-24 shrink-0 select-none items-center justify-center sm:h-28 sm:w-28 ${className}`}
    >
      {/* Hanji & Gold-Leaf Medallion Frame */}
      <svg
        viewBox="0 0 120 120"
        role="img"
        aria-label={`${def.name} 상징 일러스트`}
        className="h-full w-full drop-shadow-md"
      >
        <defs>
          <radialGradient id={`relic-bg-${relicId}`} cx="46%" cy="38%" r="65%">
            <stop offset="0%" stopColor="#fffdf6" />
            <stop offset="68%" stopColor="#f5ead0" />
            <stop offset="100%" stopColor="#e5d1a7" />
          </radialGradient>
        </defs>

        {/* Outer antique bronze/gold seal medallion */}
        <rect
          x="5"
          y="5"
          width="110"
          height="110"
          rx="18"
          fill={`url(#relic-bg-${relicId})`}
          stroke="#b8924a"
          strokeWidth="3"
        />
        {/* Inner ink-line corner border */}
        <rect
          x="11"
          y="11"
          width="98"
          height="98"
          rx="13"
          fill="none"
          stroke={def.accentColor}
          strokeOpacity="0.38"
          strokeWidth="1.4"
          strokeDasharray="4 2"
        />

        {/* Custom East Asian Ink-and-Color Vector Emblem / Treasure */}
        {renderRelicArtwork(relicId)}
      </svg>

      {/* Bottom-right mini portrait of the defeated original owner */}
      <div
        data-testid={`relic-owner-badge-${relicId}`}
        className="absolute -right-1.5 -bottom-1.5 z-10 rounded-full bg-[#faf3e3] p-0.5 shadow-md ring-1 ring-[#b8924a]"
      >
        <LordPortrait
          faction={def.sourceFaction}
          scenarioId={scenarioId}
          emotion="defeat"
          size="xs"
        />
      </div>
    </div>
  );
}
